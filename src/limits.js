// Bounds apply to experimental work. Basic generation and validation retain their profiles.
export function boundedInt(value, min, max, label) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(label + ' must be an integer from ' + min + ' through ' + max + '.');
  }
  return value;
}

export function labSize(value) {
  if (typeof value === 'string' && value.length > 64) throw new RangeError('Experiments allow at most 64 characters.');
}
export function validStart(algorithm, original) {
  labSize(original);
  const result = algorithm.validate(original);
  if (!result.valid) throw new Error('Experiment needs a valid original. ' + result.message);
}
