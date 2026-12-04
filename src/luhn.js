import { makeAlgorithm } from './core.js';
import { weighted } from './weighted.js';

// The default models a synthetic 16-digit card. Supply another complete length for a lab ID.
export function createLuhn(length = 16) {
  return makeAlgorithm('Luhn', (payload, steps) => weighted(payload, steps, true), length);
}
export const luhn = createLuhn();
