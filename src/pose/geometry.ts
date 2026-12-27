import type { Pt } from './landmarks';

export interface V3 { x: number; y: number; z: number }

export const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const dot = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const len = (a: V3): number => Math.hypot(a.x, a.y, a.z);
export const mid = (a: V3, b: V3): V3 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
export const deg = (rad: number): number => (rad * 180) / Math.PI;

/** Angle between two vectors in degrees, 0..180. Zero-length input gives NaN. */
export function angleBetween(u: V3, v: V3): number {
  const d = len(u) * len(v);
  if (d === 0) return NaN;
  return deg(Math.acos(Math.min(1, Math.max(-1, dot(u, v) / d))));
}

/** Interior angle at joint b formed by a-b-c, in degrees. A straight limb is 180. */
export const jointAngle = (a: V3, b: V3, c: V3): number => angleBetween(sub(a, b), sub(c, b));

/**
 * How far p sits above or below the line a->b, as a fraction of the line's
 * length; positive means below (y points down). Only the offset within the
 * vertical plane through the line counts, so a sideways offset (hips narrower
 * than shoulders) is not read as a sag. A vertical line has no "below": NaN.
 */
export function signedOffLine(a: V3, b: V3, p: V3): number {
  const ab = sub(b, a);
  const l = len(ab);
  if (l === 0) return NaN;
  const u = { x: ab.x / l, y: ab.y / l, z: ab.z / l };
  // Down, with its component along the line removed: the in-plane normal.
  const n = { x: -u.y * u.x, y: 1 - u.y * u.y, z: -u.y * u.z };
  const nl = len(n);
  if (nl < 1e-6) return NaN;
  return dot(sub(p, a), n) / nl / l;
}

export const visible = (p: Pt | undefined, min: number): boolean => p !== undefined && p.v >= min;
