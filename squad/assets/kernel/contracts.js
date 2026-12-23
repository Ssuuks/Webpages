// Shared scalar contracts for new callers. Do not insert validation into legacy arithmetic paths.
/** Legacy simulation seconds per tick. Keep repeated t += DT; do not substitute tick * DT. */
export const DT = 1 / 60;
/** 어느 칸의 값이 잘못되었는지 담은 오류. */
export class ValidationError extends Error {
  constructor(field, message) {
    super(field + ': ' + message);
    this.name = 'ValidationError';
    this.field = field;
    this.code = 'INVALID_VALUE';
  }
}
/** 유한한 수가 아니면 오류를 낸다. */
export function requireFinite(value, field = 'value') {
  if (!Number.isFinite(value)) throw new ValidationError(field, 'finite number required');
  return value;
}
/** 0 이상의 정수가 아니면 오류를 낸다. */
export function requireCount(value, field = 'count') {
  if (!Number.isSafeInteger(value) || value < 0) throw new ValidationError(field, 'nonnegative safe integer required');
  return value;
}
/** 부호 없는 32비트 정수가 아니면 오류를 낸다. */
export function requireUint32(value, field = 'seed') {
  if (!Number.isInteger(value) || Object.is(value, -0) || value < 0 || value > 0xffffffff) throw new ValidationError(field, 'uint32 required');
  return value;
}
// Explicit namespace, opaque key; never normalize or hash identity.
export function stableId(namespace, key) {
  if (typeof namespace !== 'string' || !namespace.length || namespace.includes(':'))
    throw new ValidationError('namespace', 'nonempty namespace without colon required');
  if (typeof key !== 'string' || !key.length) throw new ValidationError('key', 'nonempty opaque string required');
  return namespace + ':' + key;
}
/** ClockPort: () => number, milliseconds. Only applications/domain owners call this, not simulation. */
export function readClockMs(clock) {
  if (typeof clock !== 'function') throw new ValidationError('clock', 'clock function required');
  return requireFinite(clock(), 'clockMs');
}
/** EntropyPort: () => number in [0,1). No default or hidden draw. */
export function readEntropy(entropy) {
  if (typeof entropy !== 'function') throw new ValidationError('entropy', 'entropy function required');
  const value = requireFinite(entropy(), 'entropy');
  if (value < 0 || value >= 1) throw new ValidationError('entropy', 'expected [0,1)');
  return value;
}
