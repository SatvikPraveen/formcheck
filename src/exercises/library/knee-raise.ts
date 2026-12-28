import { defineExercise } from '../define';

export default defineExercise({
  id: 'knee-raise',
  order: 130,
  name: 'Knee raise',
  aliases: ['vertical knee raise', 'captains chair', 'hanging knee raise', 'leg raise', 'hanging leg raise'],
  equipment: [['dip-station'], ['pull-up-bar']],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone at hip height, side-on, 2 to 3 metres away, shoulders to feet in frame.',
  picture: 'The top of the raise, knees up, taken from the side.',
  howTo: [
    'Forearms on the pads, back against the back pad, legs hanging straight down. Or hang from a bar.',
    'Brace your stomach and raise your knees until your thighs are at least level with your hips.',
    'Pause, then lower your legs slowly until they hang straight.',
    'Do not swing. Each rep starts from still.',
  ],
  breathing: 'Breathe out as you raise your knees; breathe in as you lower them.',
  sources: [],
  cannotSee: ['Whether the pelvis curls up at the top, which is what works the abdominals.', 'Shoulders sinking towards the ears.'],
  required: ['shoulder', 'hip', 'knee'],
  ready: { test: (f) => f.torsoLean < 30, message: 'Hang or support yourself upright, side-on to the camera.' },
  signal: (f) => f.hip[f.near],
  rest: 'high',
  enter: 150,
  exit: 160,
  effort: 'out',
  phases: { out: 'Raising the knees', back: 'Lowering the legs' },
  minLoweringMs: 700,
  metrics: (f) => ({ hip: f.hip[f.near], torsoLean: f.torsoLeanSigned }),
  checks: [
    {
      id: 'range',
      cue: 'Higher. Thighs up to hip level.',
      why: 'Your hips closed to no less than 100 degrees, so your thighs stayed below horizontal.',
      test: (s) => (s.m['hip']?.min ?? 0) > 100,
    },
    {
      id: 'swinging',
      cue: 'No swinging. Keep your back still.',
      why: 'Your torso angle changed by more than 12 degrees during the rep, so momentum raised the legs.',
      still: false,
      test: (s) => {
        const r = s.m['torsoLean'];
        return r !== undefined && r.max - r.min > 12;
      },
    },
  ],
});
