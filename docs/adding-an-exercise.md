# Adding an exercise

An exercise is **one file** in `src/exercises/library/`. Create the file and
the exercise appears in the app, in search, and in the contract tests. Nothing
else needs editing: `src/exercises/index.ts` discovers every file in the
folder.

1. Copy the template below to `src/exercises/library/<id>.ts`. The file name
   must equal the `id`.
2. Fill it in. Read the source before you cite it, and quote what it says in
   the `why` of each check.
3. Add a `describe` block to `tests/unit/engine.test.ts` or `tests/unit/gym.test.ts` that plays a clean
   rep and one rep per fault through a `Session` (see the deadlift block).
4. `npm test`. The contract test (`tests/unit/contract.test.ts`) checks the
   new file automatically.
5. Open a pull request. Merging it deploys the site.

## Template

```ts
import { defineExercise, pick } from '../define';

export default defineExercise({
  id: 'goblet-squat',            // also the file name
  order: 90,                     // position in the list
  name: 'Goblet squat',
  aliases: ['kettlebell squat'], // other names people type
  equipment: [['dumbbells']],    // ways to do it; each lists every piece needed. [[]] = none. Names: src/exercises/equipment.ts
  kind: 'reps',                  // or 'hold' (then omit signal..minLoweringMs)
  views: ['side', 'front'],      // views the rules were written for; add 'oblique' if a diagonal camera works
  camera: 'Where to put the phone.',
  picture: 'Which moment a picture should show.',
  howTo: ['Step one.', 'Step two.', 'Step three.'],
  breathing: 'When to breathe in and out.',
  sources: [{ id: 'key', citation: 'Authors. Title. Journal, year.', url: 'https://…' }],
  sourceNotes: { key: 'What the source says that is used in the text and not in a check.' },
  cannotSee: ['A fault that matters here and that the camera cannot detect.'],
  required: ['shoulder', 'hip', 'knee', 'ankle'], // joints that must be in frame

  // Rep counting: one angle, its rest end, and two thresholds with a gap between them.
  signal: (f) => pick(f, f.knee),
  rest: 'high',                  // the angle is large at rest (standing) and small at the far point
  enter: 140,                    // a rep starts when the angle crosses this, leaving rest
  exit: 155,                     // and ends when it crosses this, coming back
  effort: 'back',                // the lifting half: 'out' (leaving rest) or 'back'. The app prompts breathing out on it.
  phases: { out: 'Going down', back: 'Standing up' }, // what the body does in each half, shown beside the breathing direction
  minLoweringMs: 700,            // 0 turns the generic tempo check off

  // Numbers the checks read. Each is tracked over the rep as { min, max }.
  metrics: (f) => ({ knee: pick(f, f.knee), thigh: pick(f, f.thigh) }),

  checks: [
    {
      id: 'depth',
      source: 'key',             // omit for a coaching heuristic with no source read
      cue: 'Short instruction, spoken mid-set.',
      why: 'What the source says, and what was measured.',
      views: ['side'],           // omit if it can be judged from every accepted view
      still: true,               // false if it needs movement and cannot be judged from a picture
      test: (s) => (s.m['thigh']?.min ?? 0) > 15, // true = fault
    },
  ],
});
```

## What a check can read

`test` receives the rep's statistics:

| Field | Meaning |
| --- | --- |
| `s.m[name].min` / `.max` | what each metric did over the rep |
| `s.start[name]` | each metric in the rest position just before the rep (the set-up) |
| `s.rest` | the driving angle at rest before the rep |
| `s.outMs` / `s.backMs` | time leaving rest, and time coming back |
| `s.view` | `'side'`, `'front'` or `'oblique'` |

Metrics are built from `Features` (`src/pose/features.ts`): joint angles
(`knee`, `hip`, `elbow`, `shoulder`), `torsoLean` and `torsoLeanSigned`,
`shin`, `thigh`, `hipSag`, `kneeOverAnkle`, `elbowOverShoulder`,
`wristAheadOfLeg`, `shoulderAheadOfWrist`, `kneePastToe`, `forearmLean`,
`hipBelowShoulderKnee`, `gripWidth`, `upperArm`, `wristAboveShoulder`,
`noseAboveWrist`, `stance`, `yaw`. If a rule needs a
measurement that is not there, add it to `computeFeatures` with a unit test.

## Rules for rules

- **Sourced or labelled.** A check either names a source that was read in
  full, or has no `source` and is shown to the user as a coaching heuristic.
- **Margins.** Joint angles from one camera are approximate. Put a margin on
  the published criterion and say so in `why`.
- **Say what cannot be seen.** `cannotSee` is shown to the user. If the most
  important fault of the lift is invisible to a pose model (a rounded back in
  a deadlift), it goes first.
- **Order is priority.** Only the first fault of a rep is spoken.
- **`s.m` covers the rep, not the rest position.** Metrics are tracked from
  the moment the signal crosses `enter` until it crosses `exit`. A rule about
  the rest end of the movement (arms straight between pulls, standing tall
  between hinges) reads `s.rest` or `s.start`, not `s.m`. Leave room between
  `exit` and the rule's threshold, or a rep that falls short is never counted.
