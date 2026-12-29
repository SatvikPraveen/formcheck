# FormCheck

[![CI](https://github.com/SatvikPraveen/formcheck/actions/workflows/ci.yml/badge.svg)](https://github.com/SatvikPraveen/formcheck/actions/workflows/ci.yml)
[![Deploy](https://github.com/SatvikPraveen/formcheck/actions/workflows/deploy.yml/badge.svg)](https://github.com/SatvikPraveen/formcheck/actions/workflows/deploy.yml)
[![Licence: Apache-2.0](https://img.shields.io/badge/licence-Apache--2.0-blue)](LICENSE)

Name an exercise, then point the camera at yourself, or upload a video or a
picture. FormCheck counts the reps, tells you out loud what is wrong with each
one (depth, posture, tempo) and prompts the breathing pattern, so you do not
have to look anything up between sets.

**Everything is analysed on the device. No frame, picture or measurement is
sent anywhere.** The pose model and its runtime are served from the app's own
origin, and the app makes no connection to any other. See
[Privacy](#privacy) for how that is enforced and how to check it.

The link at the top of this repository opens the live app. Open it on your phone; the camera works
there because the page is served over HTTPS.

<p align="center">
  <img src="docs/screenshots/app.png" alt="Three FormCheck screens on a phone: the list of exercises, the squat page with its steps and breathing direction, and My gym with a tick box for each piece of equipment" width="720" />
</p>

## Run it

```sh
npm install
npm run dev          # laptop: http://localhost:5183
npm run dev:phone    # phone on the same Wi-Fi: https://<laptop-ip>:5183
```

The first run downloads the pose model (9 MB) once and checks it against a
pinned SHA-256; a file with a different hash is refused.

`dev:phone` serves over HTTPS with a self-signed certificate, because browsers
only give camera access to secure origins. The phone shows a certificate
warning once; accept it.

```sh
npm test             # rule tests on synthetic figures
npm run build        # typecheck and production build in dist/
```

## Privacy

The app has no server side, no analytics and no remote assets. Two locks keep
it that way:

1. The page's Content Security Policy (`index.html`) allows connections to
   its own origin only.
2. `src/network-guard.ts` wraps `fetch`, `XMLHttpRequest`, `sendBeacon`,
   `WebSocket` and `EventSource` and refuses any address on another origin
   before the browser is asked.

The second lock exists because of a specific case. The pose runtime, MediaPipe
Tasks, contains a usage logger that posts performance metrics to
`odml.pa.googleapis.com` every 60 seconds and has no option to turn it off
(its NOTICE file says so). Both locks stop it. Checked by running the built
app with a camera for 75 seconds in Firefox: the guard recorded one refused
request to that host, and no request to another origin reached the network.
The same check against a build with only the first lock showed the browser
blocking the request under the policy.

To check it yourself: open the browser's network panel, use the app for more
than a minute, and look for any request that is not to the app's own address.
`window.__formcheckRefused` in the console lists what the guard turned away.

## How it works

1. **Pose.** MediaPipe Pose Landmarker (full model) finds 33 body landmarks in
   each frame, in metres around the hips.
2. **Smoothing.** A One Euro filter steadies each coordinate without lagging
   fast movement.
3. **Features.** Joint angles, torso lean, hip position against the
   shoulder-ankle line, and whether you are side-on or facing the camera.
4. **Gate.** A frame is judged only if the joints the exercise needs are in
   view and you are in a view the rules were written for. Otherwise the app
   says what to change and judges nothing.
5. **Reps.** A hysteresis state machine on one driving angle per exercise
   counts reps and ignores wobble. What each measurement did over the rep is
   kept and the rep is judged when it ends.
6. **Cues.** The most important fault of the rep is spoken; all of them are
   listed in the set summary with the reason.

A picture is judged as one moment: every check that does not need movement.

## Exercises and rules

Each exercise is one file in `src/exercises/library/`. The file holds the
how-to text, the breathing pattern, the rules with their thresholds, the
sources, and the list of faults the camera cannot see. The app shows all of
that on the exercise's page under "What it checks and what it cannot see".
To add an exercise, add a file: see
[docs/adding-an-exercise.md](docs/adding-an-exercise.md).

| Exercise | Equipment | Checks | Sourced from |
| --- | --- | --- | --- |
| Squat | none | depth, trunk against shins, knees caving, descent tempo | Myer 2014 |
| Goblet squat | dumbbells | bowing forward, knees caving; depth (heuristic) | Sussex sheet |
| Push-up | none | hips sagging or too high, depth, lockout | ACE protocol |
| Lunge | none | front thigh to parallel, forward lean, knee past the toes | Sussex sheet |
| Bulgarian split squat | bench | front thigh to parallel, forward lean, knee past the toes | Sussex sheet |
| Step-up | bench | forward lean, floor leg bent, step too high; standing up fully (heuristic) | Sussex sheet |
| Plank | none | hips sagging or too high | Sussex sheet |
| Hip bridge | none | hips not pushed through, hips pushed past the shoulder-knee line | Sussex sheets |
| Sit-up | sit-up bench or none | range, throwing the body up | heuristics |
| Overhead press | dumbbells, Smith machine or barbell | leaning back, uneven arms; lockout (heuristic) | Sussex sheets |
| Half-kneeling press | cable or dumbbells | leaning or arching, uneven arms; lockout (heuristic) | Sussex sheets |
| Lateral raise | dumbbells or cable | too high, not high enough, bent elbows, swinging, uneven arms | heuristics |
| Biceps curl | dumbbells, cable or barbell | swinging, elbows drifting, range | heuristics |
| Triceps pushdown | cable | elbows drifting, lockout, leaning over | heuristics |
| Overhead triceps extension | dumbbells or cable | elbows dropping forward, range, lockout, leaning back | heuristics |
| Romanian deadlift | dumbbells, Smith machine or barbell | knees locked, knees bending too much, weight away from the legs; hinge range (heuristic) | Sussex sheets |
| Single-leg deadlift | dumbbells | standing knee locked or bending too much, raised leg out of line; hinge range (heuristic) | Sussex sheets |
| Cable pull-through | cable | hips not pushed through, knees locked; squatting and hinge range (heuristics) | Sussex sheet |
| Dumbbell bench press | dumbbells + bench | uneven arms, wrists off the elbows, depth; lockout (heuristic) | Sussex sheet |
| Incline dumbbell press | dumbbells + bench | the flat-press checks applied to an incline | heuristics |
| Bench press | Smith machine or barbell, + bench | grip wider than 1.5 shoulder widths, uneven arms, wrists off the elbows, depth, lockout | Noteboom 2024, Sussex sheet |
| Bent-over row | dumbbells or barbell | too upright, torso heaving, bar not reaching the chest | Sussex sheet |
| Single-arm dumbbell row | dumbbells + bench | too upright, shoulders twisting, short pull, arm not straightening | Sussex sheet |
| Cable row | cable | body rocking, shoulders twisting, short pull, arm not straightening | Sussex sheet |
| Inverted row | Smith machine | hips dropping, short pull, arms not straightening | Sussex sheet |
| Pull-up | pull-up bar | chin not over the bar, arms not straightening, swinging, dropping | Sussex sheet |
| Cable lat pulldown | cable | short pull, leaning back, arms not straightening | heuristics |
| Dips | dip station | upper arms to parallel, lockout, knees tucked up | Sussex sheet |
| Knee raise | dip station or pull-up bar | thighs to hip level, swinging | heuristics |
| Deadlift | free barbell | hips below knees or shoulders behind the bar at the start, legs straightening first, bar away from the legs, lockout; leaning back (heuristic) | Sussex sheet, Lee 2024 |
| Trap bar deadlift | trap bar | hips below knees at the start, legs straightening first; lockout and leaning back (heuristics) | Sussex sheet |

Rep exercises also flag a lowering phase under 0.5 to 0.7 seconds (heuristic),
except the squat and the pull-up, which have their own sourced tempo rules,
and the deadlift, where a quick lowering is normal.

### My gym

The home screen has a "My gym" panel: tick the equipment your gym has and the
list shows only what you can do there, grouped by equipment. Nothing is
removed; unticked exercises are hidden and one click shows them all again.
The choice is saved on the device. A gym can also be given in the address,
for example `#gym=dumbbells,bench,cable,pull-up-bar,dip-station,smith,ab-bench`.
Equipment names are in `src/exercises/equipment.ts`.

### Breathing direction

Every counted exercise says which half of the rep to breathe out on and which
to breathe in on, shows it as a two-row table on the exercise page, and
prompts it live ("Breathe out · pressing up"). The rule is the same
everywhere: out on the lifting half, in on the lowering half. Each exercise
file marks its lifting half (`effort`) and names both halves (`phases`).
The app cannot see or hear breathing; it prompts in time with the movement.

"Heuristic" means a common coaching rule with no source read for it yet; the
app labels those rules as such. Each threshold adds a margin to the published
criterion, because joint angles estimated from one camera are approximate.

### Sources

Only documents that were read are listed. Copies of the quoted wording:

**Myer GD, Kushner AM, Brent JL, et al. The back squat: a proposed assessment
of functional deficits and technical factors that limit performance. Strength
and Conditioning Journal 36(6), December 2014.**

- Depth: "The athlete achieves full depth with the tops of the thighs at least
  parallel to the ground".
- Trunk: "the line of the trunk is maintained parallel to the line of the
  tibias from the lateral perspective".
- Knees: "The knees should track over the toes throughout the squat motion";
  "The lateral aspect of the knee should not cross the vertical plane of the
  medial malleolus when assessing for medial displacement".
- Tempo: "a controlled tempo with no less than 2:1 (descent: ascent) up to a
  4:1 ratio". The app is more lenient than this: it flags a descent shorter
  than the ascent, not every descent under twice the ascent, so that it does
  not interrupt ordinary reps. The set summary shows both times for each rep.
- Breathing under load: "inhale approximately 80% of maximal inhalation and
  hold their breath to increase intra-abdominal pressure to enhance stability
  of the vertebral column (i.e., Valsalva maneuver)".

**American Council on Exercise. Push-up Assessment Protocol.** A complete
push-up requires "Full elbow extension with a straight back and rigid torso in
the 'up' position" and "The chest touching the personal trainer's fist, a
rolled towel, or a foam block" in the down position; "The hips and shoulders
should be aligned (i.e., rigid trunk)".

**University of Sussex Sport. Level Three: Barbell Deadlift.** Teaching
points: "bar should be over mid foot"; "shoulders directly above the bar, hips
higher than knees"; "keeping the bar close, back stays in the same position";
"locking the knees and hips". Look out for: "leg fully extending with the back
still parallel to the ground", "thoracic spine flexing", "heels coming off the
floor", "knee and hip extension not at the same time".

**Lee J, Kim H, Ko S, Chang E. Biomechanical and neuromuscular insights into
deadlift variations. Exercise Science 33(2):109-114, 2024.** "athletes are
advised to maintain a close proximity of the bar to the body throughout the
exercise".

**Noteboom L, Belli I, Hoozemans MJM, Seth A, Veeger HEJ, Van Der Helm FCT.
Effects of bench press technique variations on musculoskeletal shoulder loads
and potential injury risk. Frontiers in Physiology 15:1393235, 2024.**
"narrower grip widths of < 1.5 BAW decreased acromioclavicular compression";
"scapula retraction, as well as a grip width of < 1.5 BAW, decreased
glenohumeral posterior shear force components and rotator cuff activity";
"shoulder abduction angles were shown to have a smaller effect on the joint
reaction forces than grip width and scapula pose" (so the app has no
elbow-flare rule).

**University of Sussex Sport technique sheets** (one page each: teaching
points and a "look out for" list of faults). Each exercise file quotes the
wording its rules rest on. Sheets used: Barbell Deadlift, Trap Bar Deadlift,
Romanian Deadlifts (barbell), Romanian Deadlifts (dumbbells), Bent Over
Barbell Row, Hip Bridge (barbell), Single Leg Hip Bridge, Bulgarian Split
Squat (dumbbell), Barbell Bench Press Variations, Dumbbell Bench Press,
Standing Barbell Press, Standing Dumbbell Press, Dips (Assisted), Goblet
Squat, Lunge, Step Ups, Plank, Single Leg Deadlift (two sheets), Cable Pull
Through, Single Arm Dumbbell Row, Half Kneeling Cable Row, TRX / Smith
Machine Inverted Row, Chin Ups, Half Kneeling Cable Press, Half Kneeling
Dumbbell Press. They are coaching documents from a university sport service,
not peer-reviewed studies. None of them mentions breathing.

**Deniz IE, Erdemir I. Influence of breathing strategies on maximal strength
output and hemodynamic parameters during bench press exercise.** *BMC Sports
Science, Medicine and Rehabilitation*, 2025.
[doi:10.1186/s13102-025-01460-4](https://doi.org/10.1186/s13102-025-01460-4).
Twelve trained men, 6 sets of 4 at 90 percent of their maximum, three
breathing patterns. Breathing in while lifting gave fewer completed sets and
less total weight than breathing out or holding; the authors recommend
breathing out during the lifting phase and describe that as the most commonly
recommended pattern. One small study of one exercise.

**Blazek D, Stastny P, Maszczyk A, Krawczyk M, Matykiewicz P, Petr M.
Systematic review of intra-abdominal and intrathoracic pressures initiated by
the Valsalva manoeuvre during high-intensity resistance exercises.** *Biology
of Sport*, 2019.
[doi:10.5114/biolsport.2019.88759](https://doi.org/10.5114/biolsport.2019.88759).
Used for two statements: breath holding is unavoidable above about 80 percent
of the one-repetition maximum, and forceful breath holding carries risk for
people with high blood pressure.

**Not used.** The NSCA "Basics of Strength and Conditioning Manual" and the
ACE exercise library would cover more exercises, but both sites refuse
automated readers, so nothing from them is cited beyond the ACE push-up
protocol, which is served openly.

## What it cannot do

- **Breathing is prompted, not measured.** A camera cannot see breathing
  reliably. The app shows the pattern for the exercise and says "breathe in"
  and "breathe out" in time with the phases of your rep (out on the effort).
- **It cannot see the spine.** The model gives shoulders and hips, not the
  curve between them, so a rounded back in a deadlift or squat is not
  detected. The deadlift page says so first in its list of blind spots.
- **Lying down is harder for the model.** Pose estimation is less reliable on
  a lifter on a bench than on one standing; check that the drawn skeleton
  matches your arms before trusting bench press cues.
- **It cannot see grip, foot pressure, bar path or load.**
- **Depth is estimated from one camera.** Stand 2 to 3 metres away with the
  phone upright and level, whole body in frame.
- **One person, head in frame, within 4 metres.** Google's model card for the
  pose model lists fitness and repetition counting and 3D pose measurements
  among its intended uses, and lists as out of scope: several people in the
  image, people further than about 4 metres from the camera, a head that is
  not visible, and anything needing metrically accurate depth.
- **It is not medical advice** and does not replace a coach, least of all
  under heavy load or with an injury.

## Tests

`tests/unit` builds stick figures with known joint angles and plays them
through the engine: clean reps count with no faults, each fault is raised by
the pose that has it, wobble at the top counts nothing, a movement already
under way when first seen is not judged, a body part out of frame blocks
judgement, and a picture is judged without the motion checks. A contract test
holds every file in the library to the same requirements: unique ids, a cue
and a reason for each check, sources that are both listed and used, and a list
of blind spots.

The live pipeline has been run in a browser on real photographs and a
synthetic camera. The margins added to the sourced criteria, and the rules
marked heuristic, have not yet been validated against recorded sets of real
lifters.

## Licence

FormCheck is released under the [Apache License 2.0](LICENSE); see
[NOTICE](NOTICE). The pose runtime (MediaPipe Tasks, Google) and the pose
model (BlazePose GHUM 3D, Google) are also Apache-2.0. Every bundled
component, its role and its licence are listed in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), and the licence and notice
texts are served with the app under `licenses/`.

---

If this was useful, a star helps others find it.
