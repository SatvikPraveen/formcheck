import { defineExercise } from '../define';

export default defineExercise({
  id: 'bulgarian-split-squat',
  order: 35,
  name: 'Bulgarian split squat',
  aliases: ['rear foot elevated split squat', 'rfess', 'bulgarian squat'],
  equipment: [['bench']],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone at hip height, side-on, 3 metres away, both legs and the bench in frame.',
  picture: 'The bottom of the movement, taken from the side.',
  howTo: [
    'Stand about three feet in front of a bench, the laces of the back foot on the bench.',
    'Keep the core engaged and the spine straight.',
    'Slowly lower until the front thigh is parallel to the floor and the back knee is just off it.',
    'The hips drop straight down and slightly back; the front knee stays behind the toes.',
    'Push up off the front foot to the start.',
  ],
  breathing: 'Breathe in on the way down; breathe out as you push up.',
  sources: [
    {
      id: 'sussex',
      citation: 'University of Sussex Sport. Bulgarian Split Squat (dumbbell) (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/5-bulgarian-split-squat-dumbbell.pdf',
    },
  ],
  sourceNotes: { sussex: 'The how-to steps above are its teaching points.' },
  cannotSee: [
    'Knees turning in or out, and the back foot out of line with the front: those need a camera facing you.',
    'The front heel coming off the floor.',
    'Whether the stride is too long or too short, except through the knee and the lean.',
  ],
  required: ['shoulder', 'hip', 'knee', 'ankle'],
  bothSides: true,
  // The front thigh: the one nearer horizontal. Upright it points down (90), at the bottom it is parallel (0).
  signal: (f) => Math.min(f.thigh.left, f.thigh.right),
  rest: 'high',
  enter: 45,
  exit: 55,
  effort: 'back',
  phases: { out: 'Lowering', back: 'Pushing up' },
  minLoweringMs: 700,
  metrics: (f) => ({ frontThigh: Math.min(f.thigh.left, f.thigh.right), torsoLean: f.torsoLean, kneePastToe: f.kneePastToe }),
  checks: [
    {
      id: 'knee-forward',
      source: 'sussex',
      cue: 'Sit back. Keep your front knee behind your toes.',
      why: 'Listed fault: knee moving in front of the toes. Your front knee went more than a tenth of a shin length past them; drop the hips straight down and slightly back.',
      test: (s) => (s.m['kneePastToe']?.max ?? 0) > 0.1,
    },
    {
      id: 'lean',
      source: 'sussex',
      cue: 'Stay upright. Drop straight down.',
      why: 'Listed faults: leaning forwards at the hips, not dropping straight down. Your torso leaned more than 30 degrees from upright.',
      test: (s) => (s.m['torsoLean']?.max ?? 0) > 30,
    },
    {
      id: 'depth',
      source: 'sussex',
      cue: 'Lower until your front thigh is parallel to the floor.',
      why: 'The descent ends when the front thigh is parallel and the back knee is just off the floor. Your front thigh stayed more than 15 degrees above parallel.',
      test: (s) => (s.m['frontThigh']?.min ?? 0) > 15,
    },
  ],
});
