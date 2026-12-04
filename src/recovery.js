import { labSize } from './limits.js';

// Fill each question mark with each possible digit, including zero. Return every match.
export function recoverDigits(algorithm, pattern) {
  labSize(pattern);
  if (typeof pattern !== 'string' || !pattern.includes('?') || /[^0-9?]/.test(pattern)) {
    throw new Error('Use digits and at least one question mark.');
  }
  const format = algorithm.validateFormat(pattern.replaceAll('?', '0'));
  if (!format.valid) throw new Error(format.message);
  const missing = [...pattern].filter(c => c === '?').length;
  if (missing > 4) throw new RangeError('Recovery supports at most four missing digits.');
  const tested = 10 ** missing;
  const completions = [];
  for (let i = 0; i < tested; i++) {
    const digits = String(i).padStart(missing, '0');
    let position = 0;
    const candidate = pattern.replace(/\?/g, () => digits[position++]);
    if (algorithm.validate(candidate).valid) completions.push(candidate);
  }
  return { pattern, tested, completions };
}
