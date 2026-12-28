import type { Features, View } from '../pose/features';
import type { Kit } from '../exercises/equipment';
import type { Joint } from '../pose/landmarks';

export type Metrics = Record<string, number>;

/** What one metric did over a repetition (or, for a picture, its single value). */
export interface Range {
  min: number;
  max: number;
}

export interface RepStats {
  m: Record<string, Range>;
  /** Time from leaving the rest position to the far point, and from there back, in ms. Zero for a picture. */
  outMs: number;
  backMs: number;
  /** The driving angle at rest just before the rep, in degrees. NaN for a picture or a hold. */
  rest: number;
  /** Every metric as it was in the rest position just before the rep: the set-up. Empty for a picture or a hold. */
  start: Metrics;
  view: View;
}

export interface Check {
  id: string;
  /** Short instruction, spoken and shown. */
  cue: string;
  /** One line on why it matters, shown in the summary. */
  why: string;
  /** Id of the entry in the exercise's `sources` this rule comes from. Omitted = a coaching heuristic with no source read. */
  source?: string;
  /** Only judged when the body was seen in one of these views; omitted = any accepted view. */
  views?: readonly View[];
  /** False for checks that need motion (tempo); those are skipped for a picture. */
  still?: boolean;
  /** True when the fault is present. */
  test(s: RepStats): boolean;
}

export type Breath = 'inhale' | 'exhale';

/** A document the rules were taken from. Only documents that were actually read belong here. */
export interface Source {
  id: string;
  citation: string;
  url: string;
}

interface ExerciseBase {
  id: string;
  name: string;
  /** Position in the list; lower comes first. */
  order: number;
  /** Other names people type for it. */
  aliases: readonly string[];
  /** The ways it can be done: each entry lists every piece of equipment that way needs; [] = none at all. */
  equipment: readonly Kit[];
  /** Views the rules were written for. The first is the recommended one. 'oblique' = a diagonal camera is fine. */
  views: readonly View[];
  /** Where to put the camera. */
  camera: string;
  /** Which moment of the movement a picture should show. */
  picture: string;
  /** The movement in a few steps, shown before starting. */
  howTo: readonly string[];
  /** How to breathe, shown before starting. */
  breathing: string;
  /** Documents the sourced rules come from. */
  sources: readonly Source[];
  /** What a listed source says that is used in the text (how-to, breathing) and not in a check, by source id. */
  sourceNotes?: Readonly<Record<string, string>>;
  /** Faults that matter for this exercise but that a camera and a pose model cannot detect. Shown to the user. */
  cannotSee: readonly string[];
  /** Joints that must be in frame. */
  required: readonly Joint[];
  /** Whether both sides of the body must be visible even in side view. */
  bothSides?: boolean;
  /** Optional gate: the body must be in the starting position for the rules to apply. */
  ready?: { test(f: Features): boolean; message: string };
  metrics(f: Features): Metrics;
  checks: readonly Check[];
}

export interface RepExercise extends ExerciseBase {
  kind: 'reps';
  /** The angle that drives rep counting. */
  signal(f: Features): number;
  /** Whether that angle is large or small in the rest position. */
  rest: 'high' | 'low';
  /** A rep starts when the signal crosses `enter` away from rest and ends when it crosses `exit` back. */
  enter: number;
  exit: number;
  /** Which half of the rep is the hard one: 'out' = leaving rest, 'back' = returning. Exhale on it. */
  effort: 'out' | 'back';
  /** What the body is doing in each half of the rep, as shown beside the breathing direction: "Lowering", "Pressing up". */
  phases: { out: string; back: string };
  /** Lowering faster than this is flagged, in ms. Zero when the exercise has its own tempo rule. */
  minLoweringMs: number;
}

export interface HoldExercise extends ExerciseBase {
  kind: 'hold';
}

export type Exercise = RepExercise | HoldExercise;

export type Phase = 'rest' | 'out' | 'back';

export type SessionEvent =
  | { type: 'blocked'; message: string }
  | { type: 'unblocked' }
  | { type: 'phase'; phase: Phase; breath: Breath | null }
  | { type: 'rep'; n: number; faults: readonly Check[]; stats: RepStats }
  | { type: 'fault'; check: Check };
