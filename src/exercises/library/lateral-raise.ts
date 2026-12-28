import { defineExercise, pick } from '../define';

export default defineExercise({
  id: 'lateral-raise',
  order: 45,
  name: 'Lateral raise',
  aliases: ['side raise', 'dumbbell lateral raise', 'side lateral raise', 'cable lateral raise'],
  equipment: [['dumbbells'], ['cable']],
  kind: 'reps',
  views: ['front', 'side'],
  camera: 'Phone at chest height, facing you, 2 to 3 metres away, both arms in frame at full width.',
  picture: 'The top of the raise, arms out to the sides.',
  howTo: [
    'Stand tall, a dumbbell in each hand by your sides, a slight bend in the elbows.',
    'Raise the arms out to the sides until they are level with the shoulders.',
    'Pause, then lower under control.',
    'Keep the body still; if you have to swing, the weight is too heavy.',
  ],
  breathing: 'Breathe out as you raise the arms; breathe in as you lower them.',
  sources: [],
  cannotSee: ['Shoulders shrugging up towards the ears.', 'Whether the wrists or the elbows lead.'],
  required: ['shoulder', 'elbow', 'wrist', 'hip'],
  ready: { test: (f) => f.torsoLean < 35, message: 'Stand upright for the raise.' },
  signal: (f) => pick(f, f.shoulder),
  rest: 'low',
  enter: 50,
  exit: 35,
  effort: 'out',
  phases: { out: 'Raising', back: 'Lowering' },
  minLoweringMs: 600,
  metrics: (f) => ({
    shoulder: pick(f, f.shoulder),
    elbow: pick(f, f.elbow),
    torsoLean: f.torsoLean,
    armDifference: Math.abs(f.shoulder.left - f.shoulder.right),
  }),
  checks: [
    {
      id: 'too-high',
      cue: 'Stop at shoulder height.',
      why: 'Your arms rose more than 105 degrees from your sides, past shoulder level.',
      test: (s) => (s.m['shoulder']?.max ?? 0) > 105,
    },
    {
      id: 'not-high',
      cue: 'Raise your arms to shoulder height.',
      why: 'Your arms did not reach 75 degrees from your sides.',
      test: (s) => (s.m['shoulder']?.max ?? 180) < 75,
    },
    {
      id: 'elbows',
      cue: 'Keep your arms long. Only a slight bend.',
      why: 'Your elbows bent past 135 degrees, which shortens the lever and turns the raise into a different lift.',
      test: (s) => (s.m['elbow']?.min ?? 180) < 135,
    },
    {
      id: 'swinging',
      cue: 'Keep your body still. Do not swing the weight up.',
      why: 'Your torso angle changed by more than 10 degrees during the rep.',
      still: false,
      test: (s) => {
        const r = s.m['torsoLean'];
        return r !== undefined && r.max - r.min > 10;
      },
    },
    {
      id: 'uneven',
      cue: 'Raise both arms evenly.',
      why: 'Your arms differed by more than 20 degrees of elevation during the rep. Ignore this when raising one arm at a time.',
      views: ['front'],
      still: false,
      test: (s) => (s.m['armDifference']?.max ?? 0) > 20,
    },
  ],
});
