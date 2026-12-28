import type { Source } from '../../engine/types';

/**
 * The breathing direction the app prompts for every counted exercise: out on
 * the lifting half of the rep, in on the lowering half. Each exercise file
 * says which half is the lifting one (`effort`) and names both halves
 * (`phases`); this file holds the reason and the documents it rests on.
 */
export const BREATHING_RULE =
  'Breathe out on the lifting half of each rep, where the muscles work against the load, and breathe in on the lowering half.';

export const BREATHING_EVIDENCE =
  'This is the commonly recommended pattern. In a 2025 study of 12 trained men bench pressing at 90 percent of their maximum, ' +
  'breathing in while lifting cut the sets and total weight they completed, and the authors recommend breathing out while lifting. ' +
  'That is one small study of one exercise. On near-maximal lifts, above about 80 percent of the most you can lift once, ' +
  'some breath holding is unavoidable; forceful breath holding carries risk for people with high blood pressure.';

export const BREATHING_SOURCES: readonly Source[] = [
  {
    id: 'deniz2025',
    citation:
      'Deniz IE, Erdemir I. Influence of breathing strategies on maximal strength output and hemodynamic parameters during bench press exercise. BMC Sports Science, Medicine and Rehabilitation, 2025.',
    url: 'https://doi.org/10.1186/s13102-025-01460-4',
  },
  {
    id: 'blazek2019',
    citation:
      'Blazek D, Stastny P, Maszczyk A, Krawczyk M, Matykiewicz P, Petr M. Systematic review of intra-abdominal and intrathoracic pressures initiated by the Valsalva manoeuvre during high-intensity resistance exercises. Biology of Sport, 2019.',
    url: 'https://doi.org/10.5114/biolsport.2019.88759',
  },
];
