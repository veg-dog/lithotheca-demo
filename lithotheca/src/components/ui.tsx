import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'framer-motion';
import type { Rarity } from '@/data/types';
import { Icon } from './Icon';
import { useIsDesktop, useKey, useScrollLock, useTx } from '@/lib/hooks';
import { useUI } from '@/store';

/* ---------- Progressive image: thumb → HD, skeleton, silhouette ---------- */
export function Img({ src, low, alt, className = '', silhouette = false, eager = false, fit = 'cover', style }: {
  src: string; low?: string; alt: string; className?: string; silhouette?: boolean; eager?: boolean; fit?: 'cover' | 'contain'; style?: React.CSSProperties;
}) {
  const [hd, setHd] = useState(false);
  const [lo, setLo] = useState(false);
  return (
    <div className={`relative overflow-hidden ${className}`} style={style}>
      {!lo && !hd && <div className="skeleton absolute inset-0" />}
      {low && !hd && (
        <img src={low} alt="" aria-hidden loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={() => setLo(true)}
          className={`absolute inset-0 h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain'} ${silhouette ? 'silhouette' : ''}`} style={{ filter: silhouette ? undefined : 'blur(6px)', transform: 'scale(1.04)' }} />
      )}
      <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={() => setHd(true)} draggable={false}
        className={`absolute inset-0 h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain'} transition-opacity duration-500 ${hd ? 'opacity-100' : 'opacity-0'} ${silhouette ? 'silhouette' : ''}`} />
    </div>
  );
}

export const Seal = ({ r, className = '' }: { r: Rarity; className?: string }) => <span className={`seal seal-${r} ${className}`}>{r}</span>;

export function SectionHead({ eyebrow, title, sub, action }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h2 className="h-display text-[26px] sm:text-[32px]">{title}</h2>
        {sub && <p className="prose-soft mt-1.5 max-w-[62ch] text-[14px]">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, unit }: { label: string; value: ReactNode; unit?: string }) {
  return (
    <div className="min-w-0">
      <div className="eyebrow mb-1">{label}</div>
      <div className="num text-[22px] leading-none text-ink">{value}{unit && <span className="ml-1 text-[12px] text-ink-3">{unit}</span>}</div>
    </div>
  );
}

/** Data row used in scientific dossiers. */
export function DataRow({ k, v, mono = false, hl = false }: { k: string; v: ReactNode; mono?: boolean; hl?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(84px,34%)_1fr] gap-4 border-b border-line py-2.5 text-[13.5px] last:border-0">
      <div className="text-ink-3">{k}</div>
      <div className={`${mono ? 'num' : ''} min-w-0 break-words text-ink`} style={hl ? { boxShadow: 'inset 0 -1px 0 var(--brass)' } : undefined}>{v || '—'}</div>
    </div>
  );
}

/* ---------- Responsive overlay: centered dialog on desktop, bottom sheet on touch ---------- */
export function Sheet({ open, onClose, children, label, wide = false, desktopSide = false }: {
  open: boolean; onClose: () => void; children: ReactNode; label: string; wide?: boolean; desktopSide?: boolean;
}) {
  const desktop = useIsDesktop();
  const controls = useDragControls();
  const tx = useTx();
  useScrollLock(open);
  useKey('Escape', () => open && !useUI.getState().loupe && onClose(), open);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) setTimeout(() => panelRef.current?.focus(), 50);
  }, [open]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 140 || info.velocity.y > 700) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="absolute inset-0" style={{ background: 'var(--scrim)', backdropFilter: 'blur(6px)' }} onClick={onClose} />
          {desktop ? (
            <motion.div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label}
              className={`panel absolute outline-none ${desktopSide ? 'bottom-3 right-3 top-3 w-[min(560px,46vw)]' : `left-1/2 top-1/2 max-h-[90dvh] w-[min(${wide ? '1240px' : '880px'},94vw)]`} flex flex-col overflow-hidden`}
              style={desktopSide ? undefined : { width: `min(${wide ? 1240 : 880}px, 94vw)`, x: '-50%', y: '-50%' }}
              initial={desktopSide ? { x: 40, opacity: 0 } : { opacity: 0, scale: 0.97 }}
              animate={desktopSide ? { x: 0, opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={desktopSide ? { x: 40, opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}>
              <button className="icon-btn absolute right-3 top-3 z-20 bg-[var(--surface)]" onClick={onClose} aria-label={tx('关闭', 'Close')}><Icon name="close" /></button>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
            </motion.div>
          ) : (
            <motion.div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label}
              className="absolute inset-x-0 bottom-0 flex max-h-[94dvh] flex-col rounded-t-[22px] border-t border-line bg-[var(--surface)] outline-none"
              style={{ boxShadow: '0 -20px 60px -20px rgba(0,0,0,.6)' }}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 40 }}
              drag="y" dragControls={controls} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} onDragEnd={onDragEnd}>
              <div className="flex shrink-0 cursor-grab touch-none justify-center pb-2 pt-3" onPointerDown={(e) => controls.start(e)}>
                <div className="h-1 w-10 rounded-full bg-[var(--hairline-2)]" />
              </div>
              <button className="icon-btn absolute right-2 top-2 z-20" onClick={onClose} aria-label={tx('关闭', 'Close')}><Icon name="close" /></button>
              <div className="safe-bottom min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Toast() {
  const toast = useUI((s) => s.toast);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!toast) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <div className="pointer-events-none fixed inset-x-0 z-[90] flex justify-center" style={{ bottom: 'calc(100px + env(safe-area-inset-bottom))' }} aria-live="polite">
      <AnimatePresence>
        {show && toast && (
          <motion.div key={toast.id} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 8, opacity: 0 }}
            className="panel px-5 py-3 text-[13.5px]" style={{ borderRadius: 999 }}>{toast.text}</motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Hairline progress bar with tick marks (instrument styling). */
export function Gauge({ value, max, ticks = 10, label }: { value: number; max: number; ticks?: number; label?: string }) {
  const pct = Math.min(1, value / max) * 100;
  return (
    <div aria-label={label} role="meter" aria-valuenow={value} aria-valuemax={max} aria-valuemin={0}>
      <div className="relative h-[6px] overflow-hidden rounded-full bg-[var(--surface-2)]" style={{ boxShadow: 'inset 0 0 0 1px var(--hairline)' }}>
        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, color-mix(in oklab, var(--brass) 60%, transparent), var(--brass))', transition: 'width .6s cubic-bezier(.2,.7,.1,1)' }} />
      </div>
      <div className="mt-1 flex justify-between">
        {Array.from({ length: ticks + 1 }).map((_, i) => <span key={i} className="h-1 w-px bg-[var(--hairline-2)]" />)}
      </div>
    </div>
  );
}
