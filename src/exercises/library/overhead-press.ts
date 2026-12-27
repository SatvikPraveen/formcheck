import { defineExercise, pick } from '../define';

export default defineExercise({
  id: 'overhead-press',
  order: 40,
  name: 'Overhead press',
  aliases: ['shoulder press', 'military press', 'ohp', 'dumbbell press', 'standing barbell press', 'standing dumbbell press'],
  kind: 'reps',
  views: ['side', 'front'],
  camera: 'Phone at chest height, 2 to 3 metres away. Side-on checks for leaning back; either view checks lockout.',
  picture: 'The top of the press, arms overhead.',
  howTo: [
    'Feet shoulder width apart, core engaged, spine straight, head facing forwards.',
    'Bar across the collar bone, or dumbbells next to the shoulders with the elbows directly below the wrists.',
    'Push straight up above the centre line of the body, without leaning back or moving the head.',
    'Pause at the top, then bring the weight back down to shoulder height under control.',
    'If the lower back arches, place one foot on a bench: it takes strain away from the back.',
  ],
  breathing: 'Breathe in at the bottom; breathe out as you press up.',
  sources: [
    {
      id: 'sussex-bb',
      citation: 'University of Sussex Sport. Level Six: Standing Barbell Press (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/standing-barbelll-press.pdf',
    },
    {
      id: 'sussex-db',
      citation: 'University of Sussex Sport. Level Five: Standing Dumbbell Press (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/standing-dumbbell-press.pdf',
    },
  ],
  sourceNotes: { 'sussex-db': 'Lists the same faults for dumbbells; the how-to steps combine both sheets.' },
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
  metrics: (f) => ({
    shoulder: pick(f, f.shoulder),
    elbow: pick(f, f.elbow),
    torsoLean: f.torsoLean,
    armDifference: Math.abs(f.shoulder.left - f.shoulder.right),
  }),
  checks: [
    {
      id: 'lean',
      source: 'sussex-bb',
      cue: 'Do not lean back. Ribs down, squeeze your glutes.',
      why: 'Listed faults: arching the back, and moving the hips forwards or backwards to help with the lift. Your torso tipped more than 15 degrees from upright.',
      views: ['side'],
      test: (s) => (s.m['torsoLean']?.max ?? 0) > 15,
    },
    {
      id: 'uneven',
      source: 'sussex-bb',
      cue: 'Press both arms evenly. One side is lagging.',
      why: 'Listed fault: range of movement at one shoulder different to the other. Your arms differed by more than 20 degrees of elevation during the rep.',
      views: ['front'],
      still: false,
      test: (s) => (s.m['armDifference']?.max ?? 0) > 20,
    },
    {
      id: 'lockout',
      cue: 'Press all the way up. Lock out overhead.',
      why: 'The arms did not reach full extension overhead (elbow under 155 degrees or arm under 150 degrees of elevation).',
      test: (s) => (s.m['elbow']?.max ?? 180) < 155 || (s.m['shoulder']?.max ?? 180) < 150,
    },
  ],
});
