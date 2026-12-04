import { makeAlgorithm } from './core.js';
import { weighted } from './weighted.js';

// Eleven product digits use the same right-aligned weights as EAN-13.
export const upca = makeAlgorithm('UPC-A', (payload, steps) => weighted(payload, steps, false), 12);
