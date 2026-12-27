import type { Exercise } from '../engine/types';

/**
 * The registry. Every file in `library/` is an exercise: dropping a new file
 * there is all it takes for it to appear in the app, in search, and in the
 * contract tests. Nothing here needs editing.
 */
const modules = import.meta.glob<{ default: Exercise }>('./library/*.ts', { eager: true });

export const EXERCISES: readonly Exercise[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));

const norm = (s: string): string => s.toLowerCase().replace(/[^a-z]/g, '');

/** Finds exercises by typed name: matches the name or any alias, ignoring case, spaces and hyphens. */
export function findExercises(query: string): Exercise[] {
  const q = norm(query);
  if (!q) return [...EXERCISES];
  return EXERCISES.filter((e) => [e.name, ...e.aliases].some((n) => norm(n).includes(q) || q.includes(norm(n))));
}
