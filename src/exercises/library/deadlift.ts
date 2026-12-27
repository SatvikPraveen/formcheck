import { defineExercise } from '../define';

/** Knees count as straightened past this angle. */
const KNEES_STRAIGHT = 160;

export default defineExercise({
  id: 'deadlift',
  order: 70,
  name: 'Deadlift',
  aliases: ['conventional deadlift', 'barbell deadlift', 'dead lift'],
  kind: 'reps',
  views: ['side'],
  camera: 'Phone at hip height, side-on, 3 metres away, feet and bar in frame. Each rep starts and ends with the bar on the floor.',
  picture: 'The start position, hands on the bar, taken from the side.',
  howTo: [
    'Feet shoulder width apart, the bar over the middle of the foot.',
    'Push the hips back and lower them, head facing forwards.',
    'Grip the bar just outside the legs: chest up, shoulders directly above the bar, hips higher than the knees.',
    'Push up through the heels with the bar close to the legs; the back stays in the same position.',
    'Bring the hips forwards and lock the knees and hips.',
    'To lower, push the hips back first, then bend the knees, under control.',
  ],
  breathing:
    'Breathe in and brace your trunk before the bar leaves the floor, and breathe out at the top or as you pass the hardest point. If you have high blood pressure or a heart condition, do not hold your breath.',
  sources: [
    {
      id: 'sussex',
      citation: 'University of Sussex Sport. Level Three: Barbell Deadlift (teaching points and faults to look out for).',
      url: 'https://www.sussex.ac.uk/sport/documents/barbell-deadlift.pdf',
    },
    {
      id: 'lee2024',
      citation:
        'Lee J, Kim H, Ko S, Chang E. Biomechanical and neuromuscular insights into deadlift variations: implications for sports science, strength training, and rehabilitation. Exercise Science 33(2):109-114, 2024.',
      url: 'https://doi.org/10.15857/ksep.2024.00290',
    },
  ],
  sourceNotes: {
    sussex: 'The how-to steps above are its teaching points.',
    lee2024: 'Review: "athletes are advised to maintain a close proximity of the bar to the body throughout the exercise".',
  },
  cannotSee: [
    'A rounded lower or upper back. This is the fault that matters most in a deadlift and the pose model cannot see it: it gives shoulders and hips, not the curve between them. Film yourself and look, or ask someone to watch.',
    'Heels coming off the floor.',
    'Knees turning in or out, and shifting to one side: those need a camera facing you.',
    'Grip.',
  ],
  required: ['shoulder', 'wrist', 'hip', 'knee', 'ankle'],
  // Hip angle: closed at the floor, open standing. The rep is floor -> standing -> floor.
  signal: (f) => f.hip[f.near],
  rest: 'low',
  enter: 100,
  exit: 85,
  effort: 'out',
  minLoweringMs: 0, // lowering a deadlift quickly is normal practice; not judged
  metrics: (f) => {
    const knee = f.knee[f.near];
    return {
      hip: f.hip[f.near],
      knee,
      thigh: f.thigh[f.near],
      lean: f.torsoLeanSigned,
      // How far the torso is still bent over once the knees have straightened; zero until they have.
      bowedOnStraightLegs: knee > KNEES_STRAIGHT ? f.torsoLean : 0,
      barAhead: f.wristAheadOfMidfoot,
      shoulderAheadOfBar: f.shoulderAheadOfWrist,
    };
  },
  checks: [
    {
      id: 'hips-low',
      source: 'sussex',
      cue: 'Start with your hips higher than your knees.',
      why: 'The set-up is hips higher than knees. Yours started level with or below the knees, which turns the pull into a squat and pushes the bar forward around the knees.',
      test: (s) => (s.start['thigh'] ?? s.m['thigh']?.min ?? 90) <= 0,
    },
    {
      id: 'shoulders-behind',
      source: 'sussex',
      cue: 'Get your shoulders over the bar before you pull.',
      why: 'The set-up is shoulders directly above the bar. Yours started more than a quarter of a shin length behind the hands.',
      test: (s) => (s.start['shoulderAheadOfBar'] ?? s.m['shoulderAheadOfBar']?.min ?? 0) < -0.25,
    },
    {
      id: 'hips-shoot',
      source: 'sussex',
      cue: 'Hips and shoulders rise together. Do not straighten the legs first.',
      why: 'Listed fault: the legs fully extending with the back still close to parallel with the ground. Your knees were straight while the torso was still bent over more than 50 degrees, which leaves the back to lift the load alone.',
      still: false,
      test: (s) => (s.m['bowedOnStraightLegs']?.max ?? 0) > 50,
    },
    {
      id: 'bar-away',
      source: 'lee2024',
      cue: 'Keep the bar close. Drag it up your legs.',
      why: 'The bar should stay over the middle of the foot and close to the body throughout. Your hands travelled more than a third of a shin length ahead of mid-foot, which lengthens the lever on the lower back.',
      test: (s) => (s.m['barAhead']?.max ?? 0) > 0.35,
    },
    {
      id: 'lockout',
      source: 'sussex',
      cue: 'Stand all the way up. Lock your knees and hips.',
      why: 'The lift finishes with the hips forward and the knees and hips locked. Yours stopped short of 160 degrees at the hip or the knee.',
      still: false,
      test: (s) => (s.m['hip']?.max ?? 180) < 160 || (s.m['knee']?.max ?? 180) < 160,
    },
    {
      id: 'lean-back',
      cue: 'Finish tall. Do not lean back at the top.',
      why: 'The torso went more than 10 degrees behind vertical at the top. Standing straight completes the lift; leaning back only loads the lower spine.',
      still: false,
      test: (s) => (s.m['lean']?.min ?? 0) < -10,
    },
  ],
});
