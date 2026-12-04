import { enumerateMutations, applyMutation } from './mutations.js';
import { labSize } from './limits.js';

export function suggestCorrections(algorithm, original) {
  labSize(original);
  const status = algorithm.validate(original);
  if (status.valid) throw new Error('Correction requires an invalid identifier.');
  const candidates = [];
  let tested = 0;
  // Neither edit changes length or converts malformed text into a decimal identifier.
  if (status.reason !== 'format') {
    for (const edit of enumerateMutations(original, ['single', 'adjacent'])) {
      const mutation = applyMutation(original, edit);
      tested++;
      if (algorithm.validate(mutation.modified).valid) candidates.push(mutation);
    }
  }
  return { status, tested, candidates, message: 'Each candidate is a possible checksum-valid repair. Its original identity is unknown.' };
}
