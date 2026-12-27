# Third-party notices

FormCheck is released under the Apache License 2.0 (see `LICENSE` and
`NOTICE`). The components below are separate works with their own licences.
None of the projects or institutions named here endorse FormCheck; their names
appear to give credit and to satisfy licence terms.

## Shipped with the app

| Component | Used for | Licence | Text served at |
| --- | --- | --- | --- |
| [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) (`@mediapipe/tasks-vision`) by Google LLC | the pose-estimation runtime: a JavaScript bundle and a WebAssembly binary | Apache-2.0 | `licenses/mediapipe-LICENSE.txt` |
| Components compiled into the MediaPipe WebAssembly runtime (Abseil, Eigen, FlatBuffers, TensorFlow, XNNPACK, OpenCV and about 120 others) | part of that binary | Apache-2.0, MIT, BSD and others, as listed by MediaPipe | `licenses/mediapipe-NOTICE.txt` |
| Pose Landmarker (Full) model, BlazePose GHUM 3D, by Google | finds 33 body landmarks in each frame | Apache-2.0, per Google's model card | `licenses/LICENSE.txt` (same licence text) |

The model is downloaded at build time from Google's model storage and pinned
by SHA-256 in `scripts/fetch-assets.mjs`; it is not stored in this repository.
Cite it as: Bazarevsky et al., "BlazePose: On-device Real-time Body Pose
tracking", CVPR Workshop on Computer Vision for Augmented and Virtual Reality,
2020; Xu et al., "GHUM & GHUML: Generative 3D Human Shape and Articulated Pose
Models", CVPR 2020.

### MediaPipe's usage logging is blocked

MediaPipe's NOTICE states that "MediaPipe Tasks APIs send metrics about the
performance and utilization of the APIs in your app to Google." The web
runtime posts those metrics to `odml.pa.googleapis.com` every 60 seconds and
has no option to disable it. FormCheck does not let that request leave the
device: the page's Content Security Policy allows connections to its own
origin only, and `src/network-guard.ts` refuses the request in code before the
browser is asked. Input images and video are never part of those metrics in
any case; MediaPipe's notice says they are processed on device.

## Used to build and test, not shipped

| Component | Licence |
| --- | --- |
| [Vite](https://vite.dev) | MIT |
| [TypeScript](https://www.typescriptlang.org) | Apache-2.0 |
| [Vitest](https://vitest.dev) | MIT |
| `@vitejs/plugin-basic-ssl` | MIT |

## Sources of the exercise rules

The technique documents the rules are taken from are cited in the README and
in each exercise file. They are quoted in short excerpts with attribution; no
document is reproduced, and none is distributed with the app.
