import { enumerateMutations, sampleMutations, applyMutation } from './mutations.js';
import { seededRandom } from './random.js';
import { analyzeError } from './analysis.js';
import { validStart, boundedInt } from './limits.js';

// Search edits of one valid number. Count every miss, retaining traces only for the first few.
export function findCounterexamples(algorithm, original, {
  types = ['adjacent'], mode = 'exhaustive', sampleSize = 100, seed = 1, exampleLimit = 3
} = {}) {
  validStart(algorithm, original);
  boundedInt(exampleLimit, 0, 50, 'Example limit');
  if (!['exhaustive', 'random'].includes(mode)) throw new Error('Choose exhaustive or random search.');
  const edits = mode === 'exhaustive' ? enumerateMutations(original, types)
    : sampleMutations(original, boundedInt(sampleSize, 0, 10000, 'Sample size'), types, seededRandom(seed));
  const result = { mode, tested: 0, undetected: 0, examples: [] };
  if (mode === 'random') Object.assign(result, { seed, sampleSize });
  for (const edit of edits) {
    const mutation = applyMutation(original, edit);
    result.tested++;
    if (algorithm.validate(mutation.modified).valid) {
      result.undetected++;
      if (result.examples.length < exampleLimit) {
        result.examples.push({ ...mutation, analysis: analyzeError(algorithm, original, mutation.modified) });
      }
    }
  }
  return result;
}
