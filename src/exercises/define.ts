import type { Exercise } from '../engine/types';
import type { Features } from '../pose/features';

/**
 * Everything an exercise file needs. An exercise is one file in `library/`
 * whose default export is `defineExercise({...})`; the registry finds it by
 * itself. See docs/adding-an-exercise.md.
 */
export const defineExercise = (e: Exercise): Exercise => e;

/** Side view reads the side the camera sees; any other view averages both sides. */
export const pick = (f: Features, r: Record<'left' | 'right', number>): number =>
  f.view === 'side' ? r[f.near] : (r.left + r.right) / 2;

export type { Exercise, Check, RepStats } from '../engine/types';
export type { Features } from '../pose/features';
