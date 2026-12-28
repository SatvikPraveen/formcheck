import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../../src/exercises';
import { EQUIPMENT } from '../../src/exercises/equipment';

/**
 * Every file in src/exercises/library is held to this contract, including
 * ones added later: a new exercise file is tested the moment it exists.
 */
const files = import.meta.glob('../../src/exercises/library/*.ts');

describe('exercise library', () => {
  it('registers every file in the library folder', () => {
    expect(EXERCISES).toHaveLength(Object.keys(files).length);
  });
  it('has unique ids, names and positions', () => {
    for (const key of ['id', 'name', 'order'] as const) {
      const values = EXERCISES.map((e) => e[key]);
      expect(new Set(values).size, key).toBe(values.length);
    }
  });
  it('names each file after its exercise id', () => {
    const names = Object.keys(files).map((p) => p.split('/').pop()?.replace('.ts', '')).sort();
    expect(names).toEqual(EXERCISES.map((e) => e.id).sort());
  });
});

describe.each(EXERCISES.map((e) => [e.id, e] as const))('%s', (_id, e) => {
  it('explains itself to the user', () => {
    expect(e.name.trim().length).toBeGreaterThanOrEqual(3);
    for (const text of [e.camera, e.picture, e.breathing]) expect(text.trim().length).toBeGreaterThan(10);
    expect(e.howTo.length).toBeGreaterThanOrEqual(3);
    expect(e.cannotSee.length, 'every exercise has blind spots; list them').toBeGreaterThanOrEqual(1);
    expect(e.views.length).toBeGreaterThanOrEqual(1);
    expect(e.required.length).toBeGreaterThanOrEqual(2);
  });
  it('says what equipment it needs and names both halves of the rep', () => {
    expect(e.equipment.length).toBeGreaterThanOrEqual(1);
    for (const kit of e.equipment) for (const piece of kit) expect(Object.keys(EQUIPMENT), `unknown equipment ${piece}`).toContain(piece);
    if (e.kind !== 'reps') return;
    for (const half of ['out', 'back'] as const) expect(e.phases[half].trim().length, half).toBeGreaterThanOrEqual(5);
    expect(e.phases.out).not.toBe(e.phases.back);
  });
  it('has at least two checks with unique ids, a cue and a reason', () => {
    expect(e.checks.length).toBeGreaterThanOrEqual(2);
    expect(new Set(e.checks.map((c) => c.id)).size).toBe(e.checks.length);
    for (const c of e.checks) {
      expect(c.cue.length, c.id).toBeGreaterThan(8);
      expect(c.cue.length, `${c.id}: a cue is spoken mid-set, keep it short`).toBeLessThan(90);
      expect(c.why.length, c.id).toBeGreaterThan(20);
    }
  });
  it('cites only sources it lists, and lists only sources it cites', () => {
    const listed = e.sources.map((s) => s.id);
    expect(new Set(listed).size).toBe(listed.length);
    const cited = new Set(e.checks.flatMap((c) => (c.source ? [c.source] : [])));
    for (const id of cited) expect(listed, `check cites unknown source ${id}`).toContain(id);
    for (const s of e.sources) {
      expect(cited.has(s.id) || e.sourceNotes?.[s.id] !== undefined, `source ${s.id} is listed but nothing uses it`).toBe(true);
      expect(s.citation.length).toBeGreaterThan(20);
      expect(s.url).toMatch(/^https:\/\//);
    }
  });
  it('restricts checks only to views the exercise accepts', () => {
    for (const c of e.checks) for (const v of c.views ?? []) expect(e.views, c.id).toContain(v);
  });
  it('has rep thresholds on the right side of each other', () => {
    if (e.kind !== 'reps') return;
    if (e.rest === 'high') expect(e.exit).toBeGreaterThan(e.enter);
    else expect(e.exit).toBeLessThan(e.enter);
    expect(Math.abs(e.exit - e.enter)).toBeGreaterThanOrEqual(10);
    expect(e.minLoweringMs).toBeGreaterThanOrEqual(0);
  });
});
