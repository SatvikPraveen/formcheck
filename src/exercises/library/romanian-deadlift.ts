import { defineExercise } from '../define';

export default defineExercise({
  id: 'romanian-deadlift',
  order: 75,
  name: 'Romanian deadlift',
  aliases: ['rdl', 'stiff leg deadlift', 'dumbbell romanian deadlift', 'barbell romanian deadlift'],
  equipment: [['dumbbells'], ['smith'], ['barbell']],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone at hip height, side-on, 3 metres away, whole body in frame. Each rep starts and ends standing.',
  picture: 'The bottom of the movement, taken from the side.',
  howTo: [
    'Feet shoulder width apart, the bar or dumbbells resting on your thighs.',
    'Keep a slight bend in the knees throughout.',
    'Bend at the hips, pushing the glutes back, and lower the weight towards the floor, close to your legs.',
    'Keep the back straight; the head moves with the spine, as if bowing.',
    'Use the hamstrings and glutes to return to standing.',
  ],
  breathing: 'Breathe in and brace as you hinge down; breathe out as you stand up.',
  sources: [
    {
      id: 'sussex-bb',
      citation: 'University of Sussex Sport. Level Six: Romanian Deadlifts (barbell) (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/romanian-deadlifts-(barbell).pdf',
    },
    {
      id: 'sussex-db',
      citation: 'University of Sussex Sport. Level Five: Romanian Deadlifts (dumbbells) (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/romanian-deadlift-(dumbbells).pdf',
    },
  ],
  sourceNotes: { 'sussex-db': 'The same teaching points for dumbbells: "keeping the dumbbells close to your body".' },
  cannotSee: [
    'A rounded back ("flexion through the thoracic region"). The pose model gives shoulders and hips, not the curve between them.',
    'The head looking up instead of moving with the spine.',
    'Weight shifting to one side, or one hand lower than the other: those need a camera facing you.',
  ],
  required: ['shoulder', 'wrist', 'hip', 'knee', 'ankle'],
  // Hip angle: open standing, closed at the bottom of the hinge.
  signal: (f) => f.hip[f.near],
  rest: 'high',
  enter: 150,
  exit: 162,
  effort: 'back',
  phases: { out: 'Hinging down', back: 'Standing up' },
  minLoweringMs: 700,
  metrics: (f) => ({ hip: f.hip[f.near], knee: f.knee[f.near], barOffLeg: f.wristAheadOfLeg }),
  checks: [
    {
      id: 'knees-bend',
      source: 'sussex-bb',
      cue: 'Bend at the hips, not the knees. Push your hips back.',
      why: 'The movement is a bend at the hips with only a slight bend at the knee. Your knees bent past 130 degrees, which turns it into a squat.',
      test: (s) => (s.m['knee']?.min ?? 180) < 130,
    },
    {
      id: 'knees-locked',
      source: 'sussex-bb',
      cue: 'Soften your knees. Keep a slight bend.',
      why: 'Listed fault: not having a slight bend at the knees. Yours stayed straighter than 172 degrees all the way down.',
      test: (s) => (s.m['knee']?.min ?? 0) > 172,
    },
    {
      id: 'bar-away',
      source: 'sussex-bb',
      cue: 'Keep the weight close to your legs.',
      why: 'The weight is lowered "keeping it close to your legs". Your hands travelled more than 0.4 of a shin length in front of the leg.',
      test: (s) => (s.m['barOffLeg']?.max ?? 0) > 0.4,
    },
    {
      id: 'range',
      cue: 'Hinge further. Lower the weight past your knees.',
      why: 'The hips closed to no less than 120 degrees, so the hamstrings were barely lengthened. Go only as far as your back stays straight.',
      test: (s) => (s.m['hip']?.min ?? 0) > 120,
    },
  ],
});
