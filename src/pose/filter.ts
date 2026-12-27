import type { Pose, Pt } from './landmarks';

/**
 * One Euro filter (Casiez, Roussel and Vogel, CHI 2012): a low-pass filter
 * whose cutoff rises with speed, so a still body is steady and a moving one
 * is not lagged. One instance filters one scalar.
 */
export class OneEuro {
  private xPrev: number | null = null;
  private dxPrev = 0;
  private tPrev = 0;
  constructor(private readonly minCutoff = 1.5, private readonly beta = 0.05, private readonly dCutoff = 1.0) {}

  private static alpha(cutoff: number, dt: number): number {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  /** @param t time in seconds */
  filter(x: number, t: number): number {
    if (this.xPrev === null) {
      this.xPrev = x;
      this.tPrev = t;
      return x;
    }
    const dt = t - this.tPrev;
    if (!(dt > 0)) return this.xPrev;
    const dx = (x - this.xPrev) / dt;
    const aD = OneEuro.alpha(this.dCutoff, dt);
    const dxHat = aD * dx + (1 - aD) * this.dxPrev;
    const a = OneEuro.alpha(this.minCutoff + this.beta * Math.abs(dxHat), dt);
    const xHat = a * x + (1 - a) * this.xPrev;
    this.xPrev = xHat;
    this.dxPrev = dxHat;
    this.tPrev = t;
    return xHat;
  }
}

/** Filters every coordinate of a pose; visibility is passed through. */
export class PoseFilter {
  private filters: OneEuro[] = [];
  apply(pose: Pose, tMs: number): Pt[] {
    const t = tMs / 1000;
    return pose.map((p, i) => {
      const f = (k: number): OneEuro => (this.filters[i * 3 + k] ??= new OneEuro());
      return { x: f(0).filter(p.x, t), y: f(1).filter(p.y, t), z: f(2).filter(p.z, t), v: p.v };
    });
  }
  reset(): void {
    this.filters = [];
  }
}
