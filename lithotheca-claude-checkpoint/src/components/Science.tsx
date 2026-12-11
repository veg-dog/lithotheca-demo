import { useEffect, useMemo, useRef } from 'react';
import { interferenceColor, interferenceOrder } from '@/lib/optics';
import { useLang } from '@/lib/hooks';
import { parseMohs } from '@/lib/format';

const STRIP_MAX = 1850;
let STRIP: string[] | null = null;
function strip() {
  if (!STRIP) {
    STRIP = [];
    for (let i = 0; i < 370; i++) {
      const [r, g, b] = interferenceColor((i / 369) * STRIP_MAX);
      STRIP.push(`rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`);
    }
  }
  return STRIP;
}

/** Michel-Lévy chart strip computed from first principles, with the specimen’s retardation marked. */
export function MichelLevy({ gamma, compact = false }: { gamma: number | null; compact?: boolean }) {
  const lang = useLang();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    const cols = strip();
    c.width = cols.length;
    c.height = 1;
    cols.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(i, 0, 1, 1); });
  }, []);
  const over = gamma != null && gamma > STRIP_MAX;
  const pos = gamma == null ? null : Math.min(1, gamma / STRIP_MAX) * 100;
  const order = gamma != null ? interferenceOrder(gamma) : null;
  return (
    <div>
      <div className="relative">
        <canvas ref={ref} className={`block w-full rounded-[3px] ${compact ? 'h-3' : 'h-5'}`} style={{ imageRendering: 'auto', boxShadow: 'inset 0 0 0 1px var(--hairline)' }} aria-hidden />
        {[550, 1100, 1650].map((n) => (
          <span key={n} className="absolute top-0 h-full w-px bg-black/40" style={{ left: `${(n / STRIP_MAX) * 100}%` }} />
        ))}
        {pos != null && (
          <div className="absolute -top-1.5 bottom-[-6px] w-0" style={{ left: `${pos}%` }}>
            <div className="absolute -left-[1px] top-0 h-full w-[2px] bg-[var(--ink)]" style={{ boxShadow: '0 0 0 1px var(--bg)' }} />
            <div className="absolute -left-[5px] -top-[5px] h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-[var(--ink)]" />
          </div>
        )}
      </div>
      {!compact && (
        <div className="num mt-2 flex justify-between text-[10.5px] text-ink-3">
          <span>0</span><span>I · 550</span><span>II · 1100</span><span>III · 1650 nm</span>
        </div>
      )}
      {gamma != null && (
        <div className="mt-1.5 flex items-center justify-between text-[12.5px]">
          <span className="text-ink-2">{lang === 'zh' ? order!.zh : order!.en}{over ? ' →' : ''}</span>
          <span className="num text-ink-3">Γ ≈ {Math.round(gamma)} nm</span>
        </div>
      )}
    </div>
  );
}

const MOHS_REF: [string, string][] = [['滑石', 'Talc'], ['石膏', 'Gypsum'], ['方解石', 'Calcite'], ['萤石', 'Fluorite'], ['磷灰石', 'Apatite'], ['正长石', 'Orthoclase'], ['石英', 'Quartz'], ['黄玉', 'Topaz'], ['刚玉', 'Corundum'], ['金刚石', 'Diamond']];

/** Mohs hardness ruler with the specimen range in brass. */
export function MohsScale({ value }: { value: string }) {
  const lang = useLang();
  const range = useMemo(() => parseMohs(value), [value]);
  return (
    <div>
      <div className="relative h-8">
        <div className="absolute inset-x-0 top-[14px] h-px bg-[var(--hairline-2)]" />
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="absolute top-[8px] flex -translate-x-1/2 flex-col items-center" style={{ left: `${(i / 9) * 100}%` }}>
            <span className="h-3 w-px bg-[var(--ink-3)]" />
            <span className="num mt-1 text-[10px] text-ink-3">{i + 1}</span>
          </div>
        ))}
        {range && (
          <div className="absolute top-[10px] h-[9px] rounded-full" title={MOHS_REF[Math.round(range[0]) - 1]?.[lang === 'zh' ? 0 : 1]}
            style={{ left: `calc(${((range[0] - 1) / 9) * 100}% - 4px)`, width: `calc(${((range[1] - range[0]) / 9) * 100}% + 8px)`, background: 'var(--brass)', boxShadow: '0 0 0 2px var(--surface)' }} />
        )}
      </div>
      {range && (
        <div className="mt-2 text-[12px] text-ink-3">
          {lang === 'zh' ? '参照' : 'Ref.'} · {MOHS_REF[Math.max(0, Math.floor(range[0]) - 1)]?.[lang === 'zh' ? 0 : 1]}
          {range[1] !== range[0] && ` – ${MOHS_REF[Math.min(9, Math.ceil(range[1]) - 1)]?.[lang === 'zh' ? 0 : 1]}`}
        </div>
      )}
    </div>
  );
}
