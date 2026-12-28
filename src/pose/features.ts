import { angleBetween, jointAngle, len, mid, signedOffLine, sub, deg } from './geometry';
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
  /** Angle between the trunk's centre line and the thigh: 180 with the body straight, 90 sitting. */
  hip: Record<Side, number>;
  elbow: Record<Side, number>;
  /** Angle between the upper arm and the trunk's centre line: 0 with the arm by the side, 180 overhead. */
  shoulder: Record<Side, number>;
  /** Torso (mid-hip to mid-shoulder) angle from vertical: 0 upright, 90 horizontal. */
  torsoLean: number;
  /** Shin (ankle to knee) angle from vertical: 0 upright. */
  shin: Record<Side, number>;
  /** Thigh angle from horizontal: 90 standing, 0 with the thigh parallel to the floor, negative below parallel. */
  thigh: Record<Side, number>;
  /** Upper-arm angle from horizontal: 90 hanging straight down, 0 parallel to the floor. */
  upperArm: Record<Side, number>;
  /** Hip offset from the shoulder-ankle line as a fraction of its length; positive = hips below the line. */
  hipSag: number;
  /** Knee separation divided by ankle separation (meaningful in front view). */
  kneeOverAnkle: number;
  /** Elbow separation divided by shoulder separation (meaningful in front view). */
  elbowOverShoulder: number;
  /** Which way the body faces along the image's horizontal axis, +1 or -1 (meaningful in side view). */
  facing: number;
  /** Torso lean with a direction: positive forward (the way the body faces), negative backward. Side view. */
  torsoLeanSigned: number;
  /**
   * How far the near wrist is in front of the near leg at the wrist's own height, in shin lengths:
   * the gap between a bar in the hands and the leg it should travel along. Side view.
   */
  wristAheadOfLeg: number;
  /** How far the front knee (the one further forward) is past the toes of its own foot, in shin lengths; negative = behind. Side view. */
  kneePastToe: number;
  /** Forearm (elbow to wrist) angle from vertical: 0 with the wrist directly above or below the elbow. */
  forearmLean: Record<Side, number>;
  /** Hip offset from the shoulder-knee line as a fraction of its length; positive = hips below the line. */
  hipBelowShoulderKnee: number;
  /** How far the near shoulder is ahead of the near wrist, in shin lengths. Side view. */
  shoulderAheadOfWrist: number;
  /** Distance between the wrists divided by the distance between the shoulders, measured in 3D. */
  gripWidth: number;
  /** How far the hands are above the shoulders, in torso lengths (both sides averaged); negative = below. */
  wristAboveShoulder: number;
  /** How far the nose is above the hands, in torso lengths; negative = below. NaN when the nose is not seen. */
  noseAboveWrist: number;
  /** The leg standing on the floor when one foot is raised: the side whose ankle is lower. */
  stance: Side;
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
  // The trunk's centre line. Hip and shoulder angles are measured against it and not against the same-side
  // shoulder or hip: shoulders are wider than hips, so a same-side line is slanted and a straight body would
  // read several degrees short of straight.
  const trunkUp = sub(midShoulder, midHip);
  const torsoLean = angleBetween(trunkUp, { x: 0, y: -1, z: 0 });

  const thigh = both((s) => {
    const t = sub(j(s, 'knee'), j(s, 'hip'));
    const l = Math.hypot(t.x, t.y, t.z);
    return l === 0 ? NaN : deg(Math.asin(Math.min(1, Math.max(-1, t.y / l))));
  });

  // Facing, by vote: each visible foot points the way the body faces, and the nose is ahead of the shoulders.
  // A vote, because one foot can point the other way (the rear foot of a split squat rests laces-down on a bench).
  const footVote = (heelIdx: number, toeIdx: number): number =>
    p(heelIdx).v >= 0.5 && p(toeIdx).v >= 0.5 ? Math.sign(p(toeIdx).x - p(heelIdx).x) : 0;
  const votes = footVote(LM.lHeel, LM.lFoot) + footVote(LM.rHeel, LM.rFoot) + (p(LM.nose).v >= 0.5 ? Math.sign(p(LM.nose).x - midShoulder.x) : 0);
  const facing = Math.sign(votes) || 1;
  const shinLen = len(sub(j(near, 'knee'), j(near, 'ankle')));
  const inShins = (dx: number): number => (shinLen > 1e-6 ? (dx * facing) / shinLen : NaN);
  // Where the near leg is, horizontally, at a given height: along the thigh above the knee, the shin below it.
  const legXAt = (y: number): number => {
    const hip = j(near, 'hip'), knee = j(near, 'knee'), ankle = j(near, 'ankle');
    const [top, bottom] = y < knee.y ? [hip, knee] : [knee, ankle];
    const span = bottom.y - top.y;
    if (Math.abs(span) < 1e-6) return top.x;
    return top.x + (bottom.x - top.x) * Math.min(1, Math.max(0, (y - top.y) / span));
  };
  // The front leg is the one whose knee is further forward; only its knee is compared with its own toes.
  const front: Side = (j('left', 'knee').x - j('right', 'knee').x) * facing >= 0 ? 'left' : 'right';
  const frontToe = p(front === 'left' ? LM.lFoot : LM.rFoot);
  const dist = (a: number, b: number): number => len(sub(p(a), p(b)));

  const torsoLen = len(trunkUp);
  const inTorsos = (dy: number): number => (torsoLen > 1e-6 ? dy / torsoLen : NaN);
  const wristY = (p(LM.lWrist).y + p(LM.rWrist).y) / 2;
  const sep = (a: number, b: number): number => Math.abs(p(a).x - p(b).x);
  const ratio = (num: number, den: number): number => (den > 1e-6 ? num / den : NaN);

  return {
    view,
    yaw,
    near,
    knee: both((s) => jointAngle(j(s, 'hip'), j(s, 'knee'), j(s, 'ankle'))),
    hip: both((s) => angleBetween(trunkUp, sub(j(s, 'knee'), j(s, 'hip')))),
    elbow: both((s) => jointAngle(j(s, 'shoulder'), j(s, 'elbow'), j(s, 'wrist'))),
    shoulder: both((s) => angleBetween(sub(j(s, 'elbow'), j(s, 'shoulder')), sub(midHip, midShoulder))),
    torsoLean,
    shin: both((s) => angleBetween(sub(j(s, 'knee'), j(s, 'ankle')), { x: 0, y: -1, z: 0 })),
    thigh,
    upperArm: both((s) => {
      const u = sub(j(s, 'elbow'), j(s, 'shoulder'));
      const l = len(u);
      return l === 0 ? NaN : deg(Math.asin(Math.min(1, Math.max(-1, u.y / l))));
    }),
    hipSag: signedOffLine(j(near, 'shoulder'), j(near, 'ankle'), j(near, 'hip')),
    kneeOverAnkle: ratio(sep(LM.lKnee, LM.rKnee), sep(LM.lAnkle, LM.rAnkle)),
    elbowOverShoulder: ratio(sep(LM.lElbow, LM.rElbow), sep(LM.lShoulder, LM.rShoulder)),
    facing,
    torsoLeanSigned: torsoLean * (Math.sign((midShoulder.x - midHip.x) * facing) || 1),
    wristAheadOfLeg: inShins(j(near, 'wrist').x - legXAt(j(near, 'wrist').y)),
    kneePastToe: frontToe.v >= 0.5 ? inShins(j(front, 'knee').x - frontToe.x) : NaN,
    forearmLean: both((s) => {
      const a = angleBetween(sub(j(s, 'wrist'), j(s, 'elbow')), { x: 0, y: -1, z: 0 });
      return Math.min(a, 180 - a);
    }),
    hipBelowShoulderKnee: signedOffLine(j(near, 'shoulder'), j(near, 'knee'), j(near, 'hip')),
    shoulderAheadOfWrist: inShins(j(near, 'shoulder').x - j(near, 'wrist').x),
    gripWidth: ratio(dist(LM.lWrist, LM.rWrist), dist(LM.lShoulder, LM.rShoulder)),
    // y grows downwards, so "above" is a smaller y.
    wristAboveShoulder: inTorsos(midShoulder.y - wristY),
    noseAboveWrist: p(LM.nose).v >= 0.5 ? inTorsos(wristY - p(LM.nose).y) : NaN,
    stance: j('left', 'ankle').y >= j('right', 'ankle').y ? 'left' : 'right',
  };
}

export { SIDES };
