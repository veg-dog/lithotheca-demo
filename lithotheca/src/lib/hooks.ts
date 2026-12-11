import { useCallback, useEffect, useRef, useState } from 'react';
import { useSettings, type Lang } from '@/store';

/** Inline bilingual text: tx('典藏', 'Catalogue'). */
export function useTx() {
  const lang = useSettings((s) => s.lang);
  return useCallback((zh: string, en: string) => (lang === 'zh' ? zh : en), [lang]);
}
export const useLang = (): Lang => useSettings((s) => s.lang);

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => (typeof window !== 'undefined' ? window.matchMedia(q).matches : false));
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}
/** Rail layout: desktop, or tablet/large phone in landscape. */
export const RAIL_QUERY = '(min-width: 1024px), (min-width: 768px) and (orientation: landscape)';
export const useRail = () => useMediaQuery(RAIL_QUERY);
export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)');
export const useIsLandscapeSplit = () => useMediaQuery('(min-width: 1024px), (min-width: 640px) and (orientation: landscape)');
export const useIsShortLandscape = () => useMediaQuery('(max-height: 540px) and (orientation: landscape)');
export const useIsCompactPhone = () => useMediaQuery('(max-width: 639px)');
export const useCanHover = () => useMediaQuery('(hover: hover) and (pointer: fine)');
export const useIsCoarse = () => useMediaQuery('(pointer: coarse)');
export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');

export function usePageVisible() {
  const [v, setV] = useState(() => (typeof document !== 'undefined' ? !document.hidden : true));
  useEffect(() => {
    const on = () => setV(!document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return v;
}

export function useInView<T extends Element>(opts: IntersectionObserverInit = { rootMargin: '200px' }) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), opts);
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [ref, inView] as const;
}

export function useKey(key: string | string[], fn: (e: KeyboardEvent) => void, enabled = true) {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => {
    if (!enabled) return;
    const keys = Array.isArray(key) ? key : [key];
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if (typing && e.key !== 'Escape') return;
      if (keys.includes(e.key)) fnRef.current(e);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [key, enabled]);
}

/** Lock body scroll while an overlay is open. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [active]);
}

/* ---------- Shared gyroscope feed (pokemon-cards-css pattern) ---------- */
type GyroListener = (nx: number, ny: number) => void;
const gyroListeners = new Set<GyroListener>();
let gyroAttached = false;

function handleOrientation(e: DeviceOrientationEvent) {
  if (e.gamma == null || e.beta == null) return;
  // Normalize comfortable handheld tilt: gamma [-28..28], beta [15..75] centered around 45deg
  const nx = Math.max(0, Math.min(1, 0.5 + e.gamma / 56));
  const ny = Math.max(0, Math.min(1, 0.5 + (e.beta - 45) / 60));
  gyroListeners.forEach((fn) => fn(nx, ny));
}

function subscribeGyro(fn: GyroListener) {
  gyroListeners.add(fn);
  if (!gyroAttached && typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
    window.addEventListener('deviceorientation', handleOrientation, true);
    gyroAttached = true;
  }
  return () => {
    gyroListeners.delete(fn);
    if (gyroListeners.size === 0 && gyroAttached && typeof window !== 'undefined') {
      window.removeEventListener('deviceorientation', handleOrientation, true);
      gyroAttached = false;
    }
  };
}

/** Optional iOS 13+ motion permission helper. */
export async function requestGyroPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return false;
  const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<'granted' | 'denied'> };
  if (typeof DOE.requestPermission === 'function') {
    try {
      return (await DOE.requestPermission()) === 'granted';
    } catch {
      return false;
    }
  }
  return true;
}

/** Pointer + touch + optional gyroscope-driven tilt & holo variables on an element. */
export function useTilt<T extends HTMLElement>(max = 10, enabled = true, opts?: { touch?: boolean; gyro?: boolean }) {
  const ref = useRef<T | null>(null);
  const allowTouch = opts?.touch ?? true;
  const allowGyro = opts?.gyro ?? false;
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let raf = 0;
    let touching = false;
    const set = (x: number, y: number, active: boolean, holoLevel?: number) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--mx', `${x * 100}%`);
        el.style.setProperty('--my', `${y * 100}%`);
        el.style.setProperty('--rx', `${(0.5 - y) * max}deg`);
        el.style.setProperty('--ry', `${(x - 0.5) * max}deg`);
        el.style.setProperty('--holo', active ? String(holoLevel ?? 1) : '0');
        el.style.setProperty('--dist', `${Math.min(1, Math.hypot(x - 0.5, y - 0.5) * 1.6)}`);
      });
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && (!allowTouch || !touching)) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      set(nx, ny, true);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || !allowTouch) return;
      touching = true;
      move(e);
    };
    const leave = () => {
      touching = false;
      set(0.5, 0.5, false);
    };
    el.addEventListener('pointerdown', down, { passive: true });
    el.addEventListener('pointermove', move, { passive: true });
    el.addEventListener('pointerup', leave, { passive: true });
    el.addEventListener('pointercancel', leave, { passive: true });
    el.addEventListener('pointerleave', leave, { passive: true });
    leave();

    let unsubGyro: (() => void) | undefined;
    if (allowGyro && typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
      unsubGyro = subscribeGyro((nx, ny) => {
        if (!touching) set(nx, ny, true, 0.85);
      });
    }

    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', leave);
      el.removeEventListener('pointercancel', leave);
      el.removeEventListener('pointerleave', leave);
      unsubGyro?.();
      cancelAnimationFrame(raf);
    };
  }, [max, enabled, allowTouch, allowGyro]);
  return ref;
}
