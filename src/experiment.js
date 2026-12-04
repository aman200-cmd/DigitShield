import { applyMutation, enumerateMutations } from './mutations.js';
import { validStart, boundedInt } from './limits.js';

// Validate the starting number first. An edit is detected if either gate rejects its result.
export function runExperiment(algorithm, original, edits = enumerateMutations(original),
  { exampleLimit = 5, includeTrials = true, maxTrials = 200000, onTrial } = {}) {
  validStart(algorithm, original);
  boundedInt(maxTrials, 0, 200000, 'Trial limit');
  if (!Number.isSafeInteger(exampleLimit) || exampleLimit < 0) throw new RangeError('Example limit must be a nonnegative integer.');
  const report = { original, algorithm: algorithm.name, totalErrorsTested: 0, errorsDetected: 0,
    errorsUndetected: 0, formatRejections: 0, checksumRejections: 0, detectionPercentage: null,
    undetectedExamples: [] };
  if (includeTrials) report.trials = [];
  for (const edit of edits) {
    if (report.totalErrorsTested >= maxTrials) throw new RangeError('Experiment exceeds the trial limit.');
    const mutation = applyMutation(original, edit);
    const { valid, reason } = algorithm.validate(mutation.modified);
    const trial = { ...mutation, detected: !valid, reason };
    report.totalErrorsTested++;
    if (valid) {
      report.errorsUndetected++;
      if (report.undetectedExamples.length < exampleLimit) report.undetectedExamples.push(trial);
    } else {
      report.errorsDetected++;
      if (reason === 'format') report.formatRejections++;
      else report.checksumRejections++;
    }
    if (includeTrials) report.trials.push(trial);
    onTrial?.(trial);
  }
  if (report.totalErrorsTested) report.detectionPercentage = 100 * report.errorsDetected / report.totalErrorsTested;
  return report;
}
