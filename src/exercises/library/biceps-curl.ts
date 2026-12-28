import { defineExercise, pick } from '../define';

export default defineExercise({
  id: 'biceps-curl',
  order: 50,
  name: 'Biceps curl',
  aliases: ['bicep curl', 'dumbbell curl', 'barbell curl', 'hammer curl', 'curl'],
  equipment: [['dumbbells'], ['cable'], ['barbell']],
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
  sources: [],
  cannotSee: ['Wrist position and grip.', 'Shrugging the shoulders.'],
  required: ['shoulder', 'elbow', 'wrist', 'hip'],
  ready: { test: (f) => f.torsoLean < 35, message: 'Stand or sit upright for the curl.' },
  signal: (f) => pick(f, f.elbow),
  rest: 'high',
  enter: 130,
  exit: 145,
  effort: 'out',
  phases: { out: 'Curling up', back: 'Lowering' },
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
});
