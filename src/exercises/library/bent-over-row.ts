import { defineExercise } from '../define';

export default defineExercise({
  id: 'bent-over-row',
  order: 90,
  name: 'Bent-over row',
  aliases: ['barbell row', 'bent over barbell row', 'dumbbell row', 'row'],
  equipment: [['dumbbells'], ['barbell']],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone at hip height, side-on, 3 metres away, whole body in frame.',
  picture: 'The top of the row, bar at the chest, taken from the side.',
  howTo: [
    'Deadlift the bar off the floor.',
    'Push the hips back with a slight bend at the knees until the upper body leans forward about 45 degrees.',
    'Let the arms hang straight below the shoulders.',
    'Row the bar to the bottom of the chest, leading with the elbows.',
    'Hold the body in the same position throughout; slowly lower and repeat.',
  ],
  breathing: 'Breathe out as you row the bar up; breathe in as you lower it.',
  sources: [
    {
      id: 'sussex',
      citation: 'University of Sussex Sport. Level Six: Bent Over Barbell Row (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/bent-over-barbell-row.pdf',
    },
  ],
  sourceNotes: { sussex: 'The how-to steps above are its teaching points.' },
  cannotSee: [
    'Spinal alignment: a rounded back cannot be detected.',
    'The shoulders rotating, the hips not level, the head looking up.',
    'The path of the elbows.',
  ],
  required: ['shoulder', 'elbow', 'wrist', 'hip', 'knee'],
  ready: {
    test: (f) => f.torsoLean > 15 && f.torsoLean < 85,
    message: 'Hinge forward at the hips with the bar hanging below your shoulders.',
  },
  signal: (f) => f.elbow[f.near],
  rest: 'high',
  enter: 140,
  exit: 150,
  effort: 'out',
  phases: { out: 'Rowing up', back: 'Lowering' },
  minLoweringMs: 600,
  metrics: (f) => ({ elbow: f.elbow[f.near], torsoLean: f.torsoLean }),
  checks: [
    {
      id: 'too-upright',
      source: 'sussex',
      cue: 'Hinge further. Lean forward about forty-five degrees.',
      why: 'The upper body is positioned at a 45 degree lean forwards. Yours was more upright than 30 degrees, which turns the row into a shrug.',
      test: (s) => (s.start['torsoLean'] ?? s.m['torsoLean']?.min ?? 45) < 30,
    },
    {
      id: 'heaving',
      source: 'sussex',
      cue: 'Keep your back still. Do not heave the weight up.',
      why: 'The source: "if the 45 degree angle is lost then the back moving is helping to lift the weight". Your torso angle changed by more than 15 degrees during the rep.',
      still: false,
      test: (s) => {
        const r = s.m['torsoLean'];
        return r !== undefined && r.max - r.min > 15;
      },
    },
    {
      id: 'range',
      source: 'sussex',
      cue: 'Row the bar all the way to the bottom of your chest.',
      why: 'The bar is rowed up to the bottom of the chest. Your elbows did not bend past 100 degrees.',
      test: (s) => (s.m['elbow']?.min ?? 0) > 100,
    },
  ],
});
