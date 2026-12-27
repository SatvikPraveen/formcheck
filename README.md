# FormCheck

Name an exercise, then point the camera at yourself, or upload a video or a
picture. FormCheck counts the reps, tells you out loud what is wrong with each
one (depth, posture, tempo) and prompts the breathing pattern, so you do not
have to look anything up between sets.

**Everything is analysed on the device. No frame, picture or measurement is
sent anywhere.** The pose model and its runtime are served from the app's own
origin, and the page's Content Security Policy allows connections to that
origin only.

Live: **https://satvikpraveen.github.io/formcheck/** (open it on your phone; the camera works there because the page is served over HTTPS).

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

Angles are in degrees. Rules live in `src/exercises/index.ts`. Each threshold
adds a margin to the published criterion, because joint angles estimated from
one camera are approximate.

| Exercise | View | Fault | Rule | Basis |
| --- | --- | --- | --- | --- |
| Squat | side, front | Too shallow | thigh stays more than 15 above parallel | Myer 2014 |
| | side | Folding forward | trunk leans more than 20 further forward than the shins | Myer 2014 |
| | front | Knees caving | knee width under 80% of ankle width | Myer 2014 |
| | any | Dropping | descent under 0.7 s, or shorter than the ascent | Myer 2014, relaxed |
| Push-up | side | Hips sagging / too high | hips more than 7% of body length below, or 10% above, the shoulder-ankle line | ACE |
| | side | Too shallow | elbow never under 100 | ACE |
| | side | No lockout | elbow under 160 at the top | ACE |
| Lunge | side | Too shallow | the more bent knee stays above 110 | heuristic |
| | side | Leaning forward | torso more than 25 from upright | heuristic |
| Overhead press | side | Leaning back | torso more than 15 from upright | heuristic |
| | side, front | No lockout | elbow under 155 or arm under 150 of elevation at the top | heuristic |
| Biceps curl | side | Swinging | torso rocks through more than 12 | heuristic |
| | side, front | Elbows drifting | upper arm more than 35 from the torso | heuristic |
| | side, front | Short range | elbow never under 60 | heuristic |
| Plank | side | Hips sagging / too high | as for the push-up, held for 0.7 s | heuristic |
| Rep exercises other than the squat | any | Lowering too fast | lowering phase under 0.6 to 0.7 s | heuristic |

"Heuristic" means a common coaching rule with no source read for it yet.

The screen says which checks are active from where you are standing and which
are not visible from there.

### Sources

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

## What it cannot do

- **Breathing is prompted, not measured.** A camera cannot see breathing
  reliably. The app shows the pattern for the exercise and says "breathe in"
  and "breathe out" in time with the phases of your rep (out on the effort).
- **It cannot see the spine.** The model gives shoulders and hips, not the
  curve between them, so a rounded lower back in a deadlift or squat is not
  detected. That is why there is no deadlift yet.
- **It cannot see grip, foot pressure, bar path or load.**
- **Depth is estimated from one camera.** Stand 2 to 3 metres away with the
  phone upright and level, whole body in frame.
- **It is not medical advice** and does not replace a coach, least of all
  under heavy load or with an injury.

## Tests

`tests/unit` builds stick figures with known joint angles and plays them
through the engine: clean reps count with no faults, each fault is raised by
the pose that has it and by no other, wobble at the top counts nothing, a body
part out of frame blocks judgement, and a picture is judged without the motion
checks. The live pipeline has been run in a browser on real photographs and a
synthetic camera. The squat and push-up criteria come from the sources above;
the margins added to them, and the rules marked heuristic, have not yet been
validated against recorded sets of real lifters.

## Licence

Apache-2.0. MediaPipe and the pose model are Apache-2.0 (Google).
