// A string keeps every leading zero and avoids integer rounding.
export function digitString(value) {
  return typeof value === 'string' && value.length > 0 && !/[^0-9]/.test(value);
}

// All algorithms share input rules, the public API and the validation report.
// Their only mathematical job is to find the expected digit from a payload.
export function makeAlgorithm(name, compute, length) {
  if (length !== undefined && (!Number.isSafeInteger(length) || length < 2)) {
    throw new RangeError('Complete length must be a safe integer of at least two.');
  }

  function validateFormat(value, part = 'complete') {
    if (!['payload', 'complete'].includes(part)) throw new Error('Choose payload or complete.');
    const payload = part === 'payload';
    const size = length === undefined ? undefined : length - Number(payload);
    let message = null;
    if (!digitString(value)) message = name + ' requires a nonempty string of ASCII digits (0–9).';
    else if (size !== undefined && value.length !== size) {
      message = name + ' ' + part + ' requires exactly ' + size + ' digits.';
    } else if (!payload && value.length < 2) message = 'Include a payload and a check digit.';
    return { valid: message === null, message };
  }

  function calculateCheckDigit(payload) {
    const format = validateFormat(payload, 'payload');
    if (!format.valid) throw new Error(format.message);
    return compute(payload, null);
  }

  function generate(payload) {
    return payload + calculateCheckDigit(payload);
  }

  function explain(payload) {
    const format = validateFormat(payload, 'payload');
    if (!format.valid) throw new Error(format.message);
    const steps = [];
    const checkDigit = compute(payload, steps);
    return { payload, steps, checkDigit, complete: payload + checkDigit };
  }

  function validate(number) {
    const format = validateFormat(number);
    if (!format.valid) return { valid: false, reason: 'format', message: format.message };
    const expected = compute(number.slice(0, -1), null);
    const actual = number.at(-1);
    const valid = expected === actual;
    return { valid, reason: valid ? null : 'checksum', expected, actual,
      message: valid ? 'Check digit matches.' : 'Expected check digit ' + expected + ', received ' + actual + '.' };
  }

  return Object.freeze({ name, length, validateFormat, calculateCheckDigit, generate, explain, validate });
}
