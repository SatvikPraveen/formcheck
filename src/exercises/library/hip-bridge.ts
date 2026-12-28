import { defineExercise } from '../define';

export default defineExercise({
  id: 'hip-bridge',
  order: 100,
  name: 'Hip bridge',
  aliases: ['glute bridge', 'barbell hip bridge', 'hip raise', 'bridge'],
  equipment: [[]],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone on the floor or low, side-on, 2 to 3 metres away, shoulders to feet in frame.',
  picture: 'The top of the bridge, taken from the side.',
  howTo: [
    'Lie on your back, feet shoulder width apart and flat on the floor, knees bent.',
    'With a barbell, place it across the hips and hold it there.',
    'Engage the core and push up using the glutes, keeping the spine straight.',
    'Stop when knees, hips and shoulders are in one line; hold for no more than 5 seconds.',
    'Lower back down to the floor with the core engaged.',
  ],
  breathing: 'Breathe out as you push the hips up; breathe in as you lower.',
  sources: [
    {
      id: 'sussex-bridge',
      citation: 'University of Sussex Sport. Level Four: Hip Bridge (barbell) (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/hip-bridge-barbell.pdf',
    },
    {
      id: 'sussex-single',
      citation: 'University of Sussex Sport. Level One: Single Leg Hip Bridge (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/single-leg-hip-bridge.pdf',
    },
  ],
  cannotSee: [
    'Knees coming together or moving apart, hips not level, weight shifting to one side: those need a camera at your feet.',
    'Whether the core is engaged and the lower back is arching.',
    'Pose models are less reliable on a person lying down than standing. If the skeleton drawn on screen does not match your body, ignore the cues.',
  ],
  required: ['shoulder', 'hip', 'knee', 'ankle'],
  ready: { test: (f) => f.torsoLean > 50, message: 'Lie on your back with your knees bent, side-on to the camera.' },
  // Hip angle: about 125 to 140 with the hips on the floor, 180 with shoulders, hips and knees in one line.
  signal: (f) => f.hip[f.near],
  rest: 'low',
  enter: 155,
  exit: 145,
  effort: 'out',
  phases: { out: 'Pushing the hips up', back: 'Lowering' },
  minLoweringMs: 500,
  metrics: (f) => ({ hip: f.hip[f.near], hipLine: f.hipBelowShoulderKnee }),
  checks: [
    {
      id: 'too-high',
      source: 'sussex-single',
      cue: 'Stop when shoulders, hips and knees line up. Do not arch higher.',
      why: 'Listed fault: hyperextension of the hips (pushing too high). Your hips rose more than 5 percent of the shoulder-to-knee distance above that line, which arches the lower back.',
      test: (s) => (s.m['hipLine']?.min ?? 0) < -0.05,
    },
    {
      id: 'not-through',
      source: 'sussex-bridge',
      cue: 'Push your hips all the way up.',
      why: 'The bridge stops "when knees, hips and shoulders are aligned"; listed fault: not pushing the hips through. Your hips opened to less than 168 degrees.',
      test: (s) => (s.m['hip']?.max ?? 180) < 168,
    },
  ],
});
