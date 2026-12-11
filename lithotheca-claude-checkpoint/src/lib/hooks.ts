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
/** Rail layout: desktop, or tablet in landscape. */
export const RAIL_QUERY = '(min-width: 1024px), (min-width: 768px) and (orientation: landscape)';
export const useRail = () => useMediaQuery(RAIL_QUERY);
export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)');
export const useCanHover = () => useMediaQuery('(hover: hover) and (pointer: fine)');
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

/** Pointer-driven tilt & holo variables on an element. */
export function useTilt<T extends HTMLElement>(max = 10, enabled = true) {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let raf = 0;
    const set = (x: number, y: number, active: boolean) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--mx', `${x * 100}%`);
        el.style.setProperty('--my', `${y * 100}%`);
        el.style.setProperty('--rx', `${(0.5 - y) * max}deg`);
        el.style.setProperty('--ry', `${(x - 0.5) * max}deg`);
        el.style.setProperty('--holo', active ? '1' : '0');
        el.style.setProperty('--dist', `${Math.min(1, Math.hypot(x - 0.5, y - 0.5) * 1.6)}`);
      });
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      set((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, true);
    };
    const leave = () => set(0.5, 0.5, false);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    leave();
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(raf);
    };
  }, [max, enabled]);
  return ref;
}
