import { defineExercise } from '../define';

export default defineExercise({
  id: 'triceps-pushdown',
  order: 55,
  name: 'Triceps pushdown',
  aliases: ['tricep pushdown', 'cable pushdown', 'rope pushdown', 'triceps pressdown'],
  equipment: [['cable']],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone at chest height, side-on, 2 to 3 metres away, head to hips in frame.',
  picture: 'The bottom of the pushdown, arms straight, taken from the side.',
  howTo: [
    'Set the pulley high with a rope or bar. Stand facing it, a small lean forward from the hips.',
    'Pin the elbows to your sides, hands at chest height.',
    'Push down until the arms are straight.',
    'Let the hands rise under control to chest height, elbows still pinned.',
  ],
  breathing: 'Breathe out as you push down; breathe in as your hands rise.',
  sources: [],
  cannotSee: ['Elbows flaring out to the sides: that needs a camera facing you.', 'Wrists bending.'],
  required: ['shoulder', 'elbow', 'wrist', 'hip'],
  ready: { test: (f) => f.torsoLean < 40, message: 'Stand upright facing the cable.' },
  // Rest is the bent position, hands at the chest; the rep is the push down to straight arms.
  signal: (f) => f.elbow[f.near],
  rest: 'low',
  enter: 125,
  exit: 110,
  effort: 'out',
  phases: { out: 'Pushing down', back: 'Letting it rise' },
  minLoweringMs: 600,
  metrics: (f) => ({ elbow: f.elbow[f.near], upperArm: f.shoulder[f.near], torsoLean: f.torsoLean }),
  checks: [
    {
      id: 'elbows-drift',
      cue: 'Pin your elbows to your sides.',
      why: 'Your upper arm swung through more than 25 degrees, so the shoulders and body weight helped move the load.',
      still: false,
      test: (s) => {
        const r = s.m['upperArm'];
        return r !== undefined && r.max - r.min > 25;
      },
    },
    {
      id: 'lockout',
      cue: 'Push all the way down. Straighten your arms.',
      why: 'Your elbows did not straighten past 160 degrees at the bottom.',
      test: (s) => (s.m['elbow']?.max ?? 180) < 160,
    },
    {
      id: 'lean',
      cue: 'Stand taller. Do not lean over the bar.',
      why: 'Your torso leaned more than 30 degrees from upright, which puts body weight on the handle.',
      test: (s) => (s.m['torsoLean']?.max ?? 0) > 30,
    },
  ],
});
