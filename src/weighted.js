// Walk from the check-digit end so the alternating pattern works at any length.
export function weighted(payload, steps, luhn) {
  let sum = 0;
  for (let position = payload.length - 1, offset = 0; position >= 0; position--, offset++) {
    const digit = Number(payload[position]);
    const weight = offset % 2 === 1 ? 1 : (luhn ? 2 : 3);
    const product = digit * weight;
    const contribution = luhn && product > 9 ? product - 9 : product;
    sum += contribution;
    steps?.push({ operation: 'add', position, digit, weight, product, contribution, sum });
  }
  const checkDigit = (10 - sum % 10) % 10;
  steps?.push({ operation: 'complement', sum, modulus: 10, checkDigit });
  return String(checkDigit);
}
