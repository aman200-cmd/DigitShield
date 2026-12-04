import { validStart, boundedInt } from './limits.js';
import { enumerateMutations, applyMutation } from './mutations.js';

function cell() { return { tested: 0, missed: 0, vulnerabilityPercentage: null }; }
function record(bucket, missed) {
  bucket.tested++;
  if (missed) bucket.missed++;
  bucket.vulnerabilityPercentage = 100 * bucket.missed / bucket.tested;
}

// Rows and columns identify the two original digits in left-to-right order.
export function adjacentHeatmap(algorithm, originals) {
  if (!Array.isArray(originals)) throw new Error('Supply an array of valid original numbers.');
  boundedInt(originals.length, 0, 1000, 'Corpus size');
  const matrix = Array.from({ length: 10 }, () => Array.from({ length: 10 }, cell));
  const positions = [];
  const total = cell();
  for (const original of originals) {
    validStart(algorithm, original);
    for (let i = positions.length; i < original.length - 1; i++) positions.push({ left: i, ...cell() });
    for (const edit of enumerateMutations(original, ['adjacent'])) {
      const [i, j] = edit.positions;
      const missed = algorithm.validate(applyMutation(original, edit).modified).valid;
      record(matrix[Number(original[i])][Number(original[j])], missed);
      record(positions[i], missed);
      record(total, missed);
    }
  }
  return { matrix, positions, total };
}
