import { defineExercise } from '../define';

export default defineExercise({
  id: 'single-arm-row',
  order: 92,
  name: 'Single-arm dumbbell row',
  aliases: ['one arm row', 'dumbbell row', 'single arm row', 'bench row'],
  equipment: [['dumbbells', 'bench']],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone at bench height, side-on, 2 to 3 metres away, on the side of the arm that is rowing.',
  picture: 'The top of the row, dumbbell at the chest, taken from the side.',
  howTo: [
    'One knee on the bench directly below the hip, the same-side hand directly below the shoulder.',
    'The other leg bent and out to the side, foot on the floor.',
    'Core engaged, head facing the floor, spine straight.',
    'Leading with the elbow, row the dumbbell up until it is in line with the chest.',
    'Lower until the arm is fully extended. Do not rotate the shoulders or hips at any point.',
  ],
  breathing: 'Breathe out as you row the dumbbell up; breathe in as you lower it.',
  sources: [
    {
      id: 'sussex',
      citation: 'University of Sussex Sport. Level Five: Single Arm Dumbbell Row (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/single-arm-dumbbell-row.pdf',
    },
  ],
  sourceNotes: { sussex: 'The how-to steps above are its teaching points.' },
  cannotSee: [
    'The elbow coming out to the side: that needs a camera at your head or feet.',
    'Spinal alignment, and the head looking up.',
    'Hips not level.',
  ],
  required: ['shoulder', 'elbow', 'wrist', 'hip'],
  bothSides: true,
  ready: { test: (f) => f.torsoLean > 25, message: 'Lean forward with one hand and one knee on the bench.' },
  // The supporting arm stays straight, so the more bent elbow is the one rowing.
  signal: (f) => Math.min(f.elbow.left, f.elbow.right),
  rest: 'high',
  // Rest is reached above 140 so that an arm left 25 to 40 degrees short of straight is still counted, and flagged.
  enter: 130,
  exit: 140,
  effort: 'out',
  phases: { out: 'Rowing up', back: 'Lowering' },
  minLoweringMs: 600,
  metrics: (f) => ({ elbow: Math.min(f.elbow.left, f.elbow.right), torsoLean: f.torsoLean, yaw: f.yaw }),
  checks: [
    {
      id: 'too-upright',
      source: 'sussex',
      cue: 'Flatten your back. Chest towards the bench.',
      why: 'The classic row has the body parallel to the ground; the easier version is at 45 degrees. Yours was more upright than 40 degrees.',
      test: (s) => (s.start['torsoLean'] ?? s.m['torsoLean']?.min ?? 90) < 40,
    },
    {
      id: 'rotation',
      source: 'sussex',
      cue: 'Keep your shoulders square. Do not twist to lift.',
      why: 'Listed fault: rotation at the shoulders, which should stay aligned. Your shoulders and hips turned more than 15 degrees during the rep.',
      still: false,
      test: (s) => {
        const r = s.m['yaw'];
        return r !== undefined && r.max - r.min > 15;
      },
    },
    {
      id: 'range',
      source: 'sussex',
      cue: 'Row the dumbbell up to your chest.',
      why: 'The dumbbell is rowed up until it is in line with the chest. Your elbow did not bend past 100 degrees.',
      test: (s) => (s.m['elbow']?.min ?? 0) > 100,
    },
    {
      id: 'extension',
      source: 'sussex',
      cue: 'Lower until your arm is straight.',
      why: 'The dumbbell is lowered until the arm is fully extended. Your elbow was still bent more than 25 degrees at the bottom.',
      still: false,
      test: (s) => s.rest < 155,
    },
  ],
});
