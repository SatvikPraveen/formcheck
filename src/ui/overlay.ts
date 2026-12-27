import { MIN_VISIBILITY } from '../engine/session';
import { SKELETON, type Pt } from '../pose/landmarks';

/** Draws the detected skeleton over the frame so the user can see what the app sees. */
export function drawSkeleton(canvas: HTMLCanvasElement, pose: readonly Pt[] | null, w: number, h: number, colour: string): void {
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const g = canvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  if (!pose) return;
  const ok = (p: Pt | undefined): p is Pt => p !== undefined && p.v >= MIN_VISIBILITY;
  g.lineWidth = Math.max(3, w / 220);
  g.lineCap = 'round';
  g.strokeStyle = colour;
  g.fillStyle = '#ffffff';
  for (const [a, b] of SKELETON) {
    const p = pose[a], q = pose[b];
    if (!ok(p) || !ok(q)) continue;
    g.beginPath();
    g.moveTo(p.x * w, p.y * h);
    g.lineTo(q.x * w, q.y * h);
    g.stroke();
  }
  const r = Math.max(4, w / 180);
  for (let i = 11; i < pose.length; i++) {
    const p = pose[i];
    if (!ok(p)) continue;
    g.beginPath();
    g.arc(p.x * w, p.y * h, r, 0, Math.PI * 2);
    g.fill();
  }
}
