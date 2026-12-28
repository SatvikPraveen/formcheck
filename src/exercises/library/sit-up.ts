import { defineExercise } from '../define';

export default defineExercise({
  id: 'sit-up',
  order: 135,
  name: 'Sit-up',
  aliases: ['situp', 'decline sit-up', 'crunch', 'ab bench sit-up'],
  equipment: [['ab-bench'], []],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone at bench height, side-on, 2 to 3 metres away, head to knees in frame.',
  picture: 'The top of the sit-up, taken from the side.',
  howTo: [
    'Hook your feet under the rollers, or bend your knees with feet flat on the floor.',
    'Hands across the chest or by the temples, not pulling on the neck.',
    'Curl up until your chest is near your thighs.',
    'Lower slowly until your shoulder blades touch down.',
  ],
  breathing: 'Breathe out as you sit up; breathe in as you lower.',
  sources: [],
  cannotSee: [
    'Hands pulling on the neck, and the chin poking forward.',
    'The lower back arching off the bench.',
    'Pose models are less reliable on a person lying down than standing. If the skeleton drawn on screen does not match your body, ignore the cues.',
  ],
  required: ['shoulder', 'hip', 'knee'],
  // Hip angle: about 120 to 150 lying back with the knees bent, closing as the trunk comes up.
  signal: (f) => f.hip[f.near],
  rest: 'high',
  enter: 105,
  exit: 115,
  effort: 'out',
  phases: { out: 'Sitting up', back: 'Lowering' },
  minLoweringMs: 700,
  metrics: (f) => ({ hip: f.hip[f.near] }),
  checks: [
    {
      id: 'range',
      cue: 'Come all the way up, chest towards your thighs.',
      why: 'Your hips closed to no less than 80 degrees, so the sit-up stopped part of the way.',
      test: (s) => (s.m['hip']?.min ?? 0) > 80,
    },
    {
      id: 'throwing',
      cue: 'Curl up smoothly. Do not throw yourself up.',
      why: 'The way up took under half a second, which is momentum and not the abdominals.',
      still: false,
      test: (s) => s.outMs < 500,
    },
  ],
});
