import { defineExercise, pick } from '../define';

export default defineExercise({
  id: 'squat',
  order: 10,
  name: 'Squat',
  aliases: ['bodyweight squat', 'air squat', 'back squat', 'goblet squat', 'front squat'],
  equipment: [[]],
  kind: 'reps',
  views: ['side', 'front'],
  camera: 'Phone at hip height, 2 to 3 metres away. Side-on checks depth and chest; facing the camera checks the knees.',
  picture: 'The bottom of the squat.',
  howTo: [
    'Feet about shoulder width, toes turned out slightly.',
    'Brace your stomach, then sit down and back, knees tracking over the toes.',
    'Go down until the hips reach knee height, chest up.',
    'Drive through the whole foot to stand.',
  ],
  breathing:
    'With a load on your back: take a big breath in at the top (about 80 percent of a full breath), hold it and brace your trunk as you go down, and breathe out as you come up past the hardest point. With bodyweight or a light load: breathe in on the way down and out on the way up. If you have high blood pressure or a heart condition, do not hold your breath.',
  sources: [
    {
      id: 'myer2014',
      citation:
        'Myer GD, Kushner AM, Brent JL, et al. The back squat: a proposed assessment of functional deficits and technical factors that limit performance. Strength and Conditioning Journal 36(6), 2014.',
      url: 'https://pubmed.ncbi.nlm.nih.gov/25506270/',
    },
  ],
  sourceNotes: {
    myer2014: 'Also the source of the breathing advice under load: inhale to about 80 percent of a full breath and hold it to stiffen the trunk before descending.',
  },
  cannotSee: [
    'A rounded lower back or a pelvis tucking under at the bottom: the model gives shoulders and hips, not the curve between them.',
    'Heels lifting or weight shifting to the toes.',
    'Where the bar sits and whether it travels over the middle of the foot.',
  ],
  required: ['shoulder', 'hip', 'knee', 'ankle'],
  signal: (f) => pick(f, f.knee),
  rest: 'high',
  enter: 140,
  exit: 155,
  effort: 'back',
  phases: { out: 'Going down', back: 'Standing up' },
  minLoweringMs: 0, // the squat has its own tempo rule below
  metrics: (f) => ({
    knee: pick(f, f.knee),
    thigh: pick(f, f.thigh),
    torsoLean: f.torsoLean,
    trunkOverShin: f.torsoLean - pick(f, f.shin),
    kneeOverAnkle: f.kneeOverAnkle,
  }),
  checks: [
    {
      id: 'depth',
      source: 'myer2014',
      cue: 'Go deeper. Hips down to knee height.',
      why: 'The standard is the tops of the thighs at least parallel to the ground. Yours stayed more than 15 degrees above that.',
      test: (s) => (s.m['thigh']?.min ?? 0) > 15,
    },
    {
      id: 'chest',
      source: 'myer2014',
      cue: 'Chest up. You are folding forward.',
      why: 'Seen from the side the trunk should stay parallel to the shins. Yours leaned more than 20 degrees further forward than the shins, which raises the shear load on the lower back.',
      views: ['side'],
      test: (s) => (s.m['trunkOverShin']?.max ?? 0) > 20,
    },
    {
      id: 'knees',
      source: 'myer2014',
      cue: 'Push your knees out over your toes.',
      why: 'The knees should track over the toes and not move inside the ankles. Yours came closer together than 80 percent of the distance between your ankles.',
      views: ['front'],
      test: (s) => (s.m['kneeOverAnkle']?.min ?? 1) < 0.8,
    },
    {
      id: 'tempo',
      source: 'myer2014',
      cue: 'Control the way down. Lower more slowly than you stand up.',
      why: 'The guideline is a descent at least twice as long as the ascent. This is flagged when the descent took under 0.7 seconds or was shorter than the ascent.',
      still: false,
      test: (s) => s.outMs < 700 || s.outMs < s.backMs,
    },
  ],
});
