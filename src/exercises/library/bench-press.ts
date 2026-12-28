import { defineExercise } from '../define';

export default defineExercise({
  id: 'bench-press',
  order: 80,
  name: 'Bench press',
  aliases: ['barbell bench press', 'chest press', 'flat bench', 'bench'],
  equipment: [['smith', 'bench'], ['barbell', 'bench']],
  kind: 'reps',
  // Grip width and elbow angles are measured in 3D, so a diagonal camera is as good as any.
  views: ['oblique', 'front', 'side'],
  camera:
    'Phone raised above bench height, diagonally off the foot end, 2 to 3 metres away, so both arms are visible for the whole rep. From directly side-on the far arm is hidden and nothing is judged.',
  picture: 'The bottom of the press, bar at the chest, both arms visible.',
  howTo: [
    'Lie with glutes and shoulder blades touching the bench, feet flat on the floor, the bar above the bottom of the neck.',
    'Pull the shoulder blades back and down and keep them there.',
    'Overhand grip, wider than shoulder width but no wider than one and a half shoulder widths, so the wrists stay over the elbows as the bar comes down.',
    'Lower the bar under control to the middle of the chest.',
    'Pause, then push back to the start, both arms together. Keep the head on the bench.',
  ],
  breathing: 'Breathe in as the bar comes down; breathe out as you press it up.',
  sources: [
    {
      id: 'noteboom2024',
      citation:
        'Noteboom L, Belli I, Hoozemans MJM, Seth A, Veeger HEJ, Van Der Helm FCT. Effects of bench press technique variations on musculoskeletal shoulder loads and potential injury risk. Frontiers in Physiology 15:1393235, 2024.',
      url: 'https://doi.org/10.3389/fphys.2024.1393235',
    },
    {
      id: 'sussex',
      citation: 'University of Sussex Sport. Level Six: Barbell Bench Press Variations (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/barbell-bench-press.pdf',
    },
  ],
  sourceNotes: {
    noteboom2024:
      'Also the source of the shoulder-blade step: retracting the scapulae lowered shoulder joint forces and rotator cuff activity. The study found elbow flare (shoulder abduction of 45, 70 or 90 degrees) had a smaller effect than grip width or scapula position, so there is no elbow-flare rule here.',
  },
  cannotSee: [
    'Whether the shoulder blades are pulled back: the study found this lowers shoulder loads, and a camera cannot see it under you.',
    'Bar path, wrist position, and whether the bar bounces off the chest.',
    'Lower back arch and whether the hips stay on the bench.',
    'Pose models are less reliable on a person lying down than standing. If the skeleton drawn on screen does not match your arms, ignore the cues.',
  ],
  required: ['shoulder', 'elbow', 'wrist'],
  bothSides: true,
  ready: { test: (f) => f.torsoLean > 45, message: 'Lie back on the bench with both arms in view.' },
  signal: (f) => (f.elbow.left + f.elbow.right) / 2,
  rest: 'high',
  enter: 140,
  exit: 150,
  effort: 'back',
  phases: { out: 'Lowering the bar', back: 'Pressing up' },
  minLoweringMs: 700,
  metrics: (f) => ({
    elbow: (f.elbow.left + f.elbow.right) / 2,
    gripWidth: f.gripWidth,
    elbowDifference: Math.abs(f.elbow.left - f.elbow.right),
    forearmLean: Math.max(f.forearmLean.left, f.forearmLean.right),
  }),
  checks: [
    {
      id: 'grip-wide',
      source: 'noteboom2024',
      cue: 'Narrow your grip to about one and a half shoulder widths.',
      why: 'Grips narrower than 1.5 shoulder (bi-acromial) widths lowered compression at the joint on top of the shoulder, and the forces rose significantly from 1.5 to 2 widths. Your hands stayed more than 1.75 shoulder widths apart.',
      test: (s) => (s.m['gripWidth']?.min ?? 0) > 1.75,
    },
    {
      id: 'uneven',
      source: 'sussex',
      cue: 'Press both arms together. One side is lagging.',
      why: 'Listed fault: range of movement in one arm different to the other. Your elbows differed by more than 25 degrees during the rep, so the bar was tilted.',
      still: false,
      test: (s) => (s.m['elbowDifference']?.max ?? 0) > 25,
    },
    {
      id: 'wrists',
      source: 'sussex',
      cue: 'Keep your wrists over your elbows. Adjust your grip.',
      why: 'The grip is set "so when lowering the bar the wrists and elbows are aligned". A forearm tilted more than 25 degrees from vertical during the rep.',
      test: (s) => (s.m['forearmLean']?.max ?? 0) > 25,
    },
    {
      id: 'depth',
      source: 'sussex',
      cue: 'Lower the bar all the way to your chest.',
      why: 'The bar is lowered under control to the middle of the chest. Your elbows did not bend past 100 degrees.',
      test: (s) => (s.m['elbow']?.min ?? 0) > 100,
    },
    {
      id: 'lockout',
      source: 'sussex',
      cue: 'Finish each rep with straight arms.',
      why: 'Each rep is pushed "back to the start position". Your elbows were bent more than 25 degrees at the top.',
      still: false,
      test: (s) => s.rest < 155,
    },
  ],
});
