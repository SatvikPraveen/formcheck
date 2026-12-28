import { defineExercise } from '../define';
import { floorPullMetrics, hipsLow, hipsShoot, leanBack, lockout } from '../shared/deadlift';

export default defineExercise({
  id: 'trap-bar-deadlift',
  order: 72,
  name: 'Trap bar deadlift',
  aliases: ['hex bar deadlift', 'hexagonal bar deadlift', 'trap bar'],
  equipment: [['trap-bar']],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone at hip height, side-on, 3 metres away, feet and bar in frame. Each rep starts and ends with the bar down.',
  picture: 'The start position, hands on the handles, taken from the side.',
  howTo: [
    'Step into the bar, feet shoulder width apart, facing forwards or turned slightly out.',
    'Push the hips back and bend the knees, back straight, head facing forwards.',
    'Take hold of the handles with the hips slightly higher than the knees.',
    'Push up through the heels, keeping the back angle the same until the final part of the lift.',
    'Pause, then return to the start, controlling the bar on the way down.',
  ],
  breathing:
    'Breathe in and brace your trunk before the bar leaves the floor, and breathe out at the top or as you pass the hardest point. If you have high blood pressure or a heart condition, do not hold your breath.',
  sources: [
    {
      id: 'sussex',
      citation: 'University of Sussex Sport. Level Two: Trap Bar Deadlift (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/trap-bar-deadlift.pdf',
    },
  ],
  sourceNotes: { sussex: 'The how-to steps above are its teaching points.' },
  cannotSee: [
    'A rounded back ("thoracic spine flexing" in the source). The pose model gives shoulders and hips, not the curve between them.',
    'Heels coming off the floor.',
    'Knees turning in or out, and shifting to one side: those need a camera facing you.',
  ],
  required: ['shoulder', 'wrist', 'hip', 'knee', 'ankle'],
  signal: (f) => f.hip[f.near],
  rest: 'low',
  enter: 100,
  exit: 85,
  effort: 'out',
  phases: { out: 'Lifting', back: 'Lowering' },
  minLoweringMs: 600,
  metrics: floorPullMetrics,
  checks: [
    hipsLow({
      source: 'sussex',
      why: 'The set-up is hips slightly higher than knees. Yours started level with or below the knees.',
    }),
    hipsShoot({
      source: 'sussex',
      why: 'The back angle should stay the same until the final part of the lift, with knees and hips extending together. Your knees were straight while the torso was still bent over more than 50 degrees.',
    }),
    lockout({ why: 'The hip or the knee stopped short of 160 degrees at the top.' }),
    leanBack(),
  ],
});
