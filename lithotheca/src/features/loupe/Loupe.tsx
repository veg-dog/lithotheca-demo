import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useGesture } from '@use-gesture/react';
import { getEntry } from '@/data';
import { isSpecimen, type AnyEntry } from '@/data/types';
import { Icon } from '@/components/Icon';
import { ProceduralMicro } from '@/features/micro/ProceduralMicro';
import { isReflected } from '@/features/micro/ProceduralMicro';
import type { MicroMode } from '@/features/micro/params';
import { asset, pick } from '@/lib/format';
import { extinction } from '@/lib/optics';
import { useIsCoarse, useIsLandscapeSplit, useIsShortLandscape, useKey, useLang, useReducedMotion, useScrollLock, useTx } from '@/lib/hooks';
import { useUI, useUnlocked } from '@/store';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export default function Loupe() {
  const loupe = useUI((s) => s.loupe)!;
  const close = useUI((s) => s.closeLoupe);
  const entry = getEntry(loupe.id);
  const unlocked = useUnlocked()(loupe.id);
  const lang = useLang();
  const tx = useTx();
  const hasHand = !!entry && isSpecimen(entry);
  const [view, setView] = useState<'hand' | 'micro'>(hasHand ? loupe.view : 'micro');
  useScrollLock(true);
  useKey('Escape', close);
  if (!entry || (!unlocked && hasHand)) return null;

  return (
    <motion.div className="fixed inset-0 z-[70] flex flex-col bg-[#060607] text-[#ece7dd]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={tx('放大镜', 'Loupe')}>
      <div className="relative z-10 flex items-center gap-2 px-3 sm:gap-3 sm:px-6" style={{ paddingTop: 'max(10px, env(safe-area-inset-top))', paddingBottom: 10 }}>
        <div className="min-w-0 flex-1">
          <div className="hidden text-[10.5px] uppercase tracking-[0.22em] text-white/40 sm:block">{view === 'hand' ? tx('手标本 · 光学放大', 'Hand specimen · loupe') : tx('偏光 / 矿相显微镜', 'Polarizing microscope')}</div>
          <div className="truncate font-display text-[16px] sm:text-[19px]">{pick(lang, entry.nameZh, entry.nameEn)}</div>
        </div>
        {hasHand && (
          <div className="flex shrink-0 rounded-full border border-white/15 p-[3px]">
            {(['hand', 'micro'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={`h-8 rounded-full px-3 text-[12px] transition-colors sm:px-3.5 sm:text-[12.5px] ${view === v ? 'bg-white/90 text-black' : 'text-white/70 hover:text-white'}`}>
                {v === 'hand' ? tx('手标本', 'Hand') : tx('镜下', 'Micro')}
              </button>
            ))}
          </div>
        )}
        <button onClick={close} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white" aria-label={tx('关闭 (Esc)', 'Close (Esc)')}><Icon name="close" /></button>
      </div>
      <div className="relative min-h-0 flex-1">
        {view === 'hand' && isSpecimen(entry) ? <HandViewer src={asset(entry.images.hand)} alt={entry.nameZh} /> : <Stage entry={entry} />}
      </div>
    </motion.div>
  );
}

/* ---------------- Hand-specimen zoom/pan ---------------- */
function HandViewer({ src, alt }: { src: string; alt: string }) {
  const tx = useTx();
  const coarse = useIsCoarse();
  const box = useRef<HTMLDivElement>(null);
  const [t, setT] = useState({ s: 1, x: 0, y: 0 });
  const tRef = useRef(t);
  tRef.current = t;
  const lastTap = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [size, setSize] = useState({ w: 1, h: 1, iw: 1, ih: 1 });
  const sizeRef = useRef(size);
  sizeRef.current = size;

  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth, h = el.clientHeight;
      const ar = 16 / 9;
      const iw = Math.min(w, h * ar), ih = iw / ar;
      setSize({ w, h, iw, ih });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const bound = (s: number, x: number, y: number) => {
    const sz = sizeRef.current;
    const mx = Math.max(0, (sz.iw * s - sz.w) / 2) + (s > 1 ? 40 : 0);
    const my = Math.max(0, (sz.ih * s - sz.h) / 2) + (s > 1 ? 40 : 0);
    return { s, x: clamp(x, -mx, mx), y: clamp(y, -my, my) };
  };
  const zoomAt = (ns: number, cx: number, cy: number) => {
    setT((p) => {
      const s = clamp(ns, 1, 6);
      const r = box.current!.getBoundingClientRect();
      const ox = cx - r.left - r.width / 2, oy = cy - r.top - r.height / 2;
      const k = s / p.s;
      return bound(s, ox - (ox - p.x) * k, oy - (oy - p.y) * k);
    });
  };

  useGesture(
    {
      onDrag: ({ delta: [dx, dy], pinching, active, tap, xy: [txp, typ] }) => {
        setDragging(active);
        if (tap) {
          const now = performance.now();
          if (now - lastTap.current < 300) {
            lastTap.current = 0;
            if (tRef.current.s > 1.2) setT({ s: 1, x: 0, y: 0 });
            else zoomAt(2.5, txp, typ);
          } else {
            lastTap.current = now;
          }
          return;
        }
        if (pinching) return;
        setT((p) => bound(p.s, p.x + dx, p.y + dy));
      },
      onPinch: ({ origin: [ox, oy], offset: [s], active }) => { setDragging(active); zoomAt(s, ox, oy); },
      onWheel: ({ event, delta: [, dy] }) => {
        event.preventDefault();
        const e = event as WheelEvent;
        zoomAt(tRef.current.s * Math.exp(-dy * 0.0015), e.clientX, e.clientY);
      },
    },
    { target: box, eventOptions: { passive: false }, drag: { filterTaps: true }, pinch: { scaleBounds: { min: 1, max: 6 }, from: () => [tRef.current.s, 0] } },
  );

  useKey(['+', '=', '-', '0'], (e) => {
    const r = box.current!.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (e.key === '0') setT({ s: 1, x: 0, y: 0 });
    else zoomAt(tRef.current.s * (e.key === '-' ? 1 / 1.4 : 1.4), cx, cy);
  });

  // minimap viewport rectangle
  const vw = Math.min(1, size.w / (size.iw * t.s)), vh = Math.min(1, size.h / (size.ih * t.s));
  const vx = 0.5 - vw / 2 - t.x / (size.iw * t.s), vy = 0.5 - vh / 2 - t.y / (size.ih * t.s);

  return (
    <div className="absolute inset-0">
      <div ref={box} className="absolute inset-0 touch-none overflow-hidden" style={{ cursor: t.s > 1 ? (dragging ? 'grabbing' : 'grab') : 'zoom-in' }}
        onDoubleClick={(e) => (tRef.current.s > 1.2 ? setT({ s: 1, x: 0, y: 0 }) : zoomAt(2.5, e.clientX, e.clientY))}>
        <div className="absolute left-1/2 top-1/2" style={{ width: size.iw, height: size.ih, transform: `translate(-50%,-50%) translate(${t.x}px, ${t.y}px) scale(${t.s})`, transition: dragging ? 'none' : 'transform .25s cubic-bezier(.2,.7,.1,1)' }}>
          <img src={src} alt={alt} draggable={false} className="h-full w-full select-none object-contain" style={{ imageRendering: t.s > 3 ? 'auto' : undefined }} />
        </div>
      </div>
      {/* minimap */}
      <div className="pointer-events-none absolute bottom-[calc(16px+env(safe-area-inset-bottom))] left-4 w-[104px] overflow-hidden rounded-md border border-white/15 sm:w-[160px]" style={{ opacity: t.s > 1.05 ? 1 : 0, transition: 'opacity .3s' }}>
        <img src={src} alt="" className="aspect-video w-full object-cover opacity-60" />
        <div className="absolute border border-white" style={{ left: `${vx * 100}%`, top: `${vy * 100}%`, width: `${vw * 100}%`, height: `${vh * 100}%`, boxShadow: '0 0 0 999px rgba(0,0,0,.35)' }} />
      </div>
      <div className="absolute bottom-[calc(16px+env(safe-area-inset-bottom))] right-4 flex items-center gap-1 rounded-full border border-white/15 bg-black/50 p-1 backdrop-blur">
        <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" onClick={() => setT((p) => bound(clamp(p.s / 1.4, 1, 6), p.x / 1.4, p.y / 1.4))} aria-label={tx('缩小', 'Zoom out')}><Icon name="minus" size={18} /></button>
        <span className="num w-12 text-center text-[12px] text-white/75">{Math.round(t.s * 100)}%</span>
        <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" onClick={() => setT((p) => bound(clamp(p.s * 1.4, 1, 6), p.x * 1.4, p.y * 1.4))} aria-label={tx('放大', 'Zoom in')}><Icon name="plus" size={18} /></button>
        <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10" onClick={() => setT({ s: 1, x: 0, y: 0 })} aria-label={tx('复位', 'Reset')}><Icon name="reset" size={17} /></button>
      </div>
      <div className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/35 px-3 py-1 text-[11px] text-white/45 backdrop-blur">
        {coarse ? tx('双指缩放 · 拖拽平移 · 双击放大', 'Pinch to zoom · drag to pan · double-tap') : tx('滚轮缩放 · 拖拽平移 · 双击放大 · Esc 关闭', 'Scroll to zoom · drag to pan · double-click · Esc')}
      </div>
    </div>
  );
}

/* ---------------- Polarizing / ore microscope stage ---------------- */
export function Stage({ entry, compact = false }: { entry: AnyEntry; compact?: boolean }) {
  const tx = useTx();
  const landscapeSplit = useIsLandscapeSplit();
  const shortLandscape = useIsShortLandscape();
  const reflected = isReflected(entry);
  const reduce = useReducedMotion();
  const realMicro = isSpecimen(entry) ? entry.images.micro : null;
  const [mode, setMode] = useState<MicroMode>(reflected ? 'rl' : 'xpl');
  const [angle, setAngle] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<[number, number]>([0, 0]);
  const [useReal, setUseReal] = useState(!!realMicro);
  const [auto, setAuto] = useState(false);
  const field = useRef<HTMLDivElement>(null);
  const lastSnap = useRef(0);
  const [fieldSize, setFieldSize] = useState(280);

  useEffect(() => {
    const el = field.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const availW = el.clientWidth - 28;
      const availH = el.clientHeight - (compact ? 28 : 48);
      setFieldSize(Math.max(160, Math.floor(Math.min(availW, availH, compact ? 520 : 760))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [compact]);

  useEffect(() => {
    if (!auto || reduce) return;
    let raf = 0, last = performance.now();
    const loop = (t: number) => { setAngle((a) => (a + (t - last) * 0.02) % 360); last = t; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [auto, reduce]);

  const setAngleHaptic = (a: number) => {
    const n = ((a % 360) + 360) % 360;
    const q = Math.round(n / 45);
    if (q !== lastSnap.current && Math.abs(n - q * 45) < 1.5) { lastSnap.current = q; navigator.vibrate?.(8); }
    setAngle(n);
  };

  const ringMode = useRef(false);
  const startAng = useRef(0);
  useGesture(
    {
      onDragStart: ({ xy: [x, y] }) => {
        const r = field.current!.getBoundingClientRect();
        const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
        ringMode.current = Math.hypot(dx, dy) > r.width * 0.36 || zoom <= 1.01;
        startAng.current = Math.atan2(dy, dx) * 180 / Math.PI - angle;
        setAuto(false);
      },
      onDrag: ({ xy: [x, y], delta: [dx, dy], pinching, last }) => {
        if (pinching) return;
        const r = field.current!.getBoundingClientRect();
        if (ringMode.current) {
          const a = Math.atan2(y - (r.top + r.height / 2), x - (r.left + r.width / 2)) * 180 / Math.PI;
          let next = a - startAng.current;
          if (last) { const s = Math.round(next / 45) * 45; if (Math.abs(next - s) < 2.5) next = s; }
          setAngleHaptic(next);
        } else {
          const k = 2 / (r.width * zoom);
          setPan(([px, py]) => [clamp(px - dx * k, -1.5, 1.5), clamp(py + dy * k, -1.5, 1.5)]);
        }
      },
      onPinch: ({ offset: [s] }) => setZoom(clamp(s, 1, 5)),
      onWheel: ({ event, delta: [, dy] }) => { event.preventDefault(); setZoom((z) => clamp(z * Math.exp(-dy * 0.0015), 1, 5)); },
    },
    { target: field, eventOptions: { passive: false }, pinch: { scaleBounds: { min: 1, max: 5 }, from: () => [zoom, 0] } },
  );

  useKey(['ArrowLeft', 'ArrowRight', 'r', 'R'], (e) => {
    if (e.key === 'ArrowLeft') setAngleHaptic(angle - (e.shiftKey ? 45 : 5));
    else if (e.key === 'ArrowRight') setAngleHaptic(angle + (e.shiftKey ? 45 : 5));
    else setAuto((a) => !a);
  });

  const modes: [MicroMode, string, string][] = reflected
    ? [['rl', 'RL 单偏光', 'RL · PPL'], ['rlx', 'RL 正交', 'RL · XPL']]
    : [['ppl', '单偏光 PPL', 'PPL'], ['xpl', '正交 XPL', 'XPL']];
  const crossed = mode === 'xpl' || mode === 'rlx';
  const ref = extinction(angle, 0);
  const realFilter = useMemo(() => {
    if (!crossed) return 'none';
    const e = extinction(angle, 18);
    return `brightness(${0.18 + 0.95 * e}) saturate(${0.6 + 0.8 * e}) hue-rotate(${(angle % 90) * 0.6}deg)`;
  }, [crossed, angle]);

  const sideBySide = !compact && landscapeSplit;

  return (
    <div className={`absolute inset-0 flex ${sideBySide ? 'flex-row' : 'flex-col'}`}>
      <div className="relative flex min-h-0 flex-1 items-center justify-center pt-4">
        <div ref={field} className="relative touch-none select-none" style={{ width: fieldSize, height: fieldSize, cursor: 'grab' }}>
          <div className="absolute inset-0 overflow-hidden rounded-full bg-black" style={{ boxShadow: '0 0 0 1px rgba(255,255,255,.08), 0 0 80px rgba(0,0,0,.9)' }}>
            {useReal && realMicro ? (
              <div className="absolute inset-0" style={{ transform: `scale(${zoom * 1.42}) rotate(${angle}deg) translate(${-pan[0] * 30}%, ${pan[1] * 30}%)`, transition: 'transform .05s linear' }}>
                <img src={asset(realMicro)} alt="" className="h-full w-full object-cover" style={{ filter: realFilter }} draggable={false} />
              </div>
            ) : (
              <ProceduralMicro entry={entry} mode={mode} angle={angle} zoom={zoom} pan={pan} field label={`${entry.nameZh} ${mode}`} />
            )}
            <div className="pointer-events-none absolute inset-0 rounded-full" style={{ boxShadow: 'inset 0 0 60px 10px rgba(0,0,0,.65)' }} />
          </div>
          {/* reticle + degree ring */}
          <svg className="pointer-events-none absolute inset-0" viewBox="0 0 200 200" aria-hidden>
            <line x1="100" y1="8" x2="100" y2="192" stroke="rgba(255,255,255,.35)" strokeWidth=".35" />
            <line x1="8" y1="100" x2="192" y2="100" stroke="rgba(255,255,255,.35)" strokeWidth=".35" />
            {Array.from({ length: 21 }).map((_, i) => <line key={i} x1={100 + (i - 10) * 4} y1={i % 5 ? 98.8 : 98} x2={100 + (i - 10) * 4} y2={i % 5 ? 101.2 : 102} stroke="rgba(255,255,255,.4)" strokeWidth=".3" />)}
            <g transform={`rotate(${angle} 100 100)`}>
              {Array.from({ length: 72 }).map((_, i) => (
                <line key={i} x1="100" y1="1.2" x2="100" y2={i % 9 === 0 ? 5.5 : i % 3 === 0 ? 4 : 3} stroke={i === 0 ? '#d9bb80' : 'rgba(255,255,255,.4)'} strokeWidth={i === 0 ? 0.9 : 0.35} transform={`rotate(${i * 5} 100 100)`} />
              ))}
            </g>
          </svg>
          <div className="num pointer-events-none absolute left-1/2 top-[-26px] -translate-x-1/2 text-[12px] text-white/70">θ {angle.toFixed(0).padStart(3, '0')}°</div>
        </div>
      </div>

      {/* Controls */}
      <div
        className={`relative z-10 shrink-0 overflow-y-auto border-white/10 ${compact ? 'border-t p-3' : sideBySide ? `${shortLandscape ? 'w-[280px] p-3' : 'w-[310px] p-5 lg:w-[340px] lg:p-6'} border-l` : 'border-t p-3.5 sm:p-4'}`}
        style={{
          paddingBottom: compact ? undefined : 'max(14px, env(safe-area-inset-bottom))',
          paddingRight: sideBySide ? 'max(14px, env(safe-area-inset-right))' : undefined,
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-white/15 p-[3px]">
            {modes.map(([m, zh, en]) => (
              <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={`h-8 rounded-full px-3 text-[12px] transition-colors ${mode === m ? 'bg-white/90 text-black' : 'text-white/70 hover:text-white'}`}>{tx(zh, en)}</button>
            ))}
          </div>
          {realMicro && (
            <button onClick={() => setUseReal(!useReal)} className="h-9 rounded-full border border-white/15 px-3 text-[12px] text-white/75 hover:text-white">{useReal ? tx('实拍薄片', 'Photo') : tx('程序模拟', 'Simulated')}</button>
          )}
        </div>

        <StageDial angle={angle} onChange={setAngleHaptic} onAuto={() => setAuto(!auto)} auto={auto} />

        {!compact && (
          <div className="mt-5 hidden lg:block">
            <div className="mb-2 flex justify-between text-[11.5px] text-white/45"><span>{tx('参考晶粒透光强度 sin²2θ', 'Reference grain I = sin²2θ')}</span><span className="num">{crossed ? ref.toFixed(2) : '—'}</span></div>
            <svg viewBox="0 0 360 60" className="w-full" aria-hidden>
              <path d={Array.from({ length: 181 }).map((_, i) => `${i ? 'L' : 'M'}${i * 2} ${56 - extinction(i * 2) * 50}`).join(' ')} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1" />
              {[0, 90, 180, 270, 360].map((a) => <line key={a} x1={a} x2={a} y1="0" y2="60" stroke="rgba(255,255,255,.08)" />)}
              <circle cx={angle} cy={56 - ref * 50} r="3.5" fill="#d9bb80" />
            </svg>
            <p className="mt-3 text-[12px] leading-relaxed text-white/45">
              {reflected
                ? tx('反光正交下，非均质矿物随载物台旋转出现明暗与色彩变化；均质矿物保持暗黑。红色光点为内反射。', 'In crossed reflected light anisotropic grains change brightness and tint on rotation; isotropic ones stay dark. Red glints are internal reflections.')
                : tx('正交偏光下每颗晶粒在旋转一周时四次消光（变黑）；干涉色由双折射率与薄片厚度（30 µm）决定。', 'Between crossed polars every grain goes extinct four times per revolution; its colour is set by birefringence × 30 µm thickness.')}
            </p>
            <div className="mt-4 flex items-center gap-2 text-[11.5px] text-white/40"><kbd className="num rounded border border-white/15 px-1">← →</kbd>{tx('旋转 5°', 'rotate 5°')}<kbd className="num rounded border border-white/15 px-1">⇧</kbd>45°<kbd className="num rounded border border-white/15 px-1">R</kbd>{tx('自动', 'auto')}</div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Brass rotary stage control: scrubbing tape + 45° steps + auto-rotate. */
function StageDial({ angle, onChange, onAuto, auto }: { angle: number; onChange: (a: number) => void; onAuto: () => void; auto: boolean }) {
  const tx = useTx();
  const tape = useRef<HTMLDivElement>(null);
  useGesture(
    { onDrag: ({ delta: [dx], last, movement: [mx] }) => { let n = angle - dx * 0.5; if (last && Math.abs(mx) > 2) { const s = Math.round(n / 45) * 45; if (Math.abs(n - s) < 3) n = s; } onChange(n); } },
    { target: tape, drag: { axis: 'x' } },
  );
  const PX = 2; // px per degree
  return (
    <div className="mt-4">
      <div ref={tape} className="relative h-12 cursor-ew-resize touch-none overflow-hidden rounded-xl border border-white/12 bg-gradient-to-b from-[#1b1812] to-[#0d0c0a]" role="slider" aria-label={tx('载物台角度', 'Stage angle')} aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(angle)} tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') onChange(angle - 1); if (e.key === 'ArrowRight') onChange(angle + 1); }}>
        <div className="absolute inset-y-0 left-1/2" style={{ transform: `translateX(${-angle * PX}px)` }}>
          {Array.from({ length: 145 }).map((_, i) => {
            const deg = (i - 36) * 5;
            const major = deg % 45 === 0;
            return (
              <div key={i} className="absolute top-0" style={{ left: deg * PX }}>
                <div className="w-px" style={{ height: major ? 18 : deg % 15 === 0 ? 12 : 7, background: major ? '#d9bb80' : 'rgba(255,255,255,.3)' }} />
                {major && <div className="num absolute top-[22px] -translate-x-1/2 text-[10px] text-[#d9bb80]/80">{((deg % 360) + 360) % 360}°</div>}
              </div>
            );
          })}
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-white" />
        <div className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(90deg, #0d0c0a, transparent 22%, transparent 78%, #0d0c0a)' }} />
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5 sm:gap-2">
        <button className="h-10 rounded-full border border-white/15 px-1 text-[11.5px] text-white/80 hover:text-white sm:text-[12px]" onClick={() => onChange(angle - 45)}>−45°</button>
        <button className="h-10 rounded-full border border-white/15 px-1 text-[11.5px] text-white/80 hover:text-white sm:text-[12px]" onClick={() => onChange(angle + 45)}>+45°</button>
        <button className="h-10 rounded-full border border-white/15 px-1 text-[11.5px] text-white/80 hover:text-white sm:text-[12px]" onClick={() => onChange(0)}>0°</button>
        <button className={`flex h-10 items-center justify-center gap-1 rounded-full border px-1 text-[11.5px] sm:text-[12px] ${auto ? 'border-[#d9bb80] text-[#d9bb80]' : 'border-white/15 text-white/80 hover:text-white'}`} onClick={onAuto} aria-pressed={auto}><Icon name="rotate" size={14} /><span className="truncate">{tx('自动', 'Auto')}</span></button>
      </div>
    </div>
  );
}
