// Device accessibility preference only. Quality and individual animation switches are separate.
export const DEVICE_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
export function deviceMotionQuery() {
  return globalThis.matchMedia?.(DEVICE_MOTION_QUERY) ?? globalThis.window?.matchMedia?.(DEVICE_MOTION_QUERY);
}
export function deviceMotionReduced(ignore = false, matches = !!deviceMotionQuery()?.matches) {
  return !!matches && ignore !== true;
}
export function syncDeviceMotionClass(ignore, root = globalThis.document?.documentElement) {
  root?.classList.toggle('ignore-system-reduced-motion', ignore === true);
}
