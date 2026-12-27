import { defineExercise } from '../define';

export default defineExercise({
  id: 'lunge',
  order: 30,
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
  sources: [],
  cannotSee: ['The front knee drifting inwards: that needs a camera facing you.', 'Whether the front heel stays down.'],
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
});
