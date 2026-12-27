import { computeFeatures, type Features, type View } from '../pose/features';
import { idx, type Joint, type Pose, type Side } from '../pose/landmarks';
import type { Breath, Check, Exercise, Metrics, Phase, Range, RepExercise, RepStats, SessionEvent } from './types';

/** A landmark the model rates below this is treated as out of frame. */
export const MIN_VISIBILITY = 0.5;
/** A swing of the driving angle smaller than this past `enter` is noise, not a rep. */
const MIN_AMPLITUDE = 8;
/** The signal must come back this far from its far point before the phase flips to 'back'. */
const TURN_HYSTERESIS = 6;
/** A hold fault must persist this long before it is reported. */
const HOLD_FAULT_MS = 700;
/** How fast the remembered rest level may drift down towards the current signal, degrees per second. */
const REST_DECAY = 5;
/** The body counts as still at rest while the signal is within this many degrees of the rest level. */
const REST_BAND = 5;
/** The set-up position is read only while the signal is within this many degrees of the rest level. */
const SETUP_BAND = 1;
/** Cap on scaling the return half of a rep up to the full range of motion. */
const MAX_TIME_SCALE = 2;

const JOINT_WORD: Record<Joint, string> = {
  shoulder: 'shoulders', elbow: 'elbows', wrist: 'hands', hip: 'hips', knee: 'knees', ankle: 'feet',
};

const TEMPO: Check = {
  id: 'tempo',
  cue: 'Slow the lowering. Take about two seconds.',
  why: 'Dropping fast lets momentum do the work and loads the joints at the bottom.',
  still: false,
  test: () => false, // judged in applicableFaults, which knows the exercise
};

export interface Gate {
  ok: boolean;
  message: string;
  f: Features;
}

/** Decides whether a frame can be judged at all: required joints in view, body in an accepted view and position. */
export function gate(ex: Exercise, pose: Pose): Gate {
  const f = computeFeatures(pose);
  const sides: Side[] = f.view === 'side' && !ex.bothSides ? [f.near] : ['left', 'right'];
  const missing = ex.required.filter((joint) => sides.some((s) => (pose[idx(s, joint)]?.v ?? 0) < MIN_VISIBILITY));
  if (missing.length > 0) {
    const words = missing.map((m) => JOINT_WORD[m]);
    return { ok: false, f, message: `I cannot see your ${words.join(' and ')}. Move so your whole body is in frame.` };
  }
  if (!ex.views.includes(f.view)) {
    const want = ex.views.filter((v) => v !== 'oblique').map((v) => (v === 'side' ? 'side-on to' : 'facing')).join(' or ');
    return { ok: false, f, message: `Turn ${want} the camera.` };
  }
  if (ex.ready && !ex.ready.test(f)) return { ok: false, f, message: ex.ready.message };
  return { ok: true, f, message: '' };
}

function faultsFor(ex: Exercise, stats: RepStats, still: boolean): Check[] {
  const out: Check[] = [];
  for (const c of ex.checks) {
    if (still && c.still === false) continue;
    if (c.views && !c.views.includes(stats.view)) continue;
    if (c.test(stats)) out.push(c);
  }
  if (!still && ex.kind === 'reps' && ex.minLoweringMs > 0) {
    const lowering = ex.effort === 'back' ? stats.outMs : stats.backMs;
    if (lowering < ex.minLoweringMs) out.push(TEMPO);
  }
  return out;
}

/** Checks that will be judged in the given view, for showing the user what is and is not being watched. */
export function activeChecks(ex: Exercise, view: View, still: boolean): Check[] {
  const list = ex.checks.filter((c) => (!c.views || c.views.includes(view)) && !(still && c.still === false));
  return !still && ex.kind === 'reps' && ex.minLoweringMs > 0 ? [...list, TEMPO] : list;
}

const point = (m: Metrics): Record<string, Range> =>
  Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { min: v, max: v }]));

export interface StillResult {
  ok: boolean;
  message: string;
  view: View;
  faults: Check[];
  passed: Check[];
  metrics: Metrics;
}

/** Judges a single picture: every check that does not need motion, on the one pose shown. */
export function evaluateStill(ex: Exercise, pose: Pose): StillResult {
  const g = gate(ex, pose);
  if (!g.ok) return { ok: false, message: g.message, view: g.f.view, faults: [], passed: [], metrics: {} };
  const metrics = ex.metrics(g.f);
  const stats: RepStats = { m: point(metrics), outMs: 0, backMs: 0, rest: NaN, start: {}, view: g.f.view };
  const faults = faultsFor(ex, stats, true);
  const passed = activeChecks(ex, g.f.view, true).filter((c) => !faults.includes(c));
  return { ok: true, message: '', view: g.f.view, faults, passed, metrics };
}

export interface RepRecord {
  n: number;
  faults: readonly Check[];
  stats: RepStats;
}

/**
 * Follows one set of one exercise frame by frame: counts repetitions with a
 * hysteresis state machine on the exercise's driving angle, gathers what each
 * metric did during the rep, and judges the rep when it ends. Hold exercises
 * are judged continuously instead.
 */
export class Session {
  phase: Phase = 'rest';
  reps: RepRecord[] = [];
  blocked = '';
  /** Faults currently present (hold) or found on the last rep. */
  current: readonly Check[] = [];
  /** Time held in position without a fault, ms. */
  holdMs = 0;
  view: View = 'oblique';

  private acc: Record<string, Range> = {};
  private views: Record<View, number> = { front: 0, side: 0, oblique: 0 };
  private tStart = 0;
  private tFar = 0;
  private far = 0;
  private restLevel = -Infinity;
  private tLeft: number | null = null;
  private restAtStart = NaN;
  private levelLeft = -Infinity;
  private restMetrics: Metrics = {};
  private startMetrics: Metrics = {};
  /** Whether the body has been seen in the rest position at all. */
  private everRested = false;
  /** True when the rep began before any rest position was seen (recording started mid-movement). */
  private partial = false;
  private tPrev: number | null = null;
  private faultSince = new Map<string, number>();
  private reported = new Set<string>();

  constructor(readonly ex: Exercise) {}

  /** @param tMs media time of the frame, ms */
  update(pose: Pose, tMs: number): SessionEvent[] {
    const events: SessionEvent[] = [];
    const g = gate(this.ex, pose);
    this.view = g.f.view;
    const dt = this.tPrev === null ? 0 : Math.max(0, tMs - this.tPrev);
    this.tPrev = tMs;

    if (!g.ok) {
      if (this.blocked !== g.message) events.push({ type: 'blocked', message: g.message });
      this.blocked = g.message;
      if (this.phase !== 'rest') this.setPhase('rest', events); // a rep seen only in part is not judged
      this.faultSince.clear();
      return events;
    }
    if (this.blocked) {
      this.blocked = '';
      events.push({ type: 'unblocked' });
    }

    const metrics = this.ex.metrics(g.f);
    if (this.ex.kind === 'hold') this.hold(metrics, g.f.view, tMs, dt, events);
    else this.rep(this.ex, g.f, metrics, tMs, dt, events);
    return events;
  }

  private hold(metrics: Metrics, view: View, tMs: number, dt: number, events: SessionEvent[]): void {
    const faults = faultsFor(this.ex, { m: point(metrics), outMs: 0, backMs: 0, rest: NaN, start: {}, view }, true);
    const ids = new Set(faults.map((c) => c.id));
    for (const id of [...this.faultSince.keys()]) {
      if (!ids.has(id)) {
        this.faultSince.delete(id);
        this.reported.delete(id);
      }
    }
    const persistent: Check[] = [];
    for (const c of faults) {
      const since = this.faultSince.get(c.id) ?? tMs;
      this.faultSince.set(c.id, since);
      if (tMs - since >= HOLD_FAULT_MS) {
        persistent.push(c);
        if (!this.reported.has(c.id)) {
          this.reported.add(c.id);
          events.push({ type: 'fault', check: c });
        }
      }
    }
    this.current = persistent;
    if (persistent.length === 0) this.holdMs += dt;
  }

  private rep(ex: RepExercise, f: Features, metrics: Metrics, tMs: number, dt: number, events: SessionEvent[]): void {
    // Work in a frame where rest is always the high end of the signal.
    const k = ex.rest === 'high' ? 1 : -1;
    const s = k * ex.signal(f);
    const enter = k * ex.enter;
    const exit = k * ex.exit;
    if (!Number.isFinite(s)) return;

    if (this.phase === 'rest') {
      // Remember when the body last sat at its rest level: that, not the moment the
      // signal crosses `enter` part-way down, is when the rep started moving.
      this.restLevel = Math.max(s, this.restLevel - (REST_DECAY * dt) / 1000);
      if (s >= exit) this.everRested = true;
      if (s >= this.restLevel - REST_BAND) {
        this.tLeft = tMs;
        this.levelLeft = this.restLevel; // the level before it starts decaying behind a body that has begun to move
      }
      // The set-up is read where the body is stillest, not at the edge of the band where it is already moving.
      if (s >= this.restLevel - SETUP_BAND) this.restMetrics = metrics;
      if (s < enter) {
        this.acc = {};
        this.views = { front: 0, side: 0, oblique: 0 };
        this.tStart = this.tLeft ?? tMs;
        this.restAtStart = this.levelLeft;
        this.startMetrics = this.restMetrics;
        this.partial = !this.everRested;
        this.tFar = tMs;
        this.far = s;
        this.setPhase('out', events);
      } else return;
    }

    for (const [key, v] of Object.entries(metrics)) {
      if (!Number.isFinite(v)) continue;
      const r = this.acc[key];
      if (r) {
        r.min = Math.min(r.min, v);
        r.max = Math.max(r.max, v);
      } else this.acc[key] = { min: v, max: v };
    }
    this.views[f.view]++;

    if (s < this.far) {
      this.far = s;
      this.tFar = tMs;
      if (this.phase === 'back') this.setPhase('out', events); // went further after starting back: still the same rep
    } else if (this.phase === 'out' && s > this.far + TURN_HYSTERESIS) {
      this.setPhase('back', events);
    }

    if (s > exit) {
      const amplitude = enter - this.far;
      this.setPhase('rest', events);
      // A movement already under way when it was first seen has no set-up and no full first half: not judged.
      if (amplitude < MIN_AMPLITUDE || this.partial) return;
      const view: View = this.views.side >= this.views.front ? 'side' : 'front';
      // The rep is closed when the signal crosses `exit`, a little short of the rest
      // level, so the return half is scaled up to the full range it was heading for.
      const full = Math.max(this.restAtStart, exit) - this.far;
      const scale = Math.min(MAX_TIME_SCALE, full / (exit - this.far));
      const stats: RepStats = { m: this.acc, outMs: this.tFar - this.tStart, backMs: (tMs - this.tFar) * scale, rest: k * this.restAtStart, start: this.startMetrics, view };
      this.restLevel = s;
      this.tLeft = tMs;
      const faults = faultsFor(ex, stats, false);
      const record: RepRecord = { n: this.reps.length + 1, faults, stats };
      this.reps.push(record);
      this.current = faults;
      events.push({ type: 'rep', ...record });
    }
  }

  private setPhase(phase: Phase, events: SessionEvent[]): void {
    if (this.phase === phase) return;
    this.phase = phase;
    events.push({ type: 'phase', phase, breath: this.breathFor(phase) });
  }

  /** Exhale on the effort half of the rep, inhale on the other. */
  breathFor(phase: Phase): Breath | null {
    if (this.ex.kind !== 'reps' || phase === 'rest') return null;
    return phase === this.ex.effort ? 'exhale' : 'inhale';
  }
}
