import { defineExercise } from '../define';

export default defineExercise({
  id: 'cable-row',
  order: 94,
  name: 'Cable row',
  aliases: ['half kneeling cable row', 'single arm cable row', 'seated cable row', 'standing cable row', 'low row'],
  equipment: [['cable']],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone at chest height, side-on, 2 to 3 metres away, on the side of the arm that is rowing.',
  picture: 'The end of the pull, hand in front of the stomach, taken from the side.',
  howTo: [
    'Set the cable at knee height.',
    'Half kneeling: one foot on the floor with the thigh parallel to it, the other knee down, with knee, hip and shoulder in a vertical line.',
    'Take the handle with a straight arm.',
    'Row the arm back, leading with the elbow, which brushes your shirt, until the hand is just in front of the stomach.',
    'Only the arm moves. Do not rotate the shoulders to pull the weight back.',
    'Do all the reps on one side before switching.',
  ],
  breathing: 'Breathe out as you pull the handle in; breathe in as you let it out.',
  sources: [
    {
      id: 'sussex',
      citation: 'University of Sussex Sport. Level Three: Half Kneeling Cable Row (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/half-kneeling-cable-row.pdf',
    },
  ],
  sourceNotes: { sussex: 'The how-to steps above are its teaching points. Seated and standing cable rows are not covered by the sheet; the same checks are applied to them.' },
  cannotSee: ['Whether the elbow stays close to the body: that needs a camera facing you.', 'Knees, hips and shoulders drifting out of line sideways.'],
  required: ['shoulder', 'elbow', 'wrist', 'hip'],
  bothSides: true,
  ready: { test: (f) => f.torsoLean < 30, message: 'Kneel, sit or stand upright facing the cable.' },
  signal: (f) => Math.min(f.elbow.left, f.elbow.right),
  rest: 'high',
  // Rest is reached above 140 so that an arm left 25 to 40 degrees short of straight is still counted, and flagged.
  enter: 130,
  exit: 140,
  effort: 'out',
  phases: { out: 'Pulling in', back: 'Letting it out' },
  minLoweringMs: 600,
  metrics: (f) => ({ elbow: Math.min(f.elbow.left, f.elbow.right), torsoLean: f.torsoLeanSigned, yaw: f.yaw }),
  checks: [
    {
      id: 'rocking',
      source: 'sussex',
      cue: 'Keep your body still. Only the arm moves.',
      why: 'Listed fault: leaning backwards to lift the weight or forwards to lower it. Your torso angle changed by more than 12 degrees during the rep.',
      still: false,
      test: (s) => {
        const r = s.m['torsoLean'];
        return r !== undefined && r.max - r.min > 12;
      },
    },
    {
      id: 'rotation',
      source: 'sussex',
      cue: 'Do not twist your shoulders to pull.',
      why: 'Listed fault: the shoulder rotating backwards to lift the weight. Your shoulders and hips turned more than 15 degrees during the rep.',
      still: false,
      test: (s) => {
        const r = s.m['yaw'];
        return r !== undefined && r.max - r.min > 15;
      },
    },
    {
      id: 'range',
      source: 'sussex',
      cue: 'Pull all the way in, hand to your stomach.',
      why: 'The arm is pulled back until the hand is just in front of the stomach. Your elbow did not bend past 100 degrees.',
      test: (s) => (s.m['elbow']?.min ?? 0) > 100,
    },
    {
      id: 'extension',
      source: 'sussex',
      cue: 'Let the arm go straight between reps.',
      why: 'Each rep starts with the arm straight, and full range of movement is on the list to look out for. Your elbow was still bent more than 25 degrees at the start.',
      still: false,
      test: (s) => s.rest < 155,
    },
  ],
});
