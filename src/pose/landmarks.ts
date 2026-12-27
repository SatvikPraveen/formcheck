/** One body landmark. World landmarks are in metres with the origin at the mid-hip and y pointing down. */
export interface Pt {
  x: number;
  y: number;
  z: number;
  /** Model's estimate that the landmark is visible in the frame, 0..1. */
  v: number;
}
export type Pose = readonly Pt[];

/** Indices of the MediaPipe Pose (BlazePose) 33-landmark topology. */
export const LM = {
  nose: 0,
  lEar: 7, rEar: 8,
  lShoulder: 11, rShoulder: 12,
  lElbow: 13, rElbow: 14,
  lWrist: 15, rWrist: 16,
  lHip: 23, rHip: 24,
  lKnee: 25, rKnee: 26,
  lAnkle: 27, rAnkle: 28,
  lHeel: 29, rHeel: 30,
  lFoot: 31, rFoot: 32,
} as const;
export const LM_COUNT = 33;

export type Joint = 'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle';
export type Side = 'left' | 'right';

const BY_SIDE: Record<Side, Record<Joint, number>> = {
  left: { shoulder: LM.lShoulder, elbow: LM.lElbow, wrist: LM.lWrist, hip: LM.lHip, knee: LM.lKnee, ankle: LM.lAnkle },
  right: { shoulder: LM.rShoulder, elbow: LM.rElbow, wrist: LM.rWrist, hip: LM.rHip, knee: LM.rKnee, ankle: LM.rAnkle },
};
export const idx = (side: Side, joint: Joint): number => BY_SIDE[side][joint];

/** Bones drawn in the overlay. */
export const SKELETON: readonly (readonly [number, number])[] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
  [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32],
];
