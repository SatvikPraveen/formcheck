import { angleBetween, jointAngle, mid, signedOffLine, sub, deg } from './geometry';
import { LM, idx, type Joint, type Pose, type Pt, type Side } from './landmarks';

export type View = 'front' | 'side' | 'oblique';

/** Everything the exercise rules read, computed once per frame from world landmarks. Angles in degrees. */
export interface Features {
  /** Whether the body is square to the camera, side-on, or in between. */
  view: View;
  /** Body yaw relative to the camera: 0 square-on, 90 side-on. */
  yaw: number;
  /** The side of the body the camera sees better; side-view rules read this side. */
  near: Side;
  knee: Record<Side, number>;
  hip: Record<Side, number>;
  elbow: Record<Side, number>;
  /** Angle at the shoulder between the upper arm and the torso: 0 with the arm by the side. */
  shoulder: Record<Side, number>;
  /** Torso (mid-hip to mid-shoulder) angle from vertical: 0 upright, 90 horizontal. */
  torsoLean: number;
  /** Shin (ankle to knee) angle from vertical: 0 upright. */
  shin: Record<Side, number>;
  /** Thigh angle from horizontal: 90 standing, 0 with the thigh parallel to the floor, negative below parallel. */
  thigh: Record<Side, number>;
  /** Hip offset from the shoulder-ankle line as a fraction of its length; positive = hips below the line. */
  hipSag: number;
  /** Knee separation divided by ankle separation (meaningful in front view). */
  kneeOverAnkle: number;
  /** Elbow separation divided by shoulder separation (meaningful in front view). */
  elbowOverShoulder: number;
}

const SIDES: readonly Side[] = ['left', 'right'];
const NEAR_JOINTS: readonly Joint[] = ['shoulder', 'elbow', 'hip', 'knee', 'ankle'];

function both(fn: (s: Side) => number): Record<Side, number> {
  return { left: fn('left'), right: fn('right') };
}

export function computeFeatures(pose: Pose): Features {
  const p = (i: number): Pt => pose[i] ?? { x: NaN, y: NaN, z: NaN, v: 0 };
  const j = (s: Side, joint: Joint): Pt => p(idx(s, joint));

  // Yaw from the shoulder and hip lines: square-on they run across the image (x), side-on along depth (z).
  const sh = sub(p(LM.rShoulder), p(LM.lShoulder));
  const hp = sub(p(LM.rHip), p(LM.lHip));
  const yaw = deg(Math.atan2(Math.abs(sh.z) + Math.abs(hp.z), Math.abs(sh.x) + Math.abs(hp.x)));
  const view: View = yaw < 35 ? 'front' : yaw > 55 ? 'side' : 'oblique';

  const vis = (s: Side): number => NEAR_JOINTS.reduce((a, joint) => a + j(s, joint).v, 0);
  const near: Side = vis('left') >= vis('right') ? 'left' : 'right';

  const midHip = mid(p(LM.lHip), p(LM.rHip));
  const midShoulder = mid(p(LM.lShoulder), p(LM.rShoulder));
  const torsoLean = angleBetween(sub(midShoulder, midHip), { x: 0, y: -1, z: 0 });

  const thigh = both((s) => {
    const t = sub(j(s, 'knee'), j(s, 'hip'));
    const l = Math.hypot(t.x, t.y, t.z);
    return l === 0 ? NaN : deg(Math.asin(Math.min(1, Math.max(-1, t.y / l))));
  });

  const sep = (a: number, b: number): number => Math.abs(p(a).x - p(b).x);
  const ratio = (num: number, den: number): number => (den > 1e-6 ? num / den : NaN);

  return {
    view,
    yaw,
    near,
    knee: both((s) => jointAngle(j(s, 'hip'), j(s, 'knee'), j(s, 'ankle'))),
    hip: both((s) => jointAngle(j(s, 'shoulder'), j(s, 'hip'), j(s, 'knee'))),
    elbow: both((s) => jointAngle(j(s, 'shoulder'), j(s, 'elbow'), j(s, 'wrist'))),
    shoulder: both((s) => jointAngle(j(s, 'elbow'), j(s, 'shoulder'), j(s, 'hip'))),
    torsoLean,
    shin: both((s) => angleBetween(sub(j(s, 'knee'), j(s, 'ankle')), { x: 0, y: -1, z: 0 })),
    thigh,
    hipSag: signedOffLine(j(near, 'shoulder'), j(near, 'ankle'), j(near, 'hip')),
    kneeOverAnkle: ratio(sep(LM.lKnee, LM.rKnee), sep(LM.lAnkle, LM.rAnkle)),
    elbowOverShoulder: ratio(sep(LM.lElbow, LM.rElbow), sep(LM.lShoulder, LM.rShoulder)),
  };
}

export { SIDES };
