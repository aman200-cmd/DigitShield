import { validStart } from './limits.js';

function calculation(algorithm, number) {
  const validation = algorithm.validate(number);
  if (validation.reason === 'format') return { number, validation, steps: [] };
  const { steps } = algorithm.explain(number.slice(0, -1));
  const finish = steps.at(-1);
  const result = { number, validation, steps, expected: validation.expected, actual: validation.actual };
  if (finish.operation === 'complement') {
    result.total = finish.sum + Number(result.actual);
    result.residue = result.total % 10;
  } else result.state = finish.state;
  return result;
}

// Compare the supplied check digits as well as the two payload calculations.
export function analyzeError(algorithm, original, modified) {
  validStart(algorithm, original);
  // An insertion into a maximum-length original can produce 65 characters.
  if (typeof modified === 'string' && modified.length > 65) throw new RangeError('Edited numbers allow at most 65 characters.');
  if (modified === original) throw new Error('Analysis needs a changed number.');
  const before = calculation(algorithm, original);
  const after = calculation(algorithm, modified);
  const detected = !after.validation.valid;
  const result = { before, after, detected, reason: after.validation.reason };
  if (result.reason === 'format') result.explanation = 'Format rejection. ' + after.validation.message;
  else if ('total' in before) {
    result.delta = after.total - before.total;
    result.moduloDelta = ((result.delta % 10) + 10) % 10;
    result.explanation = 'Including the supplied check digit, the transformed sums are ' + before.total
      + ' and ' + after.total + '. The change is ' + result.delta + ', or ' + result.moduloDelta
      + ' modulo 10. ' + (detected ? 'The nonzero remainder detects the edit.' : 'The remainder stays zero, so the edit passes.');
  } else {
    result.explanation = 'The final payload states are ' + before.state + ' and ' + after.state
      + '. They require check digits ' + before.expected + ' and ' + after.expected
      + '. The edited number supplies ' + after.actual + (detected ? ', so validation rejects it.' : ', so validation accepts it.');
  }
  if (result.reason !== 'format') {
    // Group by distance from the check digit for weighted/Verhoeff traces, from the left for Damm.
    const oldSteps = before.steps.slice(0, -1);
    const newSteps = after.steps.slice(0, -1);
    result.changes = [];
    for (let i = 0; i < Math.max(oldSteps.length, newSteps.length); i++) {
      const old = oldSteps[i], next = newSteps[i];
      if (!old || !next || old.digit !== next.digit || old.before !== next.before) {
        result.changes.push({ before: old ?? null, after: next ?? null });
      }
    }
    const first = result.changes.find(pair => pair.before && pair.after);
    if (first) {
      const step = first.after;
      if (step.operation === 'add') {
        result.explanation += ' At edited position ' + step.position + ', digit ' + step.digit
          + ' times weight ' + step.weight + ' gives ' + step.product + ' and contributes ' + step.contribution + '.';
      } else {
        result.explanation += ' At edited position ' + step.position + ', digit ' + step.digit
          + (step.mapped === undefined ? '' : ' maps to ' + step.mapped + ' and')
          + ' takes state ' + step.before + ' to ' + step.after + '.';
      }
    }
  }
  return result;
}
