import { makeAlgorithm } from './core.js';
import { weighted } from './weighted.js';

// Twelve product digits followed by one check digit.
export const ean13 = makeAlgorithm('EAN-13', (payload, steps) => weighted(payload, steps, false), 13);
