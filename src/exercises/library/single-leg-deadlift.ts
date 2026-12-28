import { defineExercise, type Features } from '../define';

const free = (f: Features): 'left' | 'right' => (f.stance === 'left' ? 'right' : 'left');

export default defineExercise({
  id: 'single-leg-deadlift',
  order: 77,
  name: 'Single-leg deadlift',
  aliases: ['single leg rdl', 'single-leg romanian deadlift', 'one leg deadlift', 'sldl'],
  equipment: [['dumbbells']],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone at hip height, side-on, 2 to 3 metres away, whole body in frame including the raised leg.',
  picture: 'The bottom of the hinge, taken from the side.',
  howTo: [
    'Hold a dumbbell in each hand, or one in the hand opposite the standing leg, at arm\'s length in front of the thighs.',
    'Feet hip width apart, a slight bend at the knees.',
    'Raise one leg slightly off the floor, keeping hips and shoulders level.',
    'Bend at the hips, core engaged, spine straight; the head follows the spine. The raised leg stays in line with the body.',
    'Lower the torso as far as you can keep that shape, then raise it back and lower the leg to the floor.',
  ],
  breathing: 'Breathe in as you hinge down; breathe out as you stand up.',
  sources: [
    {
      id: 'sussex',
      citation: 'University of Sussex Sport. Level Five: Single Leg Deadlift (dumbbell each hand) (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/single-leg-deadlift-dumbbell-each-hand.pdf',
    },
    {
      id: 'sussex-one',
      citation: 'University of Sussex Sport. Level Four: Single Leg Deadlift (dumbbell opposite hand to supporting leg) (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/single-leg-deadlift-dumbbell-opposite-hand.pdf',
    },
  ],
  sourceNotes: { 'sussex-one': 'The same teaching points with one dumbbell; adds that the hips and shoulders must stay parallel to the floor against the pull from one side.' },
  cannotSee: [
    'Hips not level, one rotating or dropping lower than the other: that needs a camera facing you.',
    'A rounded upper back, shoulder blades not pulled back, the head looking up.',
    'A shift of weight to one side.',
  ],
  required: ['shoulder', 'hip', 'knee', 'ankle'],
  bothSides: true,
  // Hip angle of the standing leg: open upright, closed at the bottom of the hinge.
  signal: (f) => f.hip[f.stance],
  rest: 'high',
  enter: 150,
  exit: 162,
  effort: 'back',
  phases: { out: 'Hinging down', back: 'Standing up' },
  minLoweringMs: 700,
  metrics: (f) => ({ hip: f.hip[f.stance], knee: f.knee[f.stance], freeHip: f.hip[free(f)] }),
  checks: [
    {
      id: 'knee-locked',
      source: 'sussex',
      cue: 'Soften your standing knee. Keep a slight bend.',
      why: 'Listed fault: not having a slight bend at the knees. Your standing knee stayed straighter than 172 degrees all the way down.',
      test: (s) => (s.m['knee']?.min ?? 0) > 172,
    },
    {
      id: 'knee-bend',
      source: 'sussex',
      cue: 'Bend at the hip, not the knee.',
      why: 'The movement is a bend at the hips with a slight bend at the knees. Your standing knee bent past 130 degrees, which turns it into a squat.',
      test: (s) => (s.m['knee']?.min ?? 180) < 130,
    },
    {
      id: 'leg-line',
      source: 'sussex',
      cue: 'Keep the raised leg in line with your body.',
      why: 'The raised leg stays in line with the body during the exercise. Yours dropped more than 35 degrees out of line with your trunk.',
      test: (s) => (s.m['freeHip']?.min ?? 180) < 145,
    },
    {
      id: 'range',
      cue: 'Hinge further, as far as your back stays straight.',
      why: 'The sheet asks for your own range of movement and sets no minimum. This flags a hip that closed to no less than 125 degrees.',
      test: (s) => (s.m['hip']?.min ?? 0) > 125,
    },
  ],
});
