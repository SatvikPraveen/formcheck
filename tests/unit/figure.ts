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
  put(LM.rHeel, { x: j.ankle.x - 0.05, y: j.ankle.y }, half.ankle, footV);
  put(LM.lFoot, { x: j.ankle.x + 0.2, y: j.ankle.y }, -half.ankle, footV);
  put(LM.rFoot, { x: j.ankle.x + 0.2, y: j.ankle.y }, half.ankle, footV);
  put(LM.nose, { x: j.shoulder.x + 0.08, y: j.shoulder.y - 0.2 }, 0, 1);
  for (const key of Object.keys(ids) as (keyof Joints)[]) {
    const hidden = o.hide?.includes(key) ?? false;
    put(ids[key][0], j[key], -half[key], hidden ? 0.1 : 1);
    put(ids[key][1], j[key], half[key], hidden ? 0.1 : 0.9);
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
