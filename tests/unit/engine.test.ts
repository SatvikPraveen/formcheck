import { describe, expect, it } from 'vitest';
import { Session, activeChecks, evaluateStill } from '../../src/engine/session';
import { EXERCISES, findExercises } from '../../src/exercises';
import type { Exercise } from '../../src/engine/types';
import { computeFeatures } from '../../src/pose/features';
import { bridge, build, lerp, play, prone, standing, supine, type BuildOpts } from './figure';

const ex = (id: string): Exercise => {
  const e = EXERCISES.find((x) => x.id === id);
  if (!e) throw new Error(id);
  return e;
};
const ids = (s: Session): string[][] => s.reps.map((r) => r.faults.map((f) => f.id));

const squatAt = (depth = 95, lean = 40, o: BuildOpts = {}) => (d: number) =>
  build(standing({ shin: 35 * d, thigh: depth * d, torso: lean * d }), o);

describe('features', () => {
  it('reads known angles from a side-on figure', () => {
    const f = computeFeatures(build(standing({ shin: 30, thigh: 80, torso: 40 })));
    expect(f.view).toBe('side');
    expect(f.near).toBe('left');
    expect(f.knee.left).toBeCloseTo(70, 5);
    expect(f.thigh.left).toBeCloseTo(10, 5);
    expect(f.torsoLean).toBeCloseTo(40, 5);
  });
  it('reads a straight body as straight although shoulders are wider than hips', () => {
    const f = computeFeatures(build(standing({ arm: 0, elbow: 180 })));
    expect(f.hip.left).toBeCloseTo(180, 3);
    expect(f.hip.right).toBeCloseTo(180, 3);
    expect(computeFeatures(build(standing({ torso: 60, thigh: 30 }))).hip.left).toBeCloseTo(90, 3);
    // The figure's elbows hang 2 cm wider than its shoulders: under 4 degrees, not the 6 a same-side line adds.
    expect(f.shoulder.left).toBeLessThan(4);
  });
  it('tells a figure facing the camera from one side-on', () => {
    expect(computeFeatures(build(standing(), { view: 'front' })).view).toBe('front');
  });
  it('measures hip sag as a signed fraction of body length', () => {
    expect(computeFeatures(build(prone(170, 0))).hipSag).toBeCloseTo(0, 3);
    expect(computeFeatures(build(prone(170, 0.1))).hipSag).toBeCloseTo(0.1, 3);
    expect(computeFeatures(build(prone(170, -0.12))).hipSag).toBeCloseTo(-0.12, 3);
  });
});

describe('side-view measurements', () => {
  it('knows which way the body faces and signs the lean by it', () => {
    const fwd = computeFeatures(build(standing({ torso: 20 })));
    expect(fwd.facing).toBe(1);
    expect(fwd.torsoLeanSigned).toBeCloseTo(20, 5);
    expect(computeFeatures(build(standing({ torso: -12 }))).torsoLeanSigned).toBeCloseTo(-12, 5);
  });
  it('measures the gap between the hands and the leg in shin lengths', () => {
    // Arms hanging straight down from upright shoulders: the wrists are on the line of the leg.
    const f = computeFeatures(build(standing({ arm: 0, elbow: 180 })));
    expect(f.wristAheadOfLeg).toBeCloseTo(0, 3);
    expect(f.shoulderAheadOfWrist).toBeCloseTo(0, 3);
    // Arms held 30 degrees forward: wrists 0.58 m * sin(30) in front of a vertical leg.
    expect(computeFeatures(build(standing({ arm: 30, elbow: 180 }))).wristAheadOfLeg).toBeCloseTo((0.58 * 0.5) / 0.45, 3);
  });
  it('measures the knee against the toes, the forearm against vertical and the hips against the shoulder-knee line', () => {
    // Toes are 0.20 m ahead of the ankle; a shin leaning 40 degrees puts the knee 0.289 m ahead.
    expect(computeFeatures(build(standing({ shin: 40, thigh: 40 }))).kneePastToe).toBeCloseTo((0.45 * Math.sin((40 * Math.PI) / 180) - 0.2) / 0.45, 3);
    expect(computeFeatures(build(standing())).kneePastToe).toBeLessThan(0);
    expect(computeFeatures(build(standing({ arm: 0, elbow: 180 }))).forearmLean.left).toBeCloseTo(0, 3);
    expect(computeFeatures(build(standing({ arm: 90, elbow: 180 }))).forearmLean.left).toBeCloseTo(90, 3);
    // A lying body: hips on the shoulder-knee line read zero, hips dropped below it read positive.
    expect(computeFeatures(build(prone(170, 0))).hipBelowShoulderKnee).toBeCloseTo(0, 2);
    expect(computeFeatures(build(prone(170, 0.1))).hipBelowShoulderKnee).toBeGreaterThan(0.05);
  });
  it('measures grip width in shoulder widths', () => {
    // The figure's wrists are 0.44 m apart and its shoulders 0.40 m.
    expect(computeFeatures(build(standing())).gripWidth).toBeCloseTo(1.1, 2);
  });
});

describe('rep bookkeeping', () => {
  it('does not judge a movement that was already under way when first seen', () => {
    const s = new Session(ex('squat'));
    // The recording starts at the bottom of a squat: the stand-up is half a rep and counts for nothing.
    for (let i = 0; i <= 30; i++) s.update(squatAt()(1 - i / 30), i * 33);
    expect(s.reps).toHaveLength(0);
    play(s, squatAt());
    expect(s.reps).toHaveLength(1);
  });
  it('records the set-up position each rep started from', () => {
    const s = new Session(ex('squat'));
    play(s, squatAt());
    expect(s.reps[0]?.stats.start['knee']).toBeCloseTo(180, 0);
    expect(s.reps[0]?.stats.rest).toBeCloseTo(180, 0);
  });
});

describe('squat', () => {
  it('counts clean reps with no faults and cues breathing by phase', () => {
    const s = new Session(ex('squat'));
    const events = play(s, squatAt(), { reps: 3 });
    expect(ids(s)).toEqual([[], [], []]);
    const breaths = events.flatMap((e) => (e.type === 'phase' && e.breath ? [e.breath] : []));
    expect(breaths).toEqual(['inhale', 'exhale', 'inhale', 'exhale', 'inhale', 'exhale']);
  });
  it('flags a shallow rep', () => {
    const s = new Session(ex('squat'));
    play(s, squatAt(60));
    expect(ids(s)).toEqual([['depth']]);
  });
  it('flags folding forward', () => {
    const s = new Session(ex('squat'));
    play(s, squatAt(95, 70));
    expect(ids(s)).toEqual([['chest']]);
  });
  it('flags dropping too fast', () => {
    const s = new Session(ex('squat'));
    play(s, squatAt(), { outMs: 300 });
    expect(ids(s)).toEqual([['tempo']]);
  });
  it('flags a descent shorter than the ascent, even a slow one', () => {
    const s = new Session(ex('squat'));
    play(s, squatAt(), { outMs: 900, backMs: 1800 });
    expect(ids(s)).toEqual([['tempo']]);
  });
  it('judges the trunk against the shins, not against vertical', () => {
    // The same 50 degree lean is fine over shins at 35 degrees and a fault over upright shins.
    const matched = new Session(ex('squat'));
    play(matched, (d) => build(standing({ shin: 35 * d, thigh: 95 * d, torso: 50 * d })));
    expect(ids(matched)).toEqual([[]]);
    const upright = new Session(ex('squat'));
    play(upright, (d) => build(standing({ shin: 10 * d, thigh: 95 * d, torso: 50 * d })));
    expect(ids(upright)).toEqual([['chest']]);
  });
  it('flags knees caving in, from the front only', () => {
    const front = new Session(ex('squat'));
    play(front, squatAt(95, 40, { view: 'front', kneeHalf: 0.09 }));
    expect(ids(front)).toEqual([['knees']]);
    const side = new Session(ex('squat'));
    play(side, squatAt(95, 40, { kneeHalf: 0.09 }));
    expect(ids(side)).toEqual([[]]);
  });
  it('does not judge the chest from the front, and says so', () => {
    const s = new Session(ex('squat'));
    play(s, squatAt(95, 70, { view: 'front' }));
    expect(ids(s)).toEqual([[]]);
    expect(activeChecks(ex('squat'), 'front', false).map((c) => c.id)).toEqual(['depth', 'knees', 'tempo']);
  });
  it('refuses to judge when the feet are out of frame', () => {
    const s = new Session(ex('squat'));
    const events = play(s, squatAt(95, 40, { hide: ['ankle'] }), { reps: 2 });
    expect(s.reps).toHaveLength(0);
    expect(s.blocked).toMatch(/feet/);
    expect(events.filter((e) => e.type === 'blocked')).toHaveLength(1);
  });
  it('ignores wobble and small dips at the top', () => {
    const s = new Session(ex('squat'));
    play(s, (d) => build(standing({ shin: 10 * d, thigh: 12 * d })), { reps: 5, outMs: 200, backMs: 200 });
    play(s, (d) => build(standing({ shin: 20 * d, thigh: 25 * d })), { reps: 2 });
    expect(s.reps).toHaveLength(0);
  });
});

describe('push-up', () => {
  const at = (bottom = 80, sag = 0) => (d: number) => build(prone(lerp(170, bottom, d), sag * d));
  it('counts a clean rep', () => {
    const s = new Session(ex('push-up'));
    play(s, at(), { reps: 2 });
    expect(ids(s)).toEqual([[], []]);
  });
  it('flags sagging hips, hips too high and a shallow rep', () => {
    for (const [pose, want] of [[at(80, 0.1), 'sag'], [at(80, -0.13), 'pike'], [at(115), 'depth']] as const) {
      const s = new Session(ex('push-up'));
      play(s, pose);
      expect(ids(s)).toEqual([[want]]);
    }
  });
  it('flags arms left bent at the top', () => {
    const s = new Session(ex('push-up'));
    play(s, (d) => build(prone(lerp(153, 80, d))));
    expect(ids(s)).toEqual([['lockout']]);
  });
  it('does not count arm bends done standing', () => {
    const s = new Session(ex('push-up'));
    play(s, (d) => build(standing({ arm: 40, elbow: lerp(170, 60, d) })));
    expect(s.reps).toHaveLength(0);
    expect(s.blocked).toMatch(/push-up position/);
  });
});

describe('overhead press', () => {
  const at = (top = 175) => (d: number) => build(standing({ arm: lerp(60, 175, d), elbow: lerp(60, top, d) }));
  it('counts a clean rep and cues exhale on the way up', () => {
    const s = new Session(ex('overhead-press'));
    const events = play(s, at());
    expect(ids(s)).toEqual([[]]);
    expect(events.find((e) => e.type === 'phase')).toMatchObject({ phase: 'out', breath: 'exhale' });
  });
  it('flags a missing lockout', () => {
    const s = new Session(ex('overhead-press'));
    play(s, at(140));
    expect(ids(s)).toEqual([['lockout']]);
  });
  it('flags leaning back', () => {
    const s = new Session(ex('overhead-press'));
    play(s, (d) => build(standing({ arm: lerp(60, 175, d), elbow: lerp(60, 175, d), torso: -20 * d })));
    expect(ids(s)).toEqual([['lean']]);
  });
  it('flags one arm pressing lower than the other, seen from the front', () => {
    const uneven = (d: number) => {
      const far = standing({ arm: lerp(60, 140, d), elbow: lerp(60, 175, d) });
      return build(standing({ arm: lerp(60, 175, d), elbow: lerp(60, 175, d) }), { view: 'front', right: { elbow: far.elbow, wrist: far.wrist } });
    };
    const s = new Session(ex('overhead-press'));
    play(s, uneven);
    expect(ids(s)).toEqual([['uneven']]);
  });
  it('does not count straight arms hanging by the sides', () => {
    const s = new Session(ex('overhead-press'));
    play(s, () => build(standing({ arm: 5, elbow: 178 })), { reps: 2 });
    expect(s.reps).toHaveLength(0);
  });
});

describe('biceps curl', () => {
  const at = (top = 40, arm = 8, swing = 0) => (d: number) =>
    build(standing({ arm: lerp(5, arm, d), elbow: lerp(170, top, d), torso: -swing * d }));
  it('counts a clean rep', () => {
    const s = new Session(ex('biceps-curl'));
    play(s, at());
    expect(ids(s)).toEqual([[]]);
  });
  it('flags a short range, drifting elbows and swinging', () => {
    for (const [pose, want] of [[at(80), 'range'], [at(40, 50), 'elbows'], [at(40, 8, 16), 'swing']] as const) {
      const s = new Session(ex('biceps-curl'));
      play(s, pose);
      expect(ids(s)).toEqual([[want]]);
    }
  });
});

describe('lunge', () => {
  it('counts a clean rep and flags a shallow one', () => {
    const good = new Session(ex('lunge'));
    play(good, (d) => build(standing({ shin: 20 * d, thigh: 70 * d, torso: 5 })));
    expect(ids(good)).toEqual([[]]);
    const shallow = new Session(ex('lunge'));
    play(shallow, (d) => build(standing({ shin: 15 * d, thigh: 45 * d, torso: 5 })));
    expect(ids(shallow)).toEqual([['depth']]);
  });
});

describe('deadlift', () => {
  interface Lift { shin?: number; thigh?: number; torso?: number; topTorso?: number; topThigh?: number; swing?: number; legsFirst?: boolean }
  // d = 0 on the floor, d = 1 standing. The arms hang straight down throughout unless `swing` pushes the bar forward.
  const lift = (o: Lift = {}) => (d: number) => {
    const legs = o.legsFirst ? Math.min(1, d * 2) : d;
    const back = o.legsFirst ? Math.max(0, d * 2 - 1) : d;
    const torso = lerp(o.torso ?? 55, o.topTorso ?? 0, back);
    return build(standing({
      shin: lerp(o.shin ?? 15, 0, legs),
      thigh: lerp(o.thigh ?? 60, o.topThigh ?? 0, legs),
      torso,
      arm: torso + (o.swing ?? 0) * Math.sin(Math.PI * d),
      elbow: 180,
    }));
  };
  const run = (o: Lift = {}): string[][] => {
    const s = new Session(ex('deadlift'));
    play(s, lift(o), { reps: 2 });
    return ids(s);
  };
  it('counts clean lifts from the floor', () => {
    expect(run()).toEqual([[], []]);
  });
  it('flags a set-up with the hips below the knees', () => {
    expect(run({ shin: 30, thigh: 95, torso: 30 })).toEqual([['hips-low'], ['hips-low']]);
  });
  it('flags the legs straightening before the back comes up', () => {
    // The stick figure keeps its hips over its feet, so a bent-over torso on straight legs also carries
    // the bar forward. The spoken cue is the first fault, and that must be the hips.
    const faults = run({ legsFirst: true });
    expect(faults.map((f) => f[0])).toEqual(['hips-shoot', 'hips-shoot']);
    expect(run().flat()).not.toContain('hips-shoot');
  });
  it('flags the bar drifting away from the legs', () => {
    expect(run({ swing: 25 })).toEqual([['bar-away'], ['bar-away']]);
  });
  it('flags stopping short of lockout', () => {
    expect(run({ topTorso: 20, topThigh: 15 })).toEqual([['lockout'], ['lockout']]);
  });
  it('flags leaning back at the top', () => {
    expect(run({ topTorso: -14 })).toEqual([['lean-back'], ['lean-back']]);
  });
  it('counts nothing when the lifter only stands with the bar', () => {
    const s = new Session(ex('deadlift'));
    play(s, () => lift()(1), { reps: 2 });
    expect(s.reps).toHaveLength(0);
  });
  it('judges the set-up from a picture of the start position', () => {
    expect(evaluateStill(ex('deadlift'), lift()(0)).faults).toEqual([]);
    expect(evaluateStill(ex('deadlift'), lift({ shin: 30, thigh: 95, torso: 30 })(0)).faults.map((c) => c.id)).toEqual(['hips-low']);
  });
});

describe('bench press', () => {
  const press = (bottom = 85, gripHalf = 0.26, lag = 0, top = 175) => (d: number) => supine(lerp(top, bottom, d), gripHalf, lag * d);
  const run = (pose: (d: number) => ReturnType<typeof supine>): string[][] => {
    const s = new Session(ex('bench-press'));
    play(s, pose, { reps: 2 });
    return ids(s);
  };
  it('reads elbow angle and grip width from a lifter lying down', () => {
    const f = computeFeatures(supine(90));
    expect(f.elbow.left).toBeCloseTo(90, 5);
    expect(f.elbow.right).toBeCloseTo(90, 5);
    expect(f.gripWidth).toBeCloseTo(1.3, 5);
    expect(f.torsoLean).toBeCloseTo(90, 5);
  });
  it('counts clean reps at a 1.3 shoulder-width grip', () => {
    expect(run(press())).toEqual([[], []]);
  });
  it('flags a grip of two shoulder widths, and not one of one and a half', () => {
    // At two shoulder widths the forearms also slant inwards near lockout; the grip is the first fault named.
    expect(run(press(85, 0.4)).map((f) => f[0])).toEqual(['grip-wide', 'grip-wide']);
    expect(run(press(85, 0.3))).toEqual([[], []]);
  });
  it('flags one arm lagging, a short range and a missing lockout', () => {
    expect(run(press(85, 0.26, 35)).map((f) => f[0])).toEqual(['uneven', 'uneven']);
    expect(run(press(115))).toEqual([['depth'], ['depth']]);
    expect(run(press(85, 0.26, 0, 152))).toEqual([['lockout'], ['lockout']]);
  });
  it('flags wrists that are not over the elbows', () => {
    const s = new Session(ex('bench-press'));
    play(s, (d) => supine(lerp(175, 85, d), 0.26, 0, false));
    expect(ids(s)).toEqual([['wrists']]);
    expect(computeFeatures(supine(90)).forearmLean.left).toBeCloseTo(0, 5);
  });
  it('does not judge a lifter who is standing', () => {
    const s = new Session(ex('bench-press'));
    play(s, (d) => build(standing({ arm: 90, elbow: lerp(170, 80, d) })));
    expect(s.reps).toHaveLength(0);
    expect(s.blocked).toMatch(/Lie back/);
  });
});

/** Plays two reps of `pose` through a fresh session of exercise `id` and returns the fault ids of each rep. */
const faultsOf = (id: string, pose: (d: number) => ReturnType<typeof build>): string[][] => {
  const s = new Session(ex(id));
  play(s, pose, { reps: 2 });
  return ids(s);
};
const twice = (...faults: string[]): string[][] => [faults, faults];

describe('trap bar deadlift', () => {
  const lift = (o: { thigh?: number; shin?: number; torso?: number; legsFirst?: boolean } = {}) => (d: number) => {
    const legs = o.legsFirst ? Math.min(1, d * 2) : d;
    const torso = lerp(o.torso ?? 45, 0, o.legsFirst ? Math.max(0, d * 2 - 1) : d);
    return build(standing({ shin: lerp(o.shin ?? 20, 0, legs), thigh: lerp(o.thigh ?? 65, 0, legs), torso, arm: torso, elbow: 180 }));
  };
  it('counts clean lifts and flags a low set-up and legs straightening first', () => {
    expect(faultsOf('trap-bar-deadlift', lift())).toEqual(twice());
    expect(faultsOf('trap-bar-deadlift', lift({ shin: 30, thigh: 95, torso: 30 }))).toEqual(twice('hips-low'));
    expect(faultsOf('trap-bar-deadlift', lift({ torso: 60, legsFirst: true })).map((f) => f[0])).toEqual(['hips-shoot', 'hips-shoot']);
  });
});

describe('romanian deadlift', () => {
  // d = 0 standing, d = 1 at the bottom of the hinge. `tuck` is how far the arms angle back towards the legs.
  const hinge = (o: { shin?: number; thigh?: number; torso?: number; tuck?: number } = {}) => (d: number) => {
    const torso = (o.torso ?? 70) * d;
    return build(standing({ shin: (o.shin ?? -8) * d, thigh: (o.thigh ?? 20) * d, torso, arm: torso - (o.tuck ?? 30) * d, elbow: 180 }));
  };
  it('counts a clean hinge', () => {
    expect(faultsOf('romanian-deadlift', hinge())).toEqual(twice());
  });
  it('flags locked knees, squatting it, the weight drifting away and a short hinge', () => {
    expect(faultsOf('romanian-deadlift', hinge({ shin: 0, thigh: 5, tuck: 45 }))).toEqual(twice('knees-locked'));
    expect(faultsOf('romanian-deadlift', hinge({ shin: 20, thigh: 40, torso: 50 })).map((f) => f[0])).toEqual(['knees-bend', 'knees-bend']);
    expect(faultsOf('romanian-deadlift', hinge({ tuck: 0 }))).toEqual(twice('bar-away'));
    expect(faultsOf('romanian-deadlift', hinge({ shin: -4, thigh: 14, torso: 40, tuck: 15 }))).toEqual(twice('range'));
  });
});

describe('bent-over row', () => {
  const row = (o: { lean?: number; topLean?: number; top?: number } = {}) => (d: number) => {
    const lean = lerp(o.lean ?? 45, o.topLean ?? o.lean ?? 45, d);
    return build(standing({ shin: 10, thigh: 15, torso: lean, arm: lean - 60 * d, elbow: lerp(175, o.top ?? 80, d) }));
  };
  it('counts a clean row', () => {
    expect(faultsOf('bent-over-row', row())).toEqual(twice());
  });
  it('flags standing too upright, heaving with the back and a short pull', () => {
    expect(faultsOf('bent-over-row', row({ lean: 20 }))).toEqual(twice('too-upright'));
    expect(faultsOf('bent-over-row', row({ topLean: 25 }))).toEqual(twice('heaving'));
    expect(faultsOf('bent-over-row', row({ top: 115 }))).toEqual(twice('range'));
  });
  it('does not judge someone standing straight', () => {
    const s = new Session(ex('bent-over-row'));
    play(s, row({ lean: 5 }));
    expect(s.reps).toHaveLength(0);
    expect(s.blocked).toMatch(/Hinge forward/);
  });
});

describe('hip bridge', () => {
  const lift = (top = 1) => (d: number) => build(bridge(top * d));
  it('reads the hips against the shoulder-knee line', () => {
    expect(computeFeatures(build(bridge(1))).hip.left).toBeCloseTo(180, 0);
    expect(computeFeatures(build(bridge(1))).hipBelowShoulderKnee).toBeCloseTo(0, 2);
    expect(computeFeatures(build(bridge(0))).hip.left).toBeLessThan(145);
  });
  it('counts a clean bridge and flags stopping short and pushing too high', () => {
    expect(faultsOf('hip-bridge', lift())).toEqual(twice());
    expect(faultsOf('hip-bridge', lift(0.72))).toEqual(twice('not-through'));
    expect(faultsOf('hip-bridge', lift(1.3))).toEqual(twice('too-high'));
  });
});

describe('bulgarian split squat', () => {
  // The near leg is the front one; the far leg trails behind with its foot up on the bench.
  const squat = (o: { shin?: number; thigh?: number; torso?: number } = {}) => (d: number) => {
    const front = standing({ shin: (o.shin ?? 10) * d, thigh: (o.thigh ?? 85) * d, torso: (o.torso ?? 10) * d });
    const knee = { x: front.hip.x - 0.15, y: front.hip.y + 0.42 };
    return build(front, { right: { knee, ankle: { x: knee.x - 0.42, y: knee.y - 0.1 } } });
  };
  it('counts a clean rep', () => {
    expect(faultsOf('bulgarian-split-squat', squat())).toEqual(twice());
  });
  it('flags the knee past the toes, leaning forward and a shallow rep', () => {
    expect(faultsOf('bulgarian-split-squat', squat({ shin: 40, thigh: 80 }))).toEqual(twice('knee-forward'));
    expect(faultsOf('bulgarian-split-squat', squat({ torso: 40 }))).toEqual(twice('lean'));
    expect(faultsOf('bulgarian-split-squat', squat({ thigh: 60 }))).toEqual(twice('depth'));
  });
});

describe('dips', () => {
  const dip = (o: { arm?: number; bottom?: number; top?: number; tuck?: number } = {}) => (d: number) =>
    build(standing({ arm: -(o.arm ?? 85) * d, elbow: lerp(o.top ?? 175, o.bottom ?? 85, d), thigh: (o.tuck ?? 0) * d }));
  it('reads the upper arm against horizontal', () => {
    // The figure's elbows sit 2 cm wider than its shoulders, so a hanging arm reads a little under 90.
    expect(computeFeatures(build(standing({ arm: 0 }))).upperArm.left).toBeGreaterThan(85);
    expect(computeFeatures(build(standing({ arm: -90 }))).upperArm.left).toBeCloseTo(0, 3);
  });
  it('counts a clean dip', () => {
    expect(faultsOf('dips', dip())).toEqual(twice());
  });
  it('flags a shallow dip, bent arms at the top and tucking the knees', () => {
    expect(faultsOf('dips', dip({ arm: 55, bottom: 110 }))).toEqual(twice('depth'));
    expect(faultsOf('dips', dip({ top: 152 }))).toEqual(twice('lockout'));
    expect(faultsOf('dips', dip({ tuck: 70 }))).toEqual(twice('knees-up'));
  });
});

describe('dumbbell bench press', () => {
  const press = (bottom = 85, lag = 0, tucked = true) => (d: number) => supine(lerp(175, bottom, d), 0.26, lag * d, tucked);
  it('counts clean reps', () => {
    expect(faultsOf('dumbbell-bench-press', press())).toEqual(twice());
  });
  it('flags one arm lagging, wrists off the elbows and a short range', () => {
    expect(faultsOf('dumbbell-bench-press', press(85, 35)).map((f) => f[0])).toEqual(['uneven', 'uneven']);
    expect(faultsOf('dumbbell-bench-press', press(85, 0, false))).toEqual(twice('wrists'));
    expect(faultsOf('dumbbell-bench-press', press(115))).toEqual(twice('depth'));
  });
});

describe('plank', () => {
  it('times the hold and reports a sag once, after it persists', () => {
    const s = new Session(ex('plank'));
    const events = [];
    for (let t = 0; t <= 5000; t += 100) events.push(...s.update(build(prone(90, 0)), t));
    expect(s.holdMs).toBe(5000);
    for (let t = 5100; t <= 8000; t += 100) events.push(...s.update(build(prone(90, 0.1)), t));
    expect(events.filter((e) => e.type === 'fault').map((e) => (e.type === 'fault' ? e.check.id : ''))).toEqual(['sag']);
    // The hold clock runs through the 700 ms it takes to confirm the fault, then stops.
    expect(s.holdMs).toBe(5700);
    expect(s.current.map((c) => c.id)).toEqual(['sag']);
  });
});

describe('picture', () => {
  it('judges the bottom of a squat without motion checks', () => {
    const good = evaluateStill(ex('squat'), squatAt()(1));
    expect(good.ok).toBe(true);
    expect(good.faults).toEqual([]);
    expect(good.passed.map((c) => c.id)).toEqual(['depth', 'chest']);
    expect(evaluateStill(ex('squat'), squatAt(60)(1)).faults.map((c) => c.id)).toEqual(['depth']);
  });
  it('says why it cannot judge', () => {
    const r = evaluateStill(ex('squat'), squatAt(95, 40, { hide: ['knee', 'ankle'] })(1));
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/knees and feet/);
  });
});

describe('finding an exercise by name', () => {
  it('matches names and aliases loosely', () => {
    expect(findExercises('pushup').map((e) => e.id)).toEqual(['push-up']);
    expect(findExercises('OHP').map((e) => e.id)).toEqual(['overhead-press']);
    expect(findExercises('Air Squat').map((e) => e.id)).toContain('squat');
    expect(findExercises('')).toHaveLength(EXERCISES.length);
    expect(findExercises('zzz')).toEqual([]);
  });
});
