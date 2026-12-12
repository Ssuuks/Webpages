// Semantic operation tags; serialized gate rows and historical fallback are unchanged.
export function applyGateOperation(n, operation, value, maximum) {
  let result;
  if (operation === 'add' || operation === 'unit') result = n + value;
  else if (operation === 'mul') result = n * value;
  else result = Math.ceil(n / value);
  return Math.min(maximum, result);
}
