/* Device capabilities & responsive breakpoints */

export function detectBreakpoint(width) {
  const w = typeof width === 'number' ? width : (typeof window !== 'undefined' ? window.innerWidth : 1280);
  if (w < 480) return 'xs';
  if (w < 768) return 'sm';
  if (w < 1024) return 'md';
  if (w < 1440) return 'lg';
  if (w < 1920) return 'xl';
  return '2xl';
}

export function getDeviceProfile() {
  if (typeof window === 'undefined') {
    return {
      reducedMotion: false,
      coarse: false,
      highContrast: false,
      saveData: false,
      memory: 4,
      isLowEndDevice: false,
      breakpoint: 'lg',
    };
  }

  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const highContrast =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-contrast: more)').matches;

  const conn = typeof navigator !== 'undefined' ? navigator.connection || navigator.mozConnection || navigator.webkitConnection : null;
  const saveData = Boolean(conn && conn.saveData);
  const memory =
    typeof navigator !== 'undefined' && typeof navigator.deviceMemory === 'number'
      ? navigator.deviceMemory
      : 4;
  const isLowEndDevice = memory < 4 || saveData;

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
  const isAndroid = /Android/i.test(ua);

  return {
    reducedMotion,
    coarse,
    highContrast,
    saveData,
    memory,
    isLowEndDevice,
    isIOS,
    isAndroid,
    breakpoint: detectBreakpoint(window.innerWidth),
  };
}

export function syncResponsiveProfileClasses() {
  if (typeof document === 'undefined' || !document.documentElement) return getDeviceProfile();
  const profile = getDeviceProfile();
  const root = document.documentElement;
  root.classList.toggle('no-motion', profile.reducedMotion);
  root.classList.toggle('is-coarse-pointer', profile.coarse);
  root.classList.toggle('has-low-memory', profile.memory < 4);
  root.classList.toggle('is-save-data', profile.saveData);
  root.classList.toggle('high-contrast', profile.highContrast);
  root.dataset.bp = profile.breakpoint;
  return profile;
}

export function initResponsiveCapabilities(onChange) {
  const apply = () => {
    const p = syncResponsiveProfileClasses();
    if (typeof onChange === 'function') onChange(p);
  };

  apply();

  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  const queries = [
    '(prefers-reduced-motion: reduce)',
    '(pointer: coarse)',
    '(prefers-contrast: more)',
  ];
  queries.forEach((q) => {
    const mq = window.matchMedia(q);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', apply);
    }
  });
  window.addEventListener('resize', apply, { passive: true });
}
