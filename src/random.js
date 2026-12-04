import { boundedInt } from './limits.js';

// A 32-bit linear congruential generator. The same seed reproduces the same experiment.
export function seededRandom(seed) {
  let state = boundedInt(seed, 0, 0xffffffff, 'Seed');
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
