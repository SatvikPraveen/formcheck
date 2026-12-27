import { describe, expect, it } from 'vitest';
import { OneEuro } from '../../src/pose/filter';
import { jointAngle, signedOffLine } from '../../src/pose/geometry';

const p = (x: number, y: number, z = 0) => ({ x, y, z });

describe('geometry', () => {
  it('measures joint angles in 3D', () => {
    expect(jointAngle(p(1, 0), p(0, 0), p(0, 1))).toBeCloseTo(90);
    expect(jointAngle(p(-1, 0), p(0, 0), p(1, 0))).toBeCloseTo(180);
    expect(jointAngle(p(1, 0, 0), p(0, 0, 0), p(0, 0, 1))).toBeCloseTo(90);
    expect(jointAngle(p(0, 0), p(0, 0), p(1, 0))).toBeNaN();
  });
  it('signs the offset from a line by the vertical: below is positive', () => {
    expect(signedOffLine(p(0, 0), p(2, 0), p(1, 0.2))).toBeCloseTo(0.1);
    expect(signedOffLine(p(0, 0), p(2, 0), p(1, -0.2))).toBeCloseTo(-0.1);
  });
});

describe('One Euro filter', () => {
  it('holds a constant and damps jitter', () => {
    const f = new OneEuro();
    let out = 0;
    let spread = 0;
    for (let i = 0; i < 120; i++) {
      out = f.filter(10 + (i % 2 ? 0.5 : -0.5), i / 30);
      if (i > 60) spread = Math.max(spread, Math.abs(out - 10));
    }
    expect(spread).toBeLessThan(0.25);
  });
  it('follows a fast movement without long lag', () => {
    const f = new OneEuro();
    let out = 0;
    for (let i = 0; i < 30; i++) out = f.filter(i < 5 ? 0 : 100, i / 30);
    expect(out).toBeGreaterThan(99);
  });
});
