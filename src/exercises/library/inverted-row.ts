import { defineExercise } from '../define';

export default defineExercise({
  id: 'inverted-row',
  order: 96,
  name: 'Inverted row',
  aliases: ['smith machine row', 'body row', 'australian pull-up', 'trx row', 'horizontal row'],
  equipment: [['smith']],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone low, side-on, 2 to 3 metres away, whole body in frame from head to feet.',
  picture: 'The top of the row, chest at the bar, taken from the side.',
  howTo: [
    'Set the bar at about waist height and hang under it with an overhand grip, arms extended.',
    'Easier with the knees bent and feet under the hips; harder with the legs straight.',
    'Engage the core: spine straight, ankles, hips and shoulders in one line.',
    'Pull yourself up, body in one straight line, until your hands touch your chest.',
    'Lower under control to straight arms.',
  ],
  breathing: 'Breathe out as you pull your chest to the bar; breathe in as you lower.',
  sources: [
    {
      id: 'sussex',
      citation: 'University of Sussex Sport. Level Four: TRX / Smith Machine Inverted Row (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/inverted-row.pdf',
    },
  ],
  sourceNotes: { sussex: 'The how-to steps are its teaching points. Lowering "under control" is this app\'s wording; the sheet stops at the top of the pull.' },
  cannotSee: [
    'Whether the shoulders and back start the pull, or the arms do.',
    'Pose models are less reliable on a person lying back than standing. If the skeleton drawn on screen does not match your body, ignore the cues.',
  ],
  required: ['shoulder', 'elbow', 'wrist', 'hip', 'knee'],
  ready: { test: (f) => f.torsoLean > 35, message: 'Hang under the bar with your body in a straight line, side-on to the camera.' },
  signal: (f) => f.elbow[f.near],
  rest: 'high',
  // Rest is reached above 140 so that an arm left 25 to 40 degrees short of straight is still counted, and flagged.
  enter: 130,
  exit: 140,
  effort: 'out',
  phases: { out: 'Pulling up', back: 'Lowering' },
  minLoweringMs: 600,
  // The shoulder-knee line is used so the rule holds with the knees bent or straight.
  metrics: (f) => ({ elbow: f.elbow[f.near], hipLine: f.hipBelowShoulderKnee }),
  checks: [
    {
      id: 'hips',
      source: 'sussex',
      cue: 'Hips up. Keep one straight line.',
      why: 'Listed fault: pushing the hips back instead of keeping knees, hips and shoulders aligned. Your hips dropped below the shoulder-knee line by more than 8 percent of its length.',
      test: (s) => (s.m['hipLine']?.max ?? 0) > 0.08,
    },
    {
      id: 'range',
      source: 'sussex',
      cue: 'Pull higher. Chest to the bar.',
      why: 'The pull ends when the hands touch the chest. Your elbows did not bend past 95 degrees.',
      test: (s) => (s.m['elbow']?.min ?? 0) > 95,
    },
    {
      id: 'extension',
      source: 'sussex',
      cue: 'Start each rep from straight arms.',
      why: 'Each rep starts with the arms extended, and full range of movement is on the list to look out for. Your elbows were still bent more than 25 degrees at the bottom.',
      still: false,
      test: (s) => s.rest < 155,
    },
  ],
});
