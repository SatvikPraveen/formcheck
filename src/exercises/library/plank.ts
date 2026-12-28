import { defineExercise } from '../define';

export default defineExercise({
  id: 'plank',
  order: 60,
  name: 'Plank',
  aliases: ['front plank', 'forearm plank', 'high plank'],
  equipment: [[]],
  kind: 'hold',
  views: ['side'],
  camera: 'Phone on the floor or low, side-on, 2 to 3 metres away, whole body from head to feet in frame.',
  picture: 'The plank, taken from the side.',
  howTo: [
    'Elbows under the shoulders, feet together.',
    'Make one straight line from head to heels.',
    'Squeeze the glutes and pull the ribs down.',
    'Stop the set when the line breaks.',
  ],
  breathing: 'Keep breathing: slow breaths in through the nose and out through the mouth. Do not hold your breath.',
  sources: [],
  cannotSee: ['Whether the trunk is braced.', 'Head and neck position.', 'Breath holding.'],
  required: ['shoulder', 'hip', 'ankle'],
  ready: { test: (f) => f.torsoLean > 55, message: 'Get into the plank position, side-on to the camera.' },
  metrics: (f) => ({ hipSag: f.hipSag }),
  checks: [
    {
      id: 'sag',
      cue: 'Hips are sagging. Lift them and squeeze your glutes.',
      why: 'The hips dropped below the shoulder-to-ankle line, which loads the lower back.',
      test: (s) => (s.m['hipSag']?.max ?? 0) > 0.07,
    },
    {
      id: 'pike',
      cue: 'Hips too high. Lower them into one straight line.',
      why: 'The hips rose above the shoulder-to-ankle line, which takes the load off the trunk.',
      test: (s) => (s.m['hipSag']?.min ?? 0) < -0.1,
    },
  ],
});
