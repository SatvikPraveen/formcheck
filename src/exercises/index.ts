import type { Features } from '../pose/features';
import type { Exercise } from '../engine/types';

/**
 * The rules. Squat criteria follow Myer et al. 2014 (Strength and Conditioning
 * Journal 36(6)), the push-up follows the ACE push-up assessment protocol; the
 * README quotes both and marks the rules that have no such source. Each
 * threshold adds a margin to the published criterion because joint angles
 * estimated from one camera are approximate. The camera cannot see spine
 * curvature, grip, foot pressure or bar path.
 */

/** Side view reads the side the camera sees; front view averages both. */
const pick = (f: Features, r: Record<'left' | 'right', number>): number =>
  f.view === 'side' ? r[f.near] : (r.left + r.right) / 2;

const squat: Exercise = {
  id: 'squat',
  name: 'Squat',
  aliases: ['bodyweight squat', 'air squat', 'back squat', 'goblet squat', 'front squat'],
  kind: 'reps',
  views: ['side', 'front'],
  camera: 'Phone at hip height, 2 to 3 metres away. Side-on checks depth and chest; facing the camera checks the knees.',
  picture: 'The bottom of the squat.',
  howTo: [
    'Feet about shoulder width, toes turned out slightly.',
    'Brace your stomach, then sit down and back, knees tracking over the toes.',
    'Go down until the hips reach knee height, chest up.',
    'Drive through the whole foot to stand.',
  ],
  breathing:
    'With a load on your back: take a big breath in at the top (about 80 percent of a full breath), hold it and brace your trunk as you go down, and breathe out as you come up past the hardest point. With bodyweight or a light load: breathe in on the way down and out on the way up. If you have high blood pressure or a heart condition, do not hold your breath.',
  required: ['shoulder', 'hip', 'knee', 'ankle'],
  signal: (f) => pick(f, f.knee),
  rest: 'high',
  enter: 140,
  exit: 155,
  effort: 'back',
  minLoweringMs: 0, // the squat has its own tempo rule below
  metrics: (f) => ({
    knee: pick(f, f.knee),
    thigh: pick(f, f.thigh),
    torsoLean: f.torsoLean,
    trunkOverShin: f.torsoLean - pick(f, f.shin),
    kneeOverAnkle: f.kneeOverAnkle,
  }),
  checks: [
    {
      id: 'depth',
      cue: 'Go deeper. Hips down to knee height.',
      why: 'The standard is the tops of the thighs at least parallel to the ground. Yours stayed more than 15 degrees above that.',
      test: (s) => (s.m['thigh']?.min ?? 0) > 15,
    },
    {
      id: 'chest',
      cue: 'Chest up. You are folding forward.',
      why: 'Seen from the side the trunk should stay parallel to the shins. Yours leaned more than 20 degrees further forward than the shins, which raises the shear load on the lower back.',
      views: ['side'],
      test: (s) => (s.m['trunkOverShin']?.max ?? 0) > 20,
    },
    {
      id: 'knees',
      cue: 'Push your knees out over your toes.',
      why: 'The knees should track over the toes and not move inside the ankles. Yours came closer together than 80 percent of the distance between your ankles.',
      views: ['front'],
      test: (s) => (s.m['kneeOverAnkle']?.min ?? 1) < 0.8,
    },
    {
      id: 'tempo',
      cue: 'Control the way down. Lower more slowly than you stand up.',
      why: 'The guideline is a descent at least twice as long as the ascent. This is flagged when the descent took under 0.7 seconds or was shorter than the ascent.',
      still: false,
      test: (s) => s.outMs < 700 || s.outMs < s.backMs,
    },
  ],
};

const pushUp: Exercise = {
  id: 'push-up',
  name: 'Push-up',
  aliases: ['pushup', 'press-up', 'press up'],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone on the floor or low, side-on, 2 to 3 metres away, whole body from head to feet in frame.',
  picture: 'The bottom of the push-up, taken from the side.',
  howTo: [
    'Hands under the shoulders, body in one line from head to heels.',
    'Squeeze the glutes and brace the stomach.',
    'Lower until the chest is just above the floor, elbows about 45 degrees from the body.',
    'Push the floor away until the arms are straight.',
  ],
  breathing: 'Breathe in on the way down; breathe out as you push up.',
  required: ['shoulder', 'elbow', 'wrist', 'hip', 'ankle'],
  ready: { test: (f) => f.torsoLean > 50, message: 'Get into the push-up position, side-on to the camera.' },
  signal: (f) => f.elbow[f.near],
  rest: 'high',
  enter: 140,
  exit: 150,
  effort: 'back',
  minLoweringMs: 600,
  metrics: (f) => ({ elbow: f.elbow[f.near], hipSag: f.hipSag }),
  checks: [
    {
      id: 'sag',
      cue: 'Hips are sagging. Squeeze your glutes and brace.',
      why: 'The hips dropped below the shoulder-to-ankle line, which loads the lower back.',
      test: (s) => (s.m['hipSag']?.max ?? 0) > 0.07,
    },
    {
      id: 'pike',
      cue: 'Hips too high. Make one straight line.',
      why: 'The hips rose above the shoulder-to-ankle line, which takes load off the chest and arms.',
      test: (s) => (s.m['hipSag']?.min ?? 0) < -0.1,
    },
    {
      id: 'depth',
      cue: 'Lower. Chest closer to the floor.',
      why: 'A complete push-up brings the chest to about a fist above the floor, roughly a right angle at the elbow. Your elbows did not bend past 100 degrees.',
      test: (s) => (s.m['elbow']?.min ?? 0) > 100,
    },
    {
      id: 'lockout',
      cue: 'Straighten your arms fully at the top.',
      why: 'A complete push-up starts and ends with full elbow extension. Your elbows were bent more than 20 degrees at the top.',
      still: false,
      test: (s) => s.rest < 160,
    },
  ],
};

const lunge: Exercise = {
  id: 'lunge',
  name: 'Lunge',
  aliases: ['split squat', 'reverse lunge', 'forward lunge', 'walking lunge'],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone at hip height, side-on, 2 to 3 metres away, both legs in frame.',
  picture: 'The bottom of the lunge, taken from the side.',
  howTo: [
    'Take a long step so both knees can bend to about 90 degrees.',
    'Keep the torso tall and lower straight down.',
    'Stop when the back knee is just above the floor.',
    'Push through the front foot to come up.',
  ],
  breathing: 'Breathe in on the way down; breathe out as you come up.',
  required: ['shoulder', 'hip', 'knee', 'ankle'],
  bothSides: true,
  signal: (f) => Math.min(f.knee.left, f.knee.right),
  rest: 'high',
  enter: 130,
  exit: 150,
  effort: 'back',
  minLoweringMs: 700,
  metrics: (f) => ({ knee: Math.min(f.knee.left, f.knee.right), torsoLean: f.torsoLean }),
  checks: [
    {
      id: 'depth',
      cue: 'Lower. Bend both knees to ninety degrees.',
      why: 'The more bent knee stayed above 110 degrees, so the rep was shallow.',
      test: (s) => (s.m['knee']?.min ?? 0) > 110,
    },
    {
      id: 'torso',
      cue: 'Stay tall. Do not lean forward.',
      why: 'The torso leaned more than 25 degrees from upright.',
      test: (s) => (s.m['torsoLean']?.max ?? 0) > 25,
    },
  ],
};

const overheadPress: Exercise = {
  id: 'overhead-press',
  name: 'Overhead press',
  aliases: ['shoulder press', 'military press', 'ohp', 'dumbbell press'],
  kind: 'reps',
  views: ['side', 'front'],
  camera: 'Phone at chest height, 2 to 3 metres away. Side-on checks for leaning back; either view checks lockout.',
  picture: 'The top of the press, arms overhead.',
  howTo: [
    'Start with the weight at shoulder height, forearms vertical.',
    'Squeeze the glutes and keep the ribs down.',
    'Press straight up until the arms are locked out next to the ears.',
    'Lower under control to the shoulders.',
  ],
  breathing: 'Breathe in at the bottom; breathe out as you press up.',
  required: ['shoulder', 'elbow', 'wrist', 'hip'],
  ready: { test: (f) => f.torsoLean < 35, message: 'Stand or sit upright for the press.' },
  // Arm elevation, not elbow angle, drives the count: arms hanging by the sides are straight too.
  signal: (f) => pick(f, f.shoulder),
  rest: 'low',
  enter: 110,
  exit: 95,
  effort: 'out',
  minLoweringMs: 600,
  metrics: (f) => ({ shoulder: pick(f, f.shoulder), elbow: pick(f, f.elbow), torsoLean: f.torsoLean }),
  checks: [
    {
      id: 'lean',
      cue: 'Do not lean back. Ribs down, squeeze your glutes.',
      why: 'The torso tipped more than 15 degrees from upright, turning the press into an incline and loading the lower back.',
      views: ['side'],
      test: (s) => (s.m['torsoLean']?.max ?? 0) > 15,
    },
    {
      id: 'lockout',
      cue: 'Press all the way up. Lock out overhead.',
      why: 'The arms did not reach full extension overhead (elbow under 155 degrees or arm under 150 degrees of elevation).',
      test: (s) => (s.m['elbow']?.max ?? 180) < 155 || (s.m['shoulder']?.max ?? 180) < 150,
    },
  ],
};

const curl: Exercise = {
  id: 'biceps-curl',
  name: 'Biceps curl',
  aliases: ['bicep curl', 'dumbbell curl', 'barbell curl', 'hammer curl', 'curl'],
  kind: 'reps',
  views: ['side', 'front'],
  camera: 'Phone at chest height, 2 to 3 metres away. Side-on checks for swinging; either view checks range.',
  picture: 'The top of the curl.',
  howTo: [
    'Stand tall, arms straight, elbows by your sides.',
    'Curl the weight up without moving the upper arms.',
    'Squeeze at the top, then lower all the way to straight arms.',
  ],
  breathing: 'Breathe out as you curl up; breathe in as you lower.',
  required: ['shoulder', 'elbow', 'wrist', 'hip'],
  ready: { test: (f) => f.torsoLean < 35, message: 'Stand or sit upright for the curl.' },
  signal: (f) => pick(f, f.elbow),
  rest: 'high',
  enter: 130,
  exit: 145,
  effort: 'out',
  minLoweringMs: 600,
  metrics: (f) => ({ elbow: pick(f, f.elbow), shoulder: pick(f, f.shoulder), torsoLean: f.torsoLean }),
  checks: [
    {
      id: 'swing',
      cue: 'Do not swing. Keep your torso still.',
      why: 'The torso rocked through more than 12 degrees during the rep, so momentum lifted the weight.',
      views: ['side'],
      still: false,
      test: (s) => {
        const r = s.m['torsoLean'];
        return r !== undefined && r.max - r.min > 12;
      },
    },
    {
      id: 'elbows',
      cue: 'Keep your elbows by your sides.',
      why: 'The upper arm moved more than 35 degrees away from the torso, which hands the work to the shoulders.',
      test: (s) => (s.m['shoulder']?.max ?? 0) > 35,
    },
    {
      id: 'range',
      cue: 'Curl all the way up.',
      why: 'The elbow did not bend past 60 degrees at the top.',
      test: (s) => (s.m['elbow']?.min ?? 0) > 60,
    },
  ],
};

const plank: Exercise = {
  id: 'plank',
  name: 'Plank',
  aliases: ['front plank', 'forearm plank', 'high plank'],
  kind: 'hold',
  views: ['side'],
  camera: 'Phone on the floor or low, side-on, 2 to 3 metres away, whole body from head to feet in frame.',
  picture: 'The plank, taken from the side.',
  howTo: [
    'Elbows under the shoulders, feet together.',
    'Make one straight line from head to heels.',
    'Squeeze the glutes and pull the ribs down.',
    'Stop the set when the line breaks.',
  ],
  breathing: 'Keep breathing: slow breaths in through the nose and out through the mouth. Do not hold your breath.',
  required: ['shoulder', 'hip', 'ankle'],
  ready: { test: (f) => f.torsoLean > 55, message: 'Get into the plank position, side-on to the camera.' },
  metrics: (f) => ({ hipSag: f.hipSag }),
  checks: [
    {
      id: 'sag',
      cue: 'Hips are sagging. Lift them and squeeze your glutes.',
      why: 'The hips dropped below the shoulder-to-ankle line, which loads the lower back.',
      test: (s) => (s.m['hipSag']?.max ?? 0) > 0.07,
    },
    {
      id: 'pike',
      cue: 'Hips too high. Lower them into one straight line.',
      why: 'The hips rose above the shoulder-to-ankle line, which takes the load off the trunk.',
      test: (s) => (s.m['hipSag']?.min ?? 0) < -0.1,
    },
  ],
};

export const EXERCISES: readonly Exercise[] = [squat, pushUp, lunge, overheadPress, curl, plank];

const norm = (s: string): string => s.toLowerCase().replace(/[^a-z]/g, '');

/** Finds exercises by typed name: matches the name or any alias, ignoring case, spaces and hyphens. */
export function findExercises(query: string): Exercise[] {
  const q = norm(query);
  if (!q) return [...EXERCISES];
  return EXERCISES.filter((e) => [e.name, ...e.aliases].some((n) => norm(n).includes(q) || q.includes(norm(n))));
}
