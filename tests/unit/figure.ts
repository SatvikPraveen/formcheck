import { LM, LM_COUNT, type Pt } from '../../src/pose/landmarks';
import type { Session } from '../../src/engine/session';
import type { SessionEvent } from '../../src/engine/types';

/** Synthetic stick figures with known joint angles, so each rule can be tested against a pose whose truth is known. */

interface P2 { x: number; y: number }
const rad = (d: number): number => (d * Math.PI) / 180;
/** Rotates so that straight down (0,1) turns towards +x, the way the figure faces. y points down. */
const rot = (v: P2, d: number): P2 => {
  const c = Math.cos(rad(d)), s = Math.sin(rad(d));
  return { x: v.x * c + v.y * s, y: -v.x * s + v.y * c };
};
const add = (a: P2, b: P2, k = 1): P2 => ({ x: a.x + b.x * k, y: a.y + b.y * k });

export interface Joints { shoulder: P2; elbow: P2; wrist: P2; hip: P2; knee: P2; ankle: P2 }
export interface BuildOpts {
  view?: 'side' | 'front';
  /** Half the lateral distance between the knees, metres (ankles are 0.15). */
  kneeHalf?: number;
  /** Visibility to give the named joints. */
  hide?: readonly (keyof Joints)[];
  /** Different joints for the far (right) side of the body; by default both sides are alike. */
  right?: Partial<Joints>;
}

/** Places a sagittal-plane figure in 3D, both sides alike, seen side-on or rotated to face the camera. */
export function build(j: Joints, o: BuildOpts = {}): Pt[] {
  const half: Record<keyof Joints, number> = { shoulder: 0.2, elbow: 0.22, wrist: 0.22, hip: 0.15, knee: o.kneeHalf ?? 0.15, ankle: 0.15 };
  const pose: Pt[] = Array.from({ length: LM_COUNT }, () => ({ x: 0, y: 0, z: 0, v: 1 }));
  const put = (i: number, p: P2, lateral: number, v: number): void => {
    pose[i] = o.view === 'front' ? { x: lateral, y: p.y, z: -p.x, v } : { x: p.x, y: p.y, z: lateral, v };
  };
  const ids: Record<keyof Joints, readonly [number, number]> = {
    shoulder: [LM.lShoulder, LM.rShoulder], elbow: [LM.lElbow, LM.rElbow], wrist: [LM.lWrist, LM.rWrist],
    hip: [LM.lHip, LM.rHip], knee: [LM.lKnee, LM.rKnee], ankle: [LM.lAnkle, LM.rAnkle],
  };
  // Feet point the way the figure faces (+x), and the head sits ahead of the shoulders.
  const footV = o.hide?.includes('ankle') ? 0.1 : 1;
  put(LM.lHeel, { x: j.ankle.x - 0.05, y: j.ankle.y }, -half.ankle, footV);
  // A far-side ankle given separately is a trailing foot resting laces-down: its toes point backwards.
  const rAnkle = o.right?.ankle ?? j.ankle;
  const rToe = o.right?.ankle ? -0.2 : 0.2;
  put(LM.rHeel, { x: rAnkle.x - 0.05, y: rAnkle.y }, half.ankle, footV);
  put(LM.lFoot, { x: j.ankle.x + 0.2, y: j.ankle.y }, -half.ankle, footV);
  put(LM.rFoot, { x: rAnkle.x + rToe, y: rAnkle.y }, half.ankle, footV);
  put(LM.nose, { x: j.shoulder.x + 0.08, y: j.shoulder.y - 0.2 }, 0, 1);
  for (const key of Object.keys(ids) as (keyof Joints)[]) {
    const hidden = o.hide?.includes(key) ?? false;
    put(ids[key][0], j[key], -half[key], hidden ? 0.1 : 1);
    put(ids[key][1], o.right?.[key] ?? j[key], half[key], hidden ? 0.1 : 0.9);
  }
  return pose;
}

export interface Standing {
  /** Shin angle from vertical, knee forward. */
  shin?: number;
  /** Thigh angle from vertical, hip back. Knee angle = 180 - shin - thigh. */
  thigh?: number;
  /** Torso lean forward from vertical. */
  torso?: number;
  /** Upper-arm elevation from the torso: 0 hanging, 180 overhead. */
  arm?: number;
  /** Elbow angle: 180 straight. */
  elbow?: number;
}

export function standing(a: Standing = {}): Joints {
  const up = (d: number, l: number): P2 => ({ x: Math.sin(rad(d)) * l, y: -Math.cos(rad(d)) * l });
  const ankle = { x: 0, y: 0 };
  const knee = add(ankle, up(a.shin ?? 0, 0.45));
  const hip = add(knee, up(-(a.thigh ?? 0), 0.45));
  const shoulder = add(hip, up(a.torso ?? 0, 0.5));
  const down = { x: (hip.x - shoulder.x) / 0.5, y: (hip.y - shoulder.y) / 0.5 };
  const u = rot(down, a.arm ?? 5);
  const elbow = add(shoulder, u, 0.3);
  const wrist = add(elbow, rot({ x: -u.x, y: -u.y }, a.elbow ?? 175), 0.28);
  return { shoulder, elbow, wrist, hip, knee, ankle };
}

/** A body in the push-up or plank position. `sag` moves the hips below (+) or above (-) the line, as a fraction of body length. */
export function prone(elbowAngle: number, sag = 0): Joints {
  const ankle = { x: 0, y: 0 };
  const shoulder = { x: 1.4, y: -0.3 };
  const length = Math.hypot(1.4, 0.3);
  // Unit normal to the body line, pointing down.
  const n = { x: 0.3 / length, y: 1.4 / length };
  const hip = add({ x: 0.7, y: -0.15 }, n, sag * length);
  const knee = { x: hip.x / 2, y: hip.y / 2 };
  const elbow = add(shoulder, { x: 0, y: 1 }, 0.3);
  const wrist = add(elbow, rot({ x: 0, y: -1 }, elbowAngle), 0.28);
  return { shoulder, elbow, wrist, hip, knee, ankle };
}

/**
 * A lifter lying on a bench, head towards +x, holding a bar of fixed width, built directly in 3D.
 * `elbow` is the elbow angle; `gripHalf` is half the distance between the hands in metres (shoulders
 * are 0.40 m apart, so 0.26 is a 1.3 shoulder-width grip); `lag` bends the right elbow further.
 * With `tucked` (the default) the elbows travel towards the feet as they bend, which keeps each wrist
 * directly above its elbow, as a lifter does. Without it the arms stay in the plane across the bench,
 * so the forearms tilt inwards: the fault of wrists not stacked over elbows.
 */
export function supine(elbow: number, gripHalf = 0.26, lag = 0, tucked = true): Pt[] {
  const pose: Pt[] = Array.from({ length: LM_COUNT }, () => ({ x: 0, y: 0, z: 0, v: 1 }));
  const set = (i: number, x: number, y: number, z: number): void => void (pose[i] = { x, y, z, v: 1 });
  const UPPER = 0.3, FORE = 0.28, HALF_SHOULDER = 0.2, BENCH = -0.45, SX = 0.5;
  const side = (s: -1 | 1, ids: readonly number[], angle: number): void => {
    const [sh, el, wr, hip, knee, ankle, heel, toe] = ids as [number, number, number, number, number, number, number, number];
    const out = gripHalf - HALF_SHOULDER;
    set(sh, SX, BENCH, s * HALF_SHOULDER);
    // Forearm vertical under the hand: possible once the elbow has bent enough for the upper arm to span the gap.
    const rise = -UPPER * Math.cos(rad(angle)); // how far the elbow sits above the shoulder
    const towardsFeet = UPPER ** 2 - out ** 2 - rise ** 2;
    if (tucked && towardsFeet >= 0) {
      const ex = SX - Math.sqrt(towardsFeet);
      set(el, ex, BENCH - rise, s * gripHalf);
      set(wr, ex, BENCH - rise - FORE, s * gripHalf);
    } else {
      // Two-link arm in the plane across the bench: the hand is on the bar, the elbow bends outwards.
      const reach = Math.sqrt(UPPER ** 2 + FORE ** 2 - 2 * UPPER * FORE * Math.cos(rad(angle)));
      const up = Math.sqrt(reach ** 2 - out ** 2);
      const atShoulder = Math.acos((UPPER ** 2 + reach ** 2 - FORE ** 2) / (2 * UPPER * reach));
      const dir = Math.atan2(out, up) + atShoulder;
      set(el, SX, BENCH - UPPER * Math.cos(dir), s * (HALF_SHOULDER + UPPER * Math.sin(dir)));
      set(wr, SX, BENCH - up, s * gripHalf);
    }
    set(hip, 0, BENCH, s * 0.15);
    set(knee, -0.45, BENCH, s * 0.15);
    set(ankle, -0.45, 0, s * 0.15);
    set(heel, -0.5, 0, s * 0.15);
    set(toe, -0.3, 0, s * 0.15);
  };
  side(-1, [LM.lShoulder, LM.lElbow, LM.lWrist, LM.lHip, LM.lKnee, LM.lAnkle, LM.lHeel, LM.lFoot], elbow);
  side(1, [LM.rShoulder, LM.rElbow, LM.rWrist, LM.rHip, LM.rKnee, LM.rAnkle, LM.rHeel, LM.rFoot], elbow - lag);
  set(LM.nose, 0.72, -0.5, 0);
  return pose;
}

/**
 * A lifter on their back with knees bent and feet flat, for the hip bridge. `lift` 0 is hips on the
 * floor, 1 is shoulders, hips and knees in one line, above 1 is pushed past the line.
 */
export function bridge(lift: number): Joints {
  const shoulder = { x: 0, y: 0 };
  const ankle = { x: -0.9, y: 0 };
  const knee = { x: -0.86, y: -0.45 };
  const k = 0.5 / Math.hypot(knee.x, knee.y);
  const aligned = { x: knee.x * k, y: knee.y * k };
  const floor = { x: -0.5, y: -0.05 };
  const hip = { x: lerp(floor.x, aligned.x, lift), y: lerp(floor.y, aligned.y, lift) };
  return { shoulder, elbow: { x: -0.3, y: 0 }, wrist: { x: -0.55, y: 0 }, hip, knee, ankle };
}

export interface RunOpts { reps?: number; outMs?: number; backMs?: number; pauseMs?: number; fps?: number }

/** Plays `reps` repetitions through a session: d runs 0 -> 1 -> 0, with a pause at rest between reps. */
export function play(session: Session, poseAt: (d: number) => Pt[], o: RunOpts = {}): SessionEvent[] {
  const { reps = 1, outMs = 1500, backMs = 1000, pauseMs = 400, fps = 30 } = o;
  const events: SessionEvent[] = [];
  const dt = 1000 / fps;
  let t = 0;
  const span = (ms: number, d: (k: number) => number): void => {
    const n = Math.max(1, Math.round(ms / dt));
    for (let i = 1; i <= n; i++) {
      t += ms / n;
      events.push(...session.update(poseAt(d(i / n)), t));
    }
  };
  span(pauseMs, () => 0);
  for (let r = 0; r < reps; r++) {
    span(outMs, (k) => k);
    span(backMs, (k) => 1 - k);
    span(pauseMs, () => 0);
  }
  return events;
}

export const lerp = (a: number, b: number, d: number): number => a + (b - a) * d;
