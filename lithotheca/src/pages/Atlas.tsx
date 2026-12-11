import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGesture } from '@use-gesture/react';
import { geoEqualEarth, geoGraticule10, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import land110 from 'world-atlas/land-110m.json';
import { PROVINCES, PROVINCE_BY_ID, REGIMES, REGIME_BY_ID, REGIME_STYLE, specimensInProvince } from '@/data';
import type { Province, RegimeId } from '@/data/types';
import { Icon, RegimeGlyph } from '@/components/Icon';
import { DataRow, Img, Seal, Sheet } from '@/components/ui';
import { asset, pick } from '@/lib/format';
import { useIsCoarse, useIsDesktop, useLang, useTx } from '@/lib/hooks';
import { useOpenDossier } from '@/lib/nav';
import { useGame, useUnlocked } from '@/store';

const W = 960, H = 470;
const projection = geoEqualEarth().fitExtent([[8, 8], [W - 8, H - 8]], { type: 'Sphere' });
const path = geoPath(projection);
const topo = land110 as unknown as Topology<{ land: GeometryCollection }>;
const LAND_D = path(feature(topo, topo.objects.land)) || '';
const GRAT_D = path(geoGraticule10()) || '';
const SPHERE_D = path({ type: 'Sphere' }) || '';
const PROJ = new Map(PROVINCES.map((p) => [p.id, projection([p.lon, p.lat]) || [0, 0]]));

export default function Atlas() {
  const tx = useTx();
  const lang = useLang();
  const desktop = useIsDesktop();
  const [params, setParams] = useSearchParams();
  const sel = params.get('p');
  const selected = sel ? PROVINCE_BY_ID.get(sel) ?? null : null;
  const [regime, setRegime] = useState<RegimeId | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const visited = useGame((s) => s.visitedProvinces);
  const visit = useGame((s) => s.visitProvince);
  const owned = useGame((s) => s.owned);

  const select = (id: string | null) => {
    const n = new URLSearchParams(params);
    if (id) n.set('p', id); else n.delete('p');
    setParams(n, { replace: true });
  };
  useEffect(() => { if (sel && PROVINCE_BY_ID.has(sel)) visit(sel); }, [sel, visit]);

  const stats = useMemo(() => REGIMES.map((r) => {
    const list = PROVINCES.filter((p) => p.regime === r.id);
    return { r, total: list.length, seen: list.filter((p) => visited.includes(p.id)).length };
  }), [visited]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-3">Global Metallogenic Atlas · {tx('全球成矿图志', 'Atlas')}</div>
          <h1 className="h-display text-[40px] sm:text-[56px]">{tx('图志', 'Atlas')}</h1>
        </div>
        <div className="text-right">
          <div className="num text-[28px] leading-none">{visited.length}<span className="text-[15px] text-ink-3"> / {PROVINCES.length}</span></div>
          <div className="eyebrow mt-1">{tx('已探索成矿带', 'Provinces explored')}</div>
        </div>
      </header>

      <div className="scroll-x scroll-fade-x -mx-4 mb-5 px-4 sm:mx-0 sm:px-0">
        <div className="flex gap-2">
          {stats.map(({ r, total, seen }) => (
            <button key={r.id} className="chip h-auto py-2" aria-pressed={regime === r.id} onClick={() => setRegime(regime === r.id ? null : r.id)}>
              <RegimeGlyph glyph={REGIME_STYLE[r.id].glyph} color={REGIME_STYLE[r.id].color} size={11} />
              <span>{pick(lang, r.zh.split(' / ')[0], r.en.split(',')[0])}</span>
              <span className="num text-ink-3">{seen}/{total}</span>
              <Ring v={seen / total} />
            </button>
          ))}
        </div>
      </div>

      <div className={`grid gap-6 ${desktop ? 'grid-cols-[1fr_400px]' : ''}`}>
        <MapPanel regime={regime} selected={sel} hover={hover} setHover={setHover} onSelect={select} visited={visited} />
        {desktop && (
          <aside className="panel max-h-[calc(100dvh-220px)] min-h-[420px] overflow-y-auto">
            <AnimatePresence mode="wait">
              {selected ? (
                <motion.div key={selected.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                  <ProvinceDetail p={selected} onClose={() => select(null)} />
                </motion.div>
              ) : (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 p-8 text-center">
                  <Icon name="globePin" size={28} className="text-brass" />
                  <p className="font-display text-[19px]">{tx('选择一个成矿带', 'Choose a province')}</p>
                  <p className="prose-soft max-w-[30ch] text-[13px]">{tx('点击地图上的符号，查看构造背景、代表矿床与产地标本。', 'Tap a symbol to read its tectonic setting, deposits and specimens.')}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </aside>
        )}
      </div>

      {!desktop && (
        <Sheet open={!!selected} onClose={() => select(null)} label={tx('成矿带', 'Province')}>
          {selected && <ProvinceDetail p={selected} />}
        </Sheet>
      )}

      {/* Index list */}
      <section className="mt-12">
        <div className="eyebrow mb-4">{tx('成矿带索引', 'Province index')}</div>
        <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
          {REGIMES.filter((r) => !regime || r.id === regime).map((r) => (
            <div key={r.id}>
              <div className="mb-2 flex items-center gap-2 border-b border-line pb-2">
                <RegimeGlyph glyph={REGIME_STYLE[r.id].glyph} color={REGIME_STYLE[r.id].color} size={11} />
                <span className="font-display text-[16px]">{pick(lang, r.zh, r.en)}</span>
              </div>
              {PROVINCES.filter((p) => p.regime === r.id).map((p) => {
                const specs = specimensInProvince(p.id);
                const got = specs.filter((s) => owned[s.id]).length;
                return (
                  <button key={p.id} onClick={() => select(p.id)} className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-[13.5px] hover:bg-[color-mix(in_oklab,var(--ink)_5%,transparent)] ${sel === p.id ? 'text-brass' : ''}`}>
                    <span className="num w-6 text-[11px] text-ink-3">{p.id}</span>
                    <span className="min-w-0 flex-1 truncate">{pick(lang, p.nameZh, p.nameEn)}</span>
                    {visited.includes(p.id) && <Icon name="check" size={14} className="text-ink-3" />}
                    <span className="num text-[11px] text-ink-3">{got}/{specs.length}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Ring({ v }: { v: number }) {
  const c = 2 * Math.PI * 6;
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      <circle cx="8" cy="8" r="6" fill="none" stroke="var(--hairline-2)" strokeWidth="1.6" />
      <circle cx="8" cy="8" r="6" fill="none" stroke="var(--brass)" strokeWidth="1.6" strokeDasharray={`${c * v} ${c}`} transform="rotate(-90 8 8)" strokeLinecap="round" />
    </svg>
  );
}

function MapPanel({ regime, selected, hover, setHover, onSelect, visited }: {
  regime: RegimeId | null; selected: string | null; hover: string | null; setHover: (v: string | null) => void; onSelect: (id: string) => void; visited: string[];
}) {
  const tx = useTx();
  const lang = useLang();
  const coarse = useIsCoarse();
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const clampV = (k: number, x: number, y: number) => {
    const kk = Math.min(6, Math.max(1, k));
    const mx = (W * (kk - 1)) / kk, my = (H * (kk - 1)) / kk;
    return { k: kk, x: Math.min(mx, Math.max(0, x)), y: Math.min(my, Math.max(0, y)) };
  };
  const zoomAround = (factor: number, fx = 0.5, fy = 0.5) => setView((v) => {
    const k = Math.min(6, Math.max(1, v.k * factor));
    const cx = v.x + (W / v.k) * fx, cy = v.y + (H / v.k) * fy;
    return clampV(k, cx - (W / k) * fx, cy - (H / k) * fy);
  });

  useGesture({
    onDrag: ({ delta: [dx, dy], pinching, tap }) => {
      if (pinching || tap) return;
      const r = box.current!.getBoundingClientRect();
      setView((v) => clampV(v.k, v.x - (dx / r.width) * (W / v.k), v.y - (dy / r.height) * (H / v.k)));
    },
    onPinch: ({ offset: [s], origin: [ox, oy], memo }) => {
      const r = box.current!.getBoundingClientRect();
      setView((v) => {
        const fx = (ox - r.left) / r.width, fy = (oy - r.top) / r.height;
        const cx = v.x + (W / v.k) * fx, cy = v.y + (H / v.k) * fy;
        const k = Math.min(6, Math.max(1, s));
        return clampV(k, cx - (W / k) * fx, cy - (H / k) * fy);
      });
      return memo;
    },
    onWheel: ({ event, delta: [, dy] }) => {
      event.preventDefault();
      const e = event as WheelEvent;
      const r = box.current!.getBoundingClientRect();
      zoomAround(Math.exp(-dy * 0.0016), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    },
  }, { target: box, eventOptions: { passive: false }, drag: { filterTaps: true }, pinch: { scaleBounds: { min: 1, max: 6 }, from: () => [view.k, 0] } });

  const hp = hover ? PROVINCE_BY_ID.get(hover) : null;
  const hpXY = hover ? PROJ.get(hover)! : null;
  const markerScale = 1 / view.k;

  return (
    <div className="panel relative overflow-hidden p-0" style={{ background: 'var(--surface)' }}>
      <div ref={box} className="relative touch-none" style={{ cursor: view.k > 1 ? 'grab' : 'default' }}>
        <svg viewBox={`${view.x} ${view.y} ${W / view.k} ${H / view.k}`} className="block h-auto w-full" role="img" aria-label={tx('全球成矿带地图', 'World map of metallogenic provinces')}>
          <defs>
            <pattern id="dots" width="4" height="4" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r=".75" fill="var(--ink-3)" opacity=".55" />
            </pattern>
            <clipPath id="sphere"><path d={SPHERE_D} /></clipPath>
          </defs>
          <path d={SPHERE_D} fill="var(--bg-2)" stroke="var(--hairline-2)" strokeWidth={0.8 * markerScale} />
          <g clipPath="url(#sphere)">
            <path d={GRAT_D} fill="none" stroke="var(--hairline)" strokeWidth={0.5 * markerScale} />
            <path d={LAND_D} fill="url(#dots)" stroke="var(--ink-3)" strokeOpacity=".55" strokeWidth={0.55 * markerScale} />
          </g>
          {PROVINCES.map((p) => {
            const [x, y] = PROJ.get(p.id)!;
            const st = REGIME_STYLE[p.regime];
            const dim = regime && regime !== p.regime;
            const isSel = selected === p.id;
            return (
              <g key={p.id} transform={`translate(${x} ${y}) scale(${markerScale})`} style={{ opacity: dim ? 0.18 : 1, transition: 'opacity .3s' }}
                onMouseEnter={() => { if (!coarse) setHover(p.id); }} onMouseLeave={() => { if (!coarse) setHover(null); }} onClick={() => onSelect(p.id)} className="cursor-pointer" role="button" aria-label={p.nameZh} tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && onSelect(p.id)}>
                <circle r={coarse ? '17' : '13'} fill="transparent" />
                {isSel && (
                  <circle r="9" fill="none" stroke={st.color} strokeWidth="1.2">
                    <animate attributeName="r" values="7;16;7" dur="2.4s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="1;0;1" dur="2.4s" repeatCount="indefinite" />
                  </circle>
                )}
                <g transform="translate(-6 -6)">
                  <svg width="12" height="12" viewBox="0 0 12 12" overflow="visible">
                    <MarkerShape glyph={st.glyph} color={st.color} filled={visited.includes(p.id) || isSel} />
                  </svg>
                </g>
              </g>
            );
          })}
        </svg>
        {hp && hpXY && (
          <div className="pointer-events-none absolute z-10 max-w-[260px] -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-[var(--raised)] px-3 py-2 text-[12.5px] shadow-lg"
            style={{ left: `${((hpXY[0] - view.x) / (W / view.k)) * 100}%`, top: `calc(${((hpXY[1] - view.y) / (H / view.k)) * 100}% - 12px)` }}>
            <div className="font-display text-[14px] leading-snug">{pick(lang, hp.nameZh, hp.nameEn)}</div>
            <div className="text-ink-3">{pick(lang, REGIME_BY_ID.get(hp.regime)!.zh, REGIME_BY_ID.get(hp.regime)!.en)}</div>
          </div>
        )}
      </div>
      <div className="absolute bottom-3 right-3 flex items-center gap-0.5 rounded-full border border-line bg-[var(--surface)]/92 p-1 backdrop-blur">
        <button className="icon-btn h-9 w-9 sm:h-8 sm:w-8" onClick={() => zoomAround(1 / 1.5)} aria-label={tx('缩小', 'Zoom out')}><Icon name="minus" size={16} /></button>
        <span className="num w-10 text-center text-[11px] text-ink-3">{view.k.toFixed(1)}×</span>
        <button className="icon-btn h-9 w-9 sm:h-8 sm:w-8" onClick={() => zoomAround(1.5)} aria-label={tx('放大', 'Zoom in')}><Icon name="plus" size={16} /></button>
        <button className="icon-btn h-9 w-9 sm:h-8 sm:w-8" onClick={() => setView({ k: 1, x: 0, y: 0 })} aria-label={tx('复位', 'Reset')}><Icon name="reset" size={15} /></button>
      </div>
      <div className="pointer-events-none absolute bottom-3 left-4 hidden text-[11px] text-ink-3 sm:block">Equal Earth · Natural Earth 1:110m</div>
    </div>
  );
}

function MarkerShape({ glyph, color, filled }: { glyph: string; color: string; filled: boolean }) {
  const f = filled ? color : 'var(--surface)';
  const c = { fill: f, stroke: color, strokeWidth: 1.5 };
  switch (glyph) {
    case 'square': return <rect x="2" y="2" width="8" height="8" {...c} />;
    case 'triangle': return <path d="M6 1.2 11 10.2H1z" {...c} />;
    case 'diamond': return <path d="M6 .8 11.2 6 6 11.2.8 6z" {...c} />;
    case 'circle': return <circle cx="6" cy="6" r="4.4" {...c} />;
    case 'hexagon': return <path d="M3.4 1.6h5.2L11.2 6l-2.6 4.4H3.4L.8 6z" {...c} />;
    default: return <><circle cx="6" cy="6" r="4.4" fill="var(--surface)" stroke={color} strokeWidth="1.5" /><circle cx="6" cy="6" r="1.8" fill={color} /></>;
  }
}

function ProvinceDetail({ p, onClose }: { p: Province; onClose?: () => void }) {
  const tx = useTx();
  const lang = useLang();
  const open = useOpenDossier();
  const unlocked = useUnlocked();
  const regime = REGIME_BY_ID.get(p.regime)!;
  const st = REGIME_STYLE[p.regime];
  const specs = specimensInProvince(p.id);
  return (
    <div className="p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="eyebrow flex items-center gap-2"><RegimeGlyph glyph={st.glyph} color={st.color} size={10} /><span className="num">№ {p.id}</span><span>·</span><span>{pick(lang, regime.zh.split(' / ')[0], regime.en.split(',')[0])}</span></div>
        {onClose && <button className="icon-btn -mr-2 -mt-2 h-8 w-8" onClick={onClose} aria-label={tx('关闭', 'Close')}><Icon name="close" size={16} /></button>}
      </div>
      <h2 className="mt-2 font-display text-[23px] leading-snug">{pick(lang, p.nameZh, p.nameEn)}</h2>
      <p className="label-serif mt-1 text-[13.5px]">{lang === 'zh' ? p.nameEn : p.nameZh}</p>
      <p className="num mt-2 text-[11.5px] text-ink-3">{Math.abs(p.lat)}°{p.lat >= 0 ? 'N' : 'S'} · {Math.abs(p.lon)}°{p.lon >= 0 ? 'E' : 'W'}</p>
      <div className="mt-5">
        <DataRow k={tx('构造背景', 'Tectonics')} v={pick(lang, p.tectZh, p.tectEn)} />
        <DataRow k={tx('岩石组合', 'Petrology')} v={pick(lang, p.petroZh, p.petroEn)} />
        <DataRow k={tx('矿物组合', 'Mineralogy')} v={pick(lang, p.minerZh, p.minerEn)} />
        <DataRow k={tx('矿相特征', 'Ore microscopy')} v={pick(lang, p.oreMicZh, p.oreMicEn)} />
        <DataRow k={tx('代表矿床', 'Deposits')} v={pick(lang, p.depZh, p.depEn)} />
      </div>
      <div className="eyebrow mb-3 mt-6">{tx('产地标本', 'Specimens from here')} · <span className="num">{specs.length}</span></div>
      <div className="grid grid-cols-2 gap-3">
        {specs.map((s) => {
          const vis = unlocked(s.id);
          return (
            <button key={s.id} onClick={() => open(s.id)} className="group text-left">
              <Img src={asset(s.images.thumb)} alt={vis ? s.nameZh : ''} silhouette={!vis} className="aspect-video w-full rounded-lg" />
              <div className="mt-1.5 flex items-center gap-1.5"><Seal r={s.rarity} /></div>
              <div className={`mt-1 line-clamp-2 text-[12.5px] leading-snug ${vis ? '' : 'text-ink-3'}`}>{vis ? pick(lang, s.nameZh, s.nameEn) : tx('未收录', 'Uncatalogued')}</div>
            </button>
          );
        })}
        {!specs.length && <p className="col-span-2 text-[13px] text-ink-3">{tx('此成矿带暂无收录标本。', 'No specimens from this province yet.')}</p>}
      </div>
    </div>
  );
}
