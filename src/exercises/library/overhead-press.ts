import { defineExercise, pick } from '../define';

export default defineExercise({
  id: 'overhead-press',
  order: 40,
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
  sources: [],
  cannotSee: ['An arched lower back: only the lean of the whole torso is measured.', 'Bar path and wrist position.'],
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
});
