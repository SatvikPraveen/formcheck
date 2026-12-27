import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import type { Pt } from './landmarks';

export interface Detection {
  /** Landmarks in image coordinates, 0..1, for drawing. */
  image: Pt[];
  /** Landmarks in metres around the mid-hip, for measuring. */
  world: Pt[];
}

const base = import.meta.env.BASE_URL;

/** Wraps the pose model. Both the runtime and the model are served from this app's own origin. */
export class Detector {
  private mode: 'VIDEO' | 'IMAGE' = 'VIDEO';
  private lastTs = 0;
  private constructor(private readonly lm: PoseLandmarker) {}

  static async create(): Promise<Detector> {
    const fileset = await FilesetResolver.forVisionTasks(`${base}mediapipe/wasm`);
    const make = (delegate: 'GPU' | 'CPU'): Promise<PoseLandmarker> =>
      PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${base}models/pose_landmarker_full.task`, delegate },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    try {
      return new Detector(await make('GPU'));
    } catch {
      return new Detector(await make('CPU'));
    }
  }

  private async setMode(mode: 'VIDEO' | 'IMAGE'): Promise<void> {
    if (this.mode === mode) return;
    await this.lm.setOptions({ runningMode: mode });
    this.mode = mode;
  }

  async video(frame: HTMLVideoElement): Promise<Detection | null> {
    await this.setMode('VIDEO');
    // The model requires strictly increasing timestamps, whatever the media clock does (seeking, looping).
    this.lastTs = Math.max(this.lastTs + 1, performance.now());
    return pack(this.lm.detectForVideo(frame, this.lastTs));
  }

  async image(img: HTMLImageElement | ImageBitmap): Promise<Detection | null> {
    await this.setMode('IMAGE');
    return pack(this.lm.detect(img));
  }
}

type Raw = { x: number; y: number; z: number; visibility?: number };
function pack(r: { landmarks: Raw[][]; worldLandmarks: Raw[][] }): Detection | null {
  const image = r.landmarks[0];
  const world = r.worldLandmarks[0];
  if (!image || !world) return null;
  const pt = (p: Raw): Pt => ({ x: p.x, y: p.y, z: p.z, v: p.visibility ?? 0 });
  return { image: image.map(pt), world: world.map(pt) };
}
