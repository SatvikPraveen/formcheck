import { defineExercise } from '../define';

export default defineExercise({
  id: 'dumbbell-bench-press',
  order: 82,
  name: 'Dumbbell bench press',
  aliases: ['db bench press', 'dumbbell chest press', 'dumbbell press lying'],
  kind: 'reps',
  views: ['oblique', 'front', 'side'],
  camera:
    'Phone raised above bench height, diagonally off the foot end, 2 to 3 metres away, so both arms are visible for the whole rep.',
  picture: 'The bottom of the press, dumbbells in line with the chest, both arms visible.',
  howTo: [
    'Sit on the bench with the dumbbells on your thighs, kick them to shoulder level and lie back.',
    'Dumbbells in line with the chest, wrists locked and directly above the elbows.',
    'Feet flat on the floor, core engaged, head on the bench throughout.',
    'Press up until the dumbbells come together above the chest.',
    'Lower until the dumbbells are in line with the chest.',
  ],
  breathing: 'Breathe in as the dumbbells come down; breathe out as you press them up.',
  sources: [
    {
      id: 'sussex',
      citation: 'University of Sussex Sport. Level Five: Dumbbell Bench Press (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/dumbbell-bench-press.pdf',
    },
  ],
  sourceNotes: { sussex: 'The how-to steps above are its teaching points.' },
  cannotSee: [
    'The head coming up off the bench, the back arching, the hips pushing up off the bench.',
    'Feet leaving the floor or legs thrashing.',
    'Pose models are less reliable on a person lying down than standing. If the skeleton drawn on screen does not match your arms, ignore the cues.',
  ],
  required: ['shoulder', 'elbow', 'wrist'],
  bothSides: true,
  ready: { test: (f) => f.torsoLean > 45, message: 'Lie back on the bench with both arms in view.' },
  signal: (f) => (f.elbow.left + f.elbow.right) / 2,
  rest: 'high',
  enter: 140,
  exit: 150,
  effort: 'back',
  minLoweringMs: 700,
  metrics: (f) => ({
    elbow: (f.elbow.left + f.elbow.right) / 2,
    elbowDifference: Math.abs(f.elbow.left - f.elbow.right),
    forearmLean: Math.max(f.forearmLean.left, f.forearmLean.right),
  }),
  checks: [
    {
      id: 'uneven',
      source: 'sussex',
      cue: 'Press both arms together. One side is lagging.',
      why: 'Listed fault: range of movement in one arm different to the other. Your elbows differed by more than 25 degrees during the rep.',
      still: false,
      test: (s) => (s.m['elbowDifference']?.max ?? 0) > 25,
    },
    {
      id: 'wrists',
      source: 'sussex',
      cue: 'Stack your wrists directly over your elbows.',
      why: 'The wrists stay locked, directly above the elbows. A forearm tilted more than 25 degrees from vertical during the rep.',
      test: (s) => (s.m['forearmLean']?.max ?? 0) > 25,
    },
    {
      id: 'depth',
      source: 'sussex',
      cue: 'Lower the dumbbells until they are level with your chest.',
      why: 'Each rep is lowered until the dumbbells are in line with the chest. Your elbows did not bend past 100 degrees.',
      test: (s) => (s.m['elbow']?.min ?? 0) > 100,
    },
    {
      id: 'lockout',
      cue: 'Finish each rep with straight arms.',
      why: 'The elbows were bent more than 25 degrees at the top.',
      still: false,
      test: (s) => s.rest < 155,
    },
  ],
});
