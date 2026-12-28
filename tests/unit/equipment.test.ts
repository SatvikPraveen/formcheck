import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../../src/exercises';
import { kitLabel, parseGym, usableKit } from '../../src/exercises/equipment';
import { Session } from '../../src/engine/session';
import { BREATHING_SOURCES } from '../../src/exercises/shared/breathing';

describe('equipment', () => {
  it('picks the first way of doing an exercise that the gym allows', () => {
    const options = [['barbell', 'bench'], ['smith', 'bench']] as const;
    expect(usableKit(options, parseGym('smith,bench'))).toEqual(['smith', 'bench']);
    expect(usableKit(options, parseGym('smith'))).toBeNull();
    expect(usableKit(options, null)).toEqual(['barbell', 'bench']);
    expect(usableKit([[]], new Set())).toEqual([]);
  });
  it('reads a gym from text and drops unknown names', () => {
    expect([...parseGym('dumbbells, bench,rowing-boat')]).toEqual(['dumbbells', 'bench']);
    expect(kitLabel(['dumbbells', 'bench'])).toBe('Dumbbells + Bench');
    expect(kitLabel([])).toBe('No equipment');
  });
  it('never hides a no-equipment exercise, and shows everything when no gym is set', () => {
    const none = new Set<never>();
    expect(EXERCISES.filter((e) => usableKit(e.equipment, none)).map((e) => e.id)).toEqual(expect.arrayContaining(['squat', 'push-up', 'plank']));
    expect(EXERCISES.every((e) => usableKit(e.equipment, null))).toBe(true);
  });
});

describe('breathing direction', () => {
  it('is out on the effort half and in on the other, for every counted exercise', () => {
    for (const e of EXERCISES) {
      const s = new Session(e);
      if (e.kind !== 'reps') { expect(s.breathFor('out')).toBeNull(); continue; }
      const other = e.effort === 'out' ? 'back' : 'out';
      expect(s.breathFor(e.effort), e.id).toBe('exhale');
      expect(s.breathFor(other), e.id).toBe('inhale');
      expect(s.breathFor('rest'), e.id).toBeNull();
    }
  });
  it('rests on sources with a resolvable address', () => {
    for (const s of BREATHING_SOURCES) expect(s.url).toMatch(/^https:\/\/doi\.org\/10\./);
  });
});
