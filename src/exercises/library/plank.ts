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
  sources: [
    {
      id: 'sussex',
      citation: 'University of Sussex Sport. Level Four: Plank (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/plank.pdf',
    },
  ],
  sourceNotes: { sussex: 'Suggests holding for 30 seconds or more, starting from the knees if the full plank cannot be held in line.' },
  cannotSee: ['Whether the trunk is braced.', 'Head and neck position.', 'Breath holding.'],
  required: ['shoulder', 'hip', 'ankle'],
  ready: { test: (f) => f.torsoLean > 55, message: 'Get into the plank position, side-on to the camera.' },
  metrics: (f) => ({ hipSag: f.hipSag }),
  checks: [
    {
      id: 'sag',
      source: 'sussex',
      cue: 'Hips are sagging. Lift them and squeeze your glutes.',
      why: 'The core "has to stay engaged to prevent the hips from dropping to the floor", with a straight line between shoulders, hips and ankles. Your hips dropped below that line.',
      test: (s) => (s.m['hipSag']?.max ?? 0) > 0.07,
    },
    {
      id: 'pike',
      source: 'sussex',
      cue: 'Hips too high. Lower them into one straight line.',
      why: 'Listed fault: pushing the hips up in the air. Your hips rose above the shoulder-to-ankle line.',
      test: (s) => (s.m['hipSag']?.min ?? 0) < -0.1,
    },
  ],
});
