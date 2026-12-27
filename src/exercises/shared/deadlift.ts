import type { Check, Features } from '../define';

/**
 * Measurements and checks shared by the deadlifts that start from the floor.
 * Each exercise file picks the checks its own source supports and supplies
 * the source id and the wording of the reason.
 */

/** Knees count as straightened past this angle. */
const KNEES_STRAIGHT = 160;

export const floorPullMetrics = (f: Features): Record<string, number> => {
  const knee = f.knee[f.near];
  return {
    hip: f.hip[f.near],
    knee,
    thigh: f.thigh[f.near],
    lean: f.torsoLeanSigned,
    // How far the torso is still bent over once the knees have straightened; zero until they have.
    bowedOnStraightLegs: knee > KNEES_STRAIGHT ? f.torsoLean : 0,
    barOffLeg: f.wristAheadOfLeg,
    shoulderAheadOfBar: f.shoulderAheadOfWrist,
  };
};

type Wording = { source?: string; why: string };
const withSource = (c: Check, w: Wording): Check => (w.source ? { ...c, why: w.why, source: w.source } : { ...c, why: w.why });

export const hipsLow = (w: Wording): Check =>
  withSource({
    id: 'hips-low',
    cue: 'Start with your hips higher than your knees.',
    why: '',
    test: (s) => (s.start['thigh'] ?? s.m['thigh']?.min ?? 90) <= 0,
  }, w);

export const hipsShoot = (w: Wording): Check =>
  withSource({
    id: 'hips-shoot',
    cue: 'Hips and shoulders rise together. Do not straighten the legs first.',
    why: '',
    still: false,
    test: (s) => (s.m['bowedOnStraightLegs']?.max ?? 0) > 50,
  }, w);

export const lockout = (w: Wording): Check =>
  withSource({
    id: 'lockout',
    cue: 'Stand all the way up. Lock your knees and hips.',
    why: '',
    still: false,
    test: (s) => (s.m['hip']?.max ?? 180) < 160 || (s.m['knee']?.max ?? 180) < 160,
  }, w);

export const leanBack = (): Check => ({
  id: 'lean-back',
  cue: 'Finish tall. Do not lean back at the top.',
  why: 'The torso went more than 10 degrees behind vertical at the top. Standing straight completes the lift; leaning back only loads the lower spine.',
  still: false,
  test: (s) => (s.m['lean']?.min ?? 0) < -10,
});
