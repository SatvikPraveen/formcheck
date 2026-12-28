import { describe, expect, it } from 'vitest';
import { Session } from '../../src/engine/session';
import { EXERCISES } from '../../src/exercises';
import type { Exercise } from '../../src/engine/types';
import { computeFeatures } from '../../src/pose/features';
import type { Pt } from '../../src/pose/landmarks';
import { build, lerp, play, prone, standing, type Joints } from './figure';

/** Behaviour tests for the exercises added for a gym with dumbbells, benches, a cable machine, a Smith machine and a dip station. */

const ex = (id: string): Exercise => {
  const e = EXERCISES.find((x) => x.id === id);
  if (!e) throw new Error(`no exercise ${id}`);
  return e;
};
/** Plays two reps and returns the fault ids of each. */
const faultsOf = (id: string, pose: (d: number) => Pt[], opts: Parameters<typeof play>[2] = {}): string[][] => {
  const s = new Session(ex(id));
  play(s, pose, { reps: 2, ...opts });
  return s.reps.map((r) => r.faults.map((f) => f.id));
};
const twice = (...faults: string[]): string[][] => [faults, faults];
const rad = (d: number): number => (d * Math.PI) / 180;

describe('new measurements', () => {
  it('reads the hands against the shoulders and the nose against the hands', () => {
    const hanging = computeFeatures(build(standing({ arm: 0, elbow: 180 })));
    expect(hanging.wristAboveShoulder).toBeLessThan(-1);
    const overhead = computeFeatures(build(standing({ arm: 180, elbow: 180 })));
    expect(overhead.wristAboveShoulder).toBeGreaterThan(1);
    expect(overhead.noseAboveWrist).toBeLessThan(-0.5);
  });
  it('names the standing leg when one foot is raised', () => {
    const j = standing();
    expect(computeFeatures(build(j)).stance).toBe('left');
    expect(computeFeatures(build(j, { right: { ankle: { x: -0.3, y: -0.4 } } })).stance).toBe('left');
    const raisedNear = { ...j, ankle: { x: 0.2, y: -0.4 } };
    expect(computeFeatures(build(raisedNear, { right: { ankle: j.ankle } })).stance).toBe('right');
  });
});

describe('goblet squat', () => {
  const squat = (o: { shin?: number; thigh?: number; torso?: number } = {}) => (d: number) =>
    build(standing({ shin: (o.shin ?? 30) * d, thigh: (o.thigh ?? 75) * d, torso: (o.torso ?? 30) * d }));
  it('counts clean reps and flags bowing forward and a shallow squat', () => {
    expect(faultsOf('goblet-squat', squat())).toEqual(twice());
    expect(faultsOf('goblet-squat', squat({ torso: 60 }))).toEqual(twice('bowing'));
    expect(faultsOf('goblet-squat', squat({ shin: 25, thigh: 55, torso: 25 }))).toEqual(twice('depth'));
  });
});

describe('step-up', () => {
  // d = 0: near foot on the bench, far leg hanging to the floor. d = 1: standing on the bench.
  const step = (o: { thigh?: number; top?: number; torso?: number; floorBend?: number } = {}) => (d: number) => {
    const j = standing({ thigh: lerp(o.thigh ?? 90, o.top ?? 0, d), torso: o.torso ?? 5 });
    const bend = (o.floorBend ?? 0) * (1 - d);
    const knee = { x: j.hip.x + bend, y: j.hip.y + Math.sqrt(0.45 ** 2 - bend ** 2) };
    return build(j, { right: { knee, ankle: { x: knee.x - bend, y: knee.y + Math.sqrt(0.45 ** 2 - bend ** 2) } } });
  };
  it('counts clean reps', () => {
    expect(faultsOf('step-up', step())).toEqual(twice());
  });
  it('flags leaning forward, a bent floor leg, a step that is too high and not standing up', () => {
    expect(faultsOf('step-up', step({ torso: 50 }))).toEqual(twice('lean'));
    expect(faultsOf('step-up', step({ floorBend: 0.23 }))).toEqual(twice('floor-leg'));
    expect(faultsOf('step-up', step({ thigh: 115 }))).toEqual(twice('step-height'));
    expect(faultsOf('step-up', step({ top: 25 }))).toEqual(twice('finish'));
  });
});

describe('single-leg deadlift', () => {
  // The near leg stands. `follow` is how much of the trunk's tilt the raised leg matches: 1 = in line with the body.
  const hinge = (o: { shin?: number; thigh?: number; torso?: number; follow?: number } = {}) => (d: number) => {
    const torso = (o.torso ?? 70) * d;
    const j = standing({ shin: (o.shin ?? -8) * d, thigh: (o.thigh ?? 20) * d, torso, arm: torso, elbow: 180 });
    const t = rad(torso * (o.follow ?? 1));
    const dir = { x: -Math.sin(t), y: Math.cos(t) };
    return build(j, { right: { knee: { x: j.hip.x + dir.x * 0.45, y: j.hip.y + dir.y * 0.45 }, ankle: { x: j.hip.x + dir.x * 0.9, y: j.hip.y + dir.y * 0.9 - 0.01 } } });
  };
  it('counts clean reps', () => {
    expect(faultsOf('single-leg-deadlift', hinge())).toEqual(twice());
  });
  it('flags a locked knee, squatting, the raised leg out of line and a short hinge', () => {
    expect(faultsOf('single-leg-deadlift', hinge({ shin: 0, thigh: 3 }))).toEqual(twice('knee-locked'));
    expect(faultsOf('single-leg-deadlift', hinge({ shin: 25, thigh: 40, torso: 50 }))).toEqual(twice('knee-bend'));
    expect(faultsOf('single-leg-deadlift', hinge({ follow: 0.4 }))).toEqual(twice('leg-line'));
    expect(faultsOf('single-leg-deadlift', hinge({ thigh: 18, torso: 35 }))).toEqual(twice('range'));
  });
});

describe('cable pull-through', () => {
  const pull = (o: { shin?: number; thigh?: number; torso?: number; top?: number } = {}) => (d: number) =>
    build(standing({ shin: (o.shin ?? 10) * d, thigh: lerp(o.top ?? 0, o.thigh ?? 30, d), torso: lerp(o.top ?? 0, o.torso ?? 50, d) }));
  it('counts clean reps', () => {
    expect(faultsOf('cable-pull-through', pull())).toEqual(twice());
  });
  it('flags hips not pushed through, locked knees, squatting and a short hinge', () => {
    expect(faultsOf('cable-pull-through', pull({ top: 8 }))).toEqual(twice('not-through'));
    expect(faultsOf('cable-pull-through', pull({ shin: 0, thigh: 5, torso: 70 }))).toEqual(twice('knees-locked'));
    expect(faultsOf('cable-pull-through', pull({ shin: 30, thigh: 45, torso: 30 }))).toEqual(twice('squatting'));
    expect(faultsOf('cable-pull-through', pull({ shin: 5, thigh: 20, torso: 30 }))).toEqual(twice('range'));
  });
});

describe('single-arm dumbbell row', () => {
  // The far arm supports on the bench and stays straight; the near arm rows.
  const row = (o: { torso?: number; top?: number; start?: number } = {}) => (d: number) => {
    const torso = o.torso ?? 80;
    const support = standing({ torso, arm: torso, elbow: 178 });
    return build(standing({ torso, arm: lerp(torso, torso - 60, d), elbow: lerp(o.start ?? 175, o.top ?? 80, d) }), { right: { elbow: support.elbow, wrist: support.wrist } });
  };
  it('counts clean reps', () => {
    expect(faultsOf('single-arm-row', row())).toEqual(twice());
  });
  it('flags a body that is too upright, a short pull and an arm that never straightens', () => {
    expect(faultsOf('single-arm-row', row({ torso: 32 }))).toEqual(twice('too-upright'));
    expect(faultsOf('single-arm-row', row({ top: 115 }))).toEqual(twice('range'));
    expect(faultsOf('single-arm-row', row({ start: 148 }))).toEqual(twice('extension'));
  });
  it('flags twisting the shoulders to lift', () => {
    // The far shoulder and hip swing 0.22 m along the image at the top, which turns the trunk about 30 degrees.
    const twist = (d: number): Pt[] => {
      const pose = row()(d);
      return pose.map((p, i) => (i === 12 || i === 24 ? { ...p, x: p.x - 0.22 * d } : p));
    };
    expect(faultsOf('single-arm-row', twist).map((f) => f.includes('rotation'))).toEqual([true, true]);
  });
});

describe('cable row', () => {
  const row = (o: { rock?: number; top?: number; start?: number } = {}) => (d: number) =>
    build(standing({ torso: -(o.rock ?? 0) * d, arm: lerp(80, -10, d), elbow: lerp(o.start ?? 175, o.top ?? 80, d) }));
  it('counts clean reps', () => {
    expect(faultsOf('cable-row', row())).toEqual(twice());
  });
  it('flags rocking back, a short pull and an arm that never straightens', () => {
    expect(faultsOf('cable-row', row({ rock: 28 }))).toEqual(twice('rocking'));
    expect(faultsOf('cable-row', row({ top: 115 }))).toEqual(twice('range'));
    expect(faultsOf('cable-row', row({ start: 148 }))).toEqual(twice('extension'));
  });
});

describe('inverted row', () => {
  const row = (o: { top?: number; start?: number; sag?: number } = {}) => (d: number) => build(prone(lerp(o.start ?? 175, o.top ?? 80, d), o.sag ?? 0));
  it('counts clean reps', () => {
    expect(faultsOf('inverted-row', row())).toEqual(twice());
  });
  it('flags dropped hips, a short pull and arms that never straighten', () => {
    expect(faultsOf('inverted-row', row({ sag: 0.15 }))).toEqual(twice('hips'));
    expect(faultsOf('inverted-row', row({ top: 110 }))).toEqual(twice('range'));
    expect(faultsOf('inverted-row', row({ start: 148 }))).toEqual(twice('extension'));
  });
});

describe('pull-up', () => {
  // Hands stay on the bar; the body rises. Built from the hands down: the elbow bends and the shoulder comes up to the hands.
  const pull = (o: { top?: number; start?: number; swing?: number } = {}) => (d: number): Pt[] => {
    const elbowAngle = lerp(o.start ?? 175, o.top ?? 30, d);
    const UPPER = 0.3, FORE = 0.28;
    const reach = Math.sqrt(UPPER ** 2 + FORE ** 2 - 2 * UPPER * FORE * Math.cos(rad(elbowAngle)));
    const wrist = { x: 0.1, y: -2.2 };
    const shoulder = { x: 0, y: wrist.y + Math.sqrt(reach ** 2 - 0.1 ** 2) };
    // Elbow: on the circle of radius UPPER about the shoulder and FORE about the wrist, in front of the body.
    const a = (UPPER ** 2 - FORE ** 2 + reach ** 2) / (2 * reach);
    const hgt = Math.sqrt(Math.max(0, UPPER ** 2 - a ** 2));
    const ux = (wrist.x - shoulder.x) / reach, uy = (wrist.y - shoulder.y) / reach;
    const elbow = { x: shoulder.x + ux * a - uy * hgt, y: shoulder.y + uy * a + ux * hgt };
    const lean = rad((o.swing ?? 0) * Math.sin(Math.PI * d));
    const hip = { x: shoulder.x - Math.sin(lean) * 0.5, y: shoulder.y + Math.cos(lean) * 0.5 };
    const j: Joints = { shoulder, elbow, wrist, hip, knee: { x: hip.x, y: hip.y + 0.45 }, ankle: { x: hip.x, y: hip.y + 0.9 } };
    return build(j);
  };
  it('counts clean reps and cues breathing out on the way up', () => {
    const s = new Session(ex('pull-up'));
    const events = play(s, pull(), { backMs: 1500 });
    expect(s.reps.map((r) => r.faults.map((f) => f.id))).toEqual([[]]);
    expect(events.find((e) => e.type === 'phase')).toMatchObject({ phase: 'out', breath: 'exhale' });
  });
  it('flags a pull that stops short, arms that never straighten, swinging and dropping', () => {
    expect(faultsOf('pull-up', pull({ top: 105 }), { backMs: 1500 })).toEqual(twice('height'));
    expect(faultsOf('pull-up', pull({ start: 150 }), { backMs: 1500 })).toEqual(twice('extension'));
    expect(faultsOf('pull-up', pull({ swing: 25 }), { backMs: 1500 })).toEqual(twice('swinging'));
    expect(faultsOf('pull-up', pull(), { backMs: 500 })).toEqual(twice('dropping'));
  });
  it('does not judge someone standing with their arms down', () => {
    const s = new Session(ex('pull-up'));
    play(s, (d) => build(standing({ arm: 0, elbow: lerp(175, 60, d) })));
    expect(s.reps).toHaveLength(0);
    expect(s.blocked).toMatch(/Hang from the bar/);
  });
});

describe('cable lat pulldown', () => {
  const pull = (o: { arm?: number; top?: number; start?: number; lean?: number } = {}) => (d: number) =>
    build(standing({ torso: -(o.lean ?? 0) * d, arm: lerp(175, o.arm ?? 60, d), elbow: lerp(o.start ?? 175, o.top ?? 60, d) }));
  it('counts clean reps and flags a short pull, leaning back and arms that never straighten', () => {
    expect(faultsOf('lat-pulldown', pull())).toEqual(twice());
    expect(faultsOf('lat-pulldown', pull({ arm: 155, top: 122 }))).toEqual(twice('range'));
    expect(faultsOf('lat-pulldown', pull({ lean: 30 }))).toEqual(twice('lean-back'));
    expect(faultsOf('lat-pulldown', pull({ start: 148 }))).toEqual(twice('extension'));
  });
});

describe('half-kneeling press', () => {
  const press = (o: { top?: number; lean?: number } = {}) => (d: number) =>
    build(standing({ shin: 90, thigh: 0, torso: -(o.lean ?? 0) * d, arm: lerp(60, 175, d), elbow: lerp(60, o.top ?? 175, d) }));
  it('counts clean reps and flags leaning back and a missing lockout', () => {
    expect(faultsOf('half-kneeling-press', press())).toEqual(twice());
    expect(faultsOf('half-kneeling-press', press({ lean: 20 }))).toEqual(twice('lean'));
    expect(faultsOf('half-kneeling-press', press({ top: 140 }))).toEqual(twice('lockout'));
  });
});

describe('lateral raise', () => {
  const raise = (o: { top?: number; elbow?: number; swing?: number; lag?: number } = {}) => (d: number) => {
    const far = standing({ arm: lerp(8, (o.top ?? 90) - (o.lag ?? 0), d), elbow: 165 });
    return build(standing({ torso: -(o.swing ?? 0) * d, arm: lerp(8, o.top ?? 90, d), elbow: lerp(165, o.elbow ?? 165, d) }),
      { view: 'front', ...(o.lag ? { right: { elbow: far.elbow, wrist: far.wrist } } : {}) });
  };
  it('counts clean reps', () => {
    expect(faultsOf('lateral-raise', raise())).toEqual(twice());
  });
  it('flags raising too high, not high enough, bent elbows, swinging and uneven arms', () => {
    expect(faultsOf('lateral-raise', raise({ top: 120 }))).toEqual(twice('too-high'));
    expect(faultsOf('lateral-raise', raise({ top: 65 }))).toEqual(twice('not-high'));
    expect(faultsOf('lateral-raise', raise({ elbow: 110 }))).toEqual(twice('elbows'));
    expect(faultsOf('lateral-raise', raise({ swing: 24 }))).toEqual(twice('swinging'));
    expect(faultsOf('lateral-raise', raise({ lag: 30 }))).toEqual(twice('uneven'));
  });
});

describe('triceps pushdown', () => {
  const push = (o: { bottom?: number; drift?: number; lean?: number } = {}) => (d: number) =>
    build(standing({ torso: o.lean ?? 10, arm: lerp(o.drift ?? 5, 5, d), elbow: lerp(75, o.bottom ?? 175, d) }));
  it('counts clean reps and flags drifting elbows, a missing lockout and leaning over', () => {
    expect(faultsOf('triceps-pushdown', push())).toEqual(twice());
    expect(faultsOf('triceps-pushdown', push({ drift: 60 }))).toEqual(twice('elbows-drift'));
    expect(faultsOf('triceps-pushdown', push({ bottom: 150 }))).toEqual(twice('lockout'));
    expect(faultsOf('triceps-pushdown', push({ lean: 35 }))).toEqual(twice('lean'));
  });
});

describe('overhead triceps extension', () => {
  const ext = (o: { bottom?: number; start?: number; arm?: number; lean?: number } = {}) => (d: number) =>
    build(standing({ torso: -(o.lean ?? 0), arm: lerp(172, o.arm ?? 172, d), elbow: lerp(o.start ?? 175, o.bottom ?? 60, d) }));
  it('counts clean reps and flags elbows dropping forward, a short range, bent arms at the top and leaning back', () => {
    expect(faultsOf('overhead-triceps-extension', ext())).toEqual(twice());
    expect(faultsOf('overhead-triceps-extension', ext({ arm: 135 }))).toEqual(twice('elbows-forward'));
    expect(faultsOf('overhead-triceps-extension', ext({ bottom: 105 }))).toEqual(twice('range'));
    expect(faultsOf('overhead-triceps-extension', ext({ start: 150 }))).toEqual(twice('lockout'));
    expect(faultsOf('overhead-triceps-extension', ext({ lean: 20 }))).toEqual(twice('arching'));
  });
});

describe('knee raise', () => {
  const raise = (o: { top?: number; swing?: number } = {}) => (d: number) => build(standing({ thigh: (o.top ?? 90) * d, shin: -(o.top ?? 90) * d, torso: -(o.swing ?? 0) * d }));
  it('counts clean reps and flags a low raise and swinging', () => {
    expect(faultsOf('knee-raise', raise())).toEqual(twice());
    expect(faultsOf('knee-raise', raise({ top: 65 }))).toEqual(twice('range'));
    expect(faultsOf('knee-raise', raise({ top: 110, swing: 24 }))).toEqual(twice('swinging'));
  });
});

describe('sit-up', () => {
  // Lying with the knees bent and feet anchored; `up` is the trunk's angle above the floor at the top.
  const sit = (up = 75) => (d: number) => {
    const a = rad(lerp(5, up, d));
    const hip = { x: 0, y: 0 };
    const shoulder = { x: Math.cos(a) * 0.5, y: -Math.sin(a) * 0.5 };
    const j: Joints = { shoulder, elbow: { x: shoulder.x - 0.1, y: shoulder.y + 0.1 }, wrist: { x: shoulder.x, y: shoulder.y + 0.05 }, hip, knee: { x: -0.3, y: -0.33 }, ankle: { x: -0.65, y: 0 } };
    return build(j);
  };
  it('counts clean reps and flags stopping part of the way and throwing the body up', () => {
    expect(faultsOf('sit-up', sit())).toEqual(twice());
    expect(faultsOf('sit-up', sit(45))).toEqual(twice('range'));
    expect(faultsOf('sit-up', sit(), { outMs: 350 })).toEqual(twice('throwing'));
  });
});

describe('incline dumbbell press', () => {
  it('accepts a body lying back at an incline and refuses one standing upright', () => {
    const e = ex('incline-dumbbell-press');
    expect(e.ready?.test(computeFeatures(build(standing({ torso: -45 }))))).toBe(true);
    expect(e.ready?.test(computeFeatures(build(standing())))).toBe(false);
    expect(e.sources).toHaveLength(0);
  });
});

describe('lunge', () => {
  it('flags the front knee going past the toes', () => {
    expect(faultsOf('lunge', (d) => build(standing({ shin: 40 * d, thigh: 70 * d, torso: 5 })))).toEqual(twice('knee-forward'));
  });
});
