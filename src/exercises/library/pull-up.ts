import { defineExercise, pick } from '../define';

export default defineExercise({
  id: 'pull-up',
  order: 120,
  name: 'Pull-up',
  aliases: ['chin-up', 'chin ups', 'pull ups', 'chins', 'neutral grip pull-up'],
  equipment: [['pull-up-bar']],
  kind: 'reps',
  views: ['side', 'front'],
  camera: 'Phone at chest height, 2 to 3 metres away, the bar and your whole body in frame. Side-on also checks for swinging.',
  picture: 'The top of the pull, chin over the bar.',
  howTo: [
    'Grip the bar and hang with the arms extended.',
    'Look straight ahead or slightly up, spine neutral, core engaged.',
    'Pull up, leading with the chest and not the shoulders, until the chin is above the bar.',
    'Control the descent back to the start, until the arms are fully extended.',
  ],
  breathing: 'Breathe out as you pull up; breathe in as you lower.',
  sources: [
    {
      id: 'sussex',
      citation: 'University of Sussex Sport. Level Five: Chin Ups (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/chin-ups.pdf',
    },
  ],
  sourceNotes: { sussex: 'The how-to steps above are its teaching points.' },
  cannotSee: [
    'The chin dropping to the chest to reach the bar.',
    'Whether the chest or the shoulders lead the pull.',
    'The bar itself: your hands stand in for it.',
  ],
  required: ['shoulder', 'elbow', 'wrist', 'hip'],
  // At the top of a pull-up the hands are level with the collarbones, so the gate allows them a little below the shoulders.
  ready: { test: (f) => f.wristAboveShoulder > -0.15, message: 'Hang from the bar with your hands above your shoulders.' },
  signal: (f) => pick(f, f.elbow),
  rest: 'high',
  // Rest is reached above 140 so that an arm left 25 to 40 degrees short of straight is still counted, and flagged.
  enter: 130,
  exit: 140,
  effort: 'out',
  phases: { out: 'Pulling up', back: 'Lowering' },
  minLoweringMs: 0, // the pull-up has its own sourced lowering rule below
  metrics: (f) => ({ elbow: pick(f, f.elbow), noseAboveHands: f.noseAboveWrist, torsoLean: f.torsoLean }),
  checks: [
    {
      id: 'height',
      source: 'sussex',
      cue: 'Pull higher. Chin over the bar.',
      why: 'The pull ends when the chin is above the bar. Your nose did not rise clear of your hands, so your chin stayed below them.',
      test: (s) => (s.m['noseAboveHands']?.max ?? 1) < 0.1,
    },
    {
      id: 'extension',
      source: 'sussex',
      cue: 'Lower all the way. Arms straight at the bottom.',
      why: 'The descent ends when the arms are fully extended. Your elbows were still bent more than 25 degrees at the bottom.',
      still: false,
      test: (s) => s.rest < 155,
    },
    {
      id: 'swinging',
      source: 'sussex',
      cue: 'No swinging. Start the pull from a still hang.',
      why: 'Listed fault: swinging to initiate the lift. Your torso angle changed by more than 20 degrees during the rep.',
      views: ['side'],
      still: false,
      test: (s) => {
        const r = s.m['torsoLean'];
        return r !== undefined && r.max - r.min > 20;
      },
    },
    {
      id: 'dropping',
      source: 'sussex',
      cue: 'Control the way down. Do not drop.',
      why: 'Listed to look out for: the speed of the lowering. The sheet gives no time; this flags a descent under 0.8 seconds.',
      still: false,
      test: (s) => s.backMs < 800,
    },
  ],
});
