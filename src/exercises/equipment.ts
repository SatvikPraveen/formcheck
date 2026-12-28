/** Pieces of gym equipment an exercise can need. "No equipment" is an empty list, not an entry here. */
export const EQUIPMENT = {
  dumbbells: 'Dumbbells',
  bench: 'Bench',
  cable: 'Cable machine',
  'pull-up-bar': 'Pull-up bar',
  'dip-station': 'Dip and knee-raise station',
  smith: 'Smith machine',
  'ab-bench': 'Sit-up bench',
  barbell: 'Free barbell',
  'trap-bar': 'Trap bar',
} as const;

export type Equipment = keyof typeof EQUIPMENT;
export const EQUIPMENT_IDS = Object.keys(EQUIPMENT) as Equipment[];

/** One way of doing an exercise: every piece listed is needed. An empty list means no equipment at all. */
export type Kit = readonly Equipment[];

/** The first way of doing the exercise that the gym allows, or null when it allows none. `gym` null = any gym. */
export function usableKit(options: readonly Kit[], gym: ReadonlySet<Equipment> | null): Kit | null {
  return options.find((kit) => gym === null || kit.every((e) => gym.has(e))) ?? null;
}

export const kitLabel = (kit: Kit): string => (kit.length ? kit.map((e) => EQUIPMENT[e]).join(' + ') : 'No equipment');

/** Reads a gym from text such as "dumbbells,bench,cable"; unknown names are dropped. */
export function parseGym(text: string): Set<Equipment> {
  return new Set(text.split(',').map((s) => s.trim()).filter((s): s is Equipment => s in EQUIPMENT));
}
