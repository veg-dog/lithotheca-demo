import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { geoEqualEarth, geoGraticule10, geoPath } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import landTopo from 'world-atlas/land-110m.json';
import countriesTopo from 'world-atlas/countries-110m.json';
import { PROVINCES, PROVINCE_BY_ID, REGIMES, REGIME_BY_ID, REGIME_STYLE, specimensInProvince } from '@/data';
import type { Province, RegimeId } from '@/data/types';
import { Icon, RegimeGlyph } from '@/components/Icon';
import { DataRow, Img, Seal, Sheet } from '@/components/ui';
import { asset, formatAgeRange, pad3, pick } from '@/lib/format';
import { useCanHover, useIsDesktop, useLang, useTx } from '@/lib/hooks';
import { useOpenDossier } from '@/lib/nav';
import { useGame, useUnlocked } from '@/store';

const W = 1000;
const H = 500;

export default function Atlas() {
  const tx = useTx();
  const lang = useLang();
  const desktop = useIsDesktop();
  const canHover = useCanHover();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('p');
  const selected = selectedId ? PROVINCE_BY_ID.get(selectedId) ?? null : null;

  const owned = useGame((s) => s.owned);
  const visited = useGame((s) => s.visitedProvinces);
  const visitProvince = useGame((s) => s.visitProvince);

  const [regimeFilter, setRegimeFilter] = useState<RegimeId | null>(null);
  const [q, setQ] = useState('');
  const [hovered, setHovered] = useState<{ p: Province; x: number; y: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<[number, number]>([0, 0]);
  const dragRef = useRef<{ active: boolean; lx: number; ly: number; moved: boolean }>({ active: false, lx: 0, ly: 0, moved: false });

  useEffect(() => {
    if (selected) visitProvince(selected.id);
  }, [selected, visitProvince]);

  const selectProvince = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) {
      next.set('p', id);
      visitProvince(id);
    } else {
      next.delete('p');
    }
    setParams(next, { replace: true });
  };

  // Precompute Equal Earth copperplate map paths once
  const geo = useMemo(() => {
    const sphere = { type: 'Sphere' } as const;
    const projection = geoEqualEarth().fitExtent(
      [
        [18, 16],
        [W - 18, H - 16],
      ],
      sphere,
    );
    const path = geoPath(projection);
    const topoLand = landTopo as unknown as Parameters<typeof feature>[0] & { objects: { land: Parameters<typeof feature>[1] } };
    const topoCountries = countriesTopo as unknown as Parameters<typeof mesh>[0] & { objects: { countries: Parameters<typeof mesh>[1] } };

    const landGeo = feature(topoLand, topoLand.objects.land);
    const bordersGeo = mesh(topoCountries, topoCountries.objects.countries, (a, b) => a !== b);

    const points = PROVINCES.map((p) => {
      const xy = projection([p.lon, p.lat]) || [W / 2, H / 2];
      return { p, x: xy[0], y: xy[1] };
    });

    return {
      sphereD: path(sphere) || '',
      graticuleD: path(geoGraticule10()) || '',
      landD: path(landGeo) || '',
      bordersD: path(bordersGeo) || '',
      points,
    };
  }, []);

  // Exploration status per province: has owned specimen OR visited
  const provinceStats = useMemo(() => {
    const map = new Map<string, { total: number; ownedCount: number; explored: boolean }>();
    for (const p of PROVINCES) {
      const specs = specimensInProvince(p.id);
      const ownedCount = specs.filter((s) => !!owned[s.id]).length;
      map.set(p.id, {
        total: specs.length,
        ownedCount,
        explored: ownedCount > 0 || visited.includes(p.id),
      });
    }
    return map;
  }, [owned, visited]);

  const filteredProvinces = useMemo(() => {
    const term = q.trim().toLowerCase();
    return PROVINCES.filter((p) => {
      if (regimeFilter && p.regime !== regimeFilter) return false;
      if (!term) return true;
      return `${p.id} ${p.nameZh} ${p.nameEn} ${p.depZh} ${p.depEn} ${p.tectZh} ${p.minerZh}`.toLowerCase().includes(term);
    });
  }, [regimeFilter, q]);

  const filteredIds = useMemo(() => new Set(filteredProvinces.map((p) => p.id)), [filteredProvinces]);
  const exploredTotal = PROVINCES.filter((p) => provinceStats.get(p.id)?.explored).length;

  const clampPan = (nx: number, ny: number, z: number): [number, number] => {
    const maxX = ((z - 1) * W) / 2;
    const maxY = ((z - 1) * H) / 2;
    return [Math.max(-maxX, Math.min(maxX, nx)), Math.max(-maxY, Math.min(maxY, ny))];
  };

  const adjustZoom = (factor: number) => {
    setZoom((z) => {
      const nz = Math.max(1, Math.min(3.5, +(z * factor).toFixed(2)));
      setPan(([px, py]) => clampPan(px * (nz / z), py * (nz / z), nz));
      return nz;
    });
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10">
      {/* Header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-2">Global Metallogenic Atlas · {tx('全球四十成矿区带', '40 Metallogenic Provinces')}</div>
          <h1 className="h-display text-[36px] sm:text-[48px]">{tx('成矿图志', 'Metallogenic Atlas')}</h1>
        </div>
        <div className="flex items-center gap-4 text-[13px]">
          <span className="text-ink-3">
            {tx('已踏勘区带', 'Provinces explored')}{' '}
            <span className="num ml-1 text-[16px] text-ink">
              {exploredTotal} / {PROVINCES.length}
            </span>
          </span>
        </div>
      </header>

      {/* Six Tectonic Regime Chips with Progress Rings */}
      <div className="scroll-x -mx-4 mb-6 px-4 sm:mx-0 sm:px-0">
        <div className="flex items-center gap-2.5">
          <button
            className="chip h-10 px-3.5"
            aria-pressed={regimeFilter === null}
            onClick={() => setRegimeFilter(null)}
          >
            <span>{tx('全部体制', 'All Regimes')}</span>
            <span className="num text-[11.5px] text-ink-3">{PROVINCES.length}</span>
          </button>
          {REGIMES.map((r) => {
            const style = REGIME_STYLE[r.id];
            const inRegime = PROVINCES.filter((p) => p.regime === r.id);
            const done = inRegime.filter((p) => provinceStats.get(p.id)?.explored).length;
            const pct = inRegime.length ? done / inRegime.length : 0;
            const circ = 2 * Math.PI * 7;
            return (
              <button
                key={r.id}
                onClick={() => setRegimeFilter(regimeFilter === r.id ? null : r.id)}
                aria-pressed={regimeFilter === r.id}
                className="chip h-10 gap-2.5 px-3.5"
              >
                <span className="relative grid h-5 w-5 place-items-center">
                  <svg width="20" height="20" viewBox="0 0 20 20" className="-rotate-90" aria-hidden>
                    <circle cx="10" cy="10" r="7" fill="none" stroke="var(--hairline-2)" strokeWidth="1.5" />
                    <circle
                      cx="10"
                      cy="10"
                      r="7"
                      fill="none"
                      stroke={style.color}
                      strokeWidth="1.8"
                      strokeDasharray={circ}
                      strokeDashoffset={circ * (1 - pct)}
                    />
                  </svg>
                  <span className="absolute">
                    <RegimeGlyph glyph={style.glyph} color={style.color} size={8} />
                  </span>
                </span>
                <span>{pick(lang, r.zh.split(' / ')[0], r.en.split(',')[0])}</span>
                <span className="num text-[11px] text-ink-3">
                  {done}/{inRegime.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Map + Desktop Side Dossier */}
      <div className="grid gap-6 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_430px]">
        {/* Copperplate Equal-Earth Map */}
        <section className="panel relative overflow-hidden p-3 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1 text-[12px] text-ink-3">
            <span className="eyebrow">Equal-Earth Projection · 110m Stipple Engraving</span>
            <div className="flex items-center gap-1">
              <button className="icon-btn h-8 w-8" onClick={() => adjustZoom(1 / 1.35)} disabled={zoom <= 1} aria-label={tx('缩小地图', 'Zoom out')}>
                <Icon name="minus" size={15} />
              </button>
              <span className="num w-12 text-center text-[11.5px]">{Math.round(zoom * 100)}%</span>
              <button className="icon-btn h-8 w-8" onClick={() => adjustZoom(1.35)} disabled={zoom >= 3.5} aria-label={tx('放大地图', 'Zoom in')}>
                <Icon name="plus" size={15} />
              </button>
              {zoom > 1 && (
                <button
                  className="icon-btn h-8 w-8"
                  onClick={() => {
                    setZoom(1);
                    setPan([0, 0]);
                  }}
                  aria-label={tx('复位视野', 'Reset view')}
                >
                  <Icon name="reset" size={14} />
                </button>
              )}
            </div>
          </div>

          <div
            className="relative aspect-[2/1] w-full overflow-hidden rounded-xl border border-line bg-[var(--bg-2)] select-none"
            style={{ cursor: zoom > 1 ? 'grab' : 'default', touchAction: zoom > 1 ? 'none' : 'pan-y' }}
            onPointerDown={(e) => {
              if (zoom <= 1) return;
              dragRef.current = { active: true, lx: e.clientX, ly: e.clientY, moved: false };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active || zoom <= 1) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const dx = ((e.clientX - dragRef.current.lx) / rect.width) * W;
              const dy = ((e.clientY - dragRef.current.ly) / rect.height) * H;
              if (Math.hypot(dx, dy) > 2) dragRef.current.moved = true;
              dragRef.current.lx = e.clientX;
              dragRef.current.ly = e.clientY;
              setPan(([px, py]) => clampPan(px + dx, py + dy, zoom));
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
            }}
            onPointerLeave={() => {
              dragRef.current.active = false;
              setHovered(null);
            }}
          >
            <svg viewBox={`0 0 ${W} ${H}`} className="block h-full w-full" role="img" aria-label={tx('全球成矿带地图', 'Global metallogenic map')}>
              <defs>
                {/* Copperplate stipple dot pattern for landmasses */}
                <pattern id="litho-stipple" width="5" height="5" patternUnits="userSpaceOnUse">
                  <circle cx="1.5" cy="1.5" r="0.65" fill="var(--ink-3)" opacity="0.38" />
                </pattern>
              </defs>

              <g transform={`translate(${W / 2 + pan[0]} ${H / 2 + pan[1]}) scale(${zoom}) translate(${-W / 2} ${-H / 2})`}>
                {/* Ocean sphere & 10-degree graticule */}
                <path d={geo.sphereD} fill="var(--bg)" stroke="var(--hairline-2)" strokeWidth={1 / zoom} />
                <path d={geo.graticuleD} fill="none" stroke="var(--hairline)" strokeWidth={0.65 / zoom} strokeDasharray="2 2.5" />

                {/* Landmasses with stipple texture & engraved coastline */}
                <path d={geo.landD} fill="var(--surface-2)" />
                <path d={geo.landD} fill="url(#litho-stipple)" />
                <path d={geo.bordersD} fill="none" stroke="var(--hairline)" strokeWidth={0.55 / zoom} />
                <path d={geo.landD} fill="none" stroke="var(--ink-3)" strokeOpacity="0.48" strokeWidth={0.85 / zoom} />

                {/* 40 Metallogenic Province Markers */}
                {geo.points.map(({ p, x, y }) => {
                  const visible = filteredIds.has(p.id);
                  const isSel = selected?.id === p.id;
                  const st = provinceStats.get(p.id)!;
                  const rs = REGIME_STYLE[p.regime];
                  const inv = 1 / Math.sqrt(zoom);

                  return (
                    <g
                      key={p.id}
                      transform={`translate(${x} ${y}) scale(${inv})`}
                      style={{ opacity: visible ? 1 : 0.14, cursor: 'pointer', transition: 'opacity .25s' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (dragRef.current.moved) return;
                        selectProvince(p.id);
                      }}
                      onMouseEnter={() => canHover && setHovered({ p, x, y })}
                      onMouseLeave={() => canHover && setHovered((h) => (h?.p.id === p.id ? null : h))}
                    >
                      {/* Large invisible touch hit-area */}
                      <circle r="13" fill="transparent" />
                      {isSel && (
                        <>
                          <circle r="12" fill="none" stroke="var(--brass)" strokeWidth="1.2" opacity="0.85" />
                          <circle r="17" fill="none" stroke="var(--brass)" strokeWidth="0.7" strokeDasharray="2 2" opacity="0.6" />
                        </>
                      )}
                      <SvgRegimeMarker glyph={rs.glyph} color={rs.color} filled={st.explored || isSel} active={isSel} />
                      {isSel && (
                        <text
                          y="-14"
                          textAnchor="middle"
                          fill="var(--ink)"
                          fontSize="10.5"
                          fontFamily="var(--font-mono)"
                          fontWeight="600"
                          style={{ paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 3 }}
                        >
                          #{p.id}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Hover placard (desktop) */}
            {hovered && (
              <div
                className="pointer-events-none absolute z-20 max-w-[260px] rounded-xl border border-line bg-[color-mix(in_oklab,var(--surface)_92%,transparent)] px-3.5 py-2.5 text-[12px] shadow-xl backdrop-blur-md"
                style={{
                  left: `${Math.min(74, Math.max(4, (hovered.x / W) * 100))}%`,
                  top: `${Math.min(76, Math.max(6, (hovered.y / H) * 100))}%`,
                  transform: 'translate(10px, -50%)',
                }}
              >
                <div className="flex items-center gap-2">
                  <RegimeGlyph glyph={REGIME_STYLE[hovered.p.regime].glyph} color={REGIME_STYLE[hovered.p.regime].color} size={10} />
                  <span className="num text-[11px] text-ink-3">PROVINCE #{hovered.p.id}</span>
                </div>
                <div className="mt-1 font-display text-[14.5px] leading-snug text-ink">{pick(lang, hovered.p.nameZh, hovered.p.nameEn)}</div>
                <div className="mt-0.5 truncate text-[11px] text-ink-3">{pick(lang, hovered.p.depZh, hovered.p.depEn)}</div>
              </div>
            )}
          </div>

          {/* Legend footer */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1 text-[11.5px] text-ink-3">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--brass)]" />
                {tx('实心符号：已收录标本或已踏勘', 'Filled glyph: explored or specimen owned')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--ink-3)]" />
                {tx('空心符号：待探索成矿带', 'Hollow glyph: unexplored province')}
              </span>
            </div>
            <span className="num">LON / LAT WGS84</span>
          </div>
        </section>

        {/* Desktop Side Panel */}
        {desktop && (
          <aside className="panel flex max-h-[640px] flex-col overflow-hidden">
            {selected ? (
              <div className="min-h-0 flex-1 overflow-y-auto p-6">
                <ProvinceDetail p={selected} onClose={() => selectProvince(null)} />
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <Icon name="atlas" size={30} className="text-brass" />
                <h2 className="mt-3 font-display text-[21px]">{tx('选择一处成矿区带', 'Select a Metallogenic Province')}</h2>
                <p className="prose-soft mt-2 max-w-[30ch] text-[13.5px]">
                  {tx('点击地图上的几何构造符号，或从下方目录检视构造背景、岩石组合、矿相特征与产地标本。', 'Click any geometric regime marker on the map or pick from the index below to inspect its tectonic setting and specimens.')}
                </p>
                <button className="btn btn-sm mt-5" onClick={() => selectProvince(PROVINCES[0].id)}>
                  {tx('从 #01 华北克拉通开始', 'Start at #01 North China Craton')}
                </button>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Directory Index of all 40 Provinces */}
      <section className="mt-10">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="eyebrow mb-1">Gazetteer · {tx('区带名录', 'Province Index')}</div>
            <h2 className="h-display text-[26px]">
              {tx('全球成矿区带总表', 'Directory of Provinces')}{' '}
              <span className="num text-[14px] text-ink-3">({filteredProvinces.length})</span>
            </h2>
          </div>
          <div className="relative w-full sm:w-[300px]">
            <Icon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tx('检索成矿带、矿床或矿物…', 'Filter province, deposit, mineral…')}
              className="input h-10 pl-10 text-[13.5px]"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProvinces.map((p) => {
            const rs = REGIME_STYLE[p.regime];
            const st = provinceStats.get(p.id)!;
            const active = selected?.id === p.id;
            return (
              <button
                key={p.id}
                onClick={() => selectProvince(p.id)}
                className={`panel flex flex-col justify-between p-4 text-left transition-colors ${
                  active ? 'border-[var(--brass)] bg-[color-mix(in_oklab,var(--brass)_8%,var(--surface))]' : 'hover:border-[var(--hairline-2)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <RegimeGlyph glyph={rs.glyph} color={rs.color} size={11} filled={st.explored} />
                      <span className="num text-[11.5px] text-ink-3">#{p.id}</span>
                    </span>
                    <span className="num text-[11px] text-ink-3">
                      {p.lat >= 0 ? `${p.lat}°N` : `${-p.lat}°S`}, {p.lon >= 0 ? `${p.lon}°E` : `${-p.lon}°W`}
                    </span>
                  </div>
                  <div className="mt-2 font-display text-[16.5px] leading-snug">{pick(lang, p.nameZh, p.nameEn)}</div>
                  <div className="mt-1 line-clamp-2 text-[12px] text-ink-3">{pick(lang, p.depZh, p.depEn)}</div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11.5px]">
                  <span className="text-ink-3">{pick(lang, REGIME_BY_ID.get(p.regime)!.zh.split(' / ')[0], REGIME_BY_ID.get(p.regime)!.en.split(',')[0])}</span>
                  <span className={`num ${st.ownedCount === st.total && st.total > 0 ? 'text-brass' : 'text-ink-2'}`}>
                    {tx('标本', 'Spec.')} {st.ownedCount}/{st.total}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Mobile / Tablet Bottom Sheet for Selected Province */}
      {!desktop && (
        <Sheet open={!!selected} onClose={() => selectProvince(null)} label={tx('成矿带详情', 'Province dossier')}>
          {selected && (
            <div className="p-5 sm:p-7">
              <ProvinceDetail p={selected} />
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}

function SvgRegimeMarker({ glyph, color, filled, active }: { glyph: string; color: string; filled: boolean; active: boolean }) {
  const fill = filled ? color : 'var(--bg)';
  const stroke = active ? 'var(--ink)' : color;
  const sw = active ? 1.6 : 1.35;
  switch (glyph) {
    case 'square':
      return <rect x="-4.4" y="-4.4" width="8.8" height="8.8" fill={fill} stroke={stroke} strokeWidth={sw} />;
    case 'triangle':
      return <path d="M0 -5.4 L5.2 4.2 L-5.2 4.2 Z" fill={fill} stroke={stroke} strokeWidth={sw} />;
    case 'diamond':
      return <path d="M0 -5.6 L5.6 0 L0 5.6 L-5.6 0 Z" fill={fill} stroke={stroke} strokeWidth={sw} />;
    case 'hexagon':
      return <path d="M-2.8 -4.8 H2.8 L5.5 0 L2.8 4.8 H-2.8 L-5.5 0 Z" fill={fill} stroke={stroke} strokeWidth={sw} />;
    case 'ring':
      return (
        <>
          <circle r="4.8" fill="var(--bg)" stroke={stroke} strokeWidth={sw} />
          {filled && <circle r="2.1" fill={color} />}
        </>
      );
    default:
      return <circle r="4.7" fill={fill} stroke={stroke} strokeWidth={sw} />;
  }
}

function ProvinceDetail({ p, onClose }: { p: Province; onClose?: () => void }) {
  const tx = useTx();
  const lang = useLang();
  const openDossier = useOpenDossier();
  const unlocked = useUnlocked();
  const owned = useGame((s) => s.owned);
  const regime = REGIME_BY_ID.get(p.regime)!;
  const rs = REGIME_STYLE[p.regime];
  const specs = specimensInProvince(p.id);

  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <div className="eyebrow flex items-center gap-2">
          <RegimeGlyph glyph={rs.glyph} color={rs.color} size={11} />
          <span className="num">PROVINCE #{p.id}</span>
          <span>·</span>
          <span className="num">
            {p.lat >= 0 ? `${p.lat}°N` : `${-p.lat}°S`} {p.lon >= 0 ? `${p.lon}°E` : `${-p.lon}°W`}
          </span>
        </div>
        {onClose && (
          <button className="icon-btn -mr-2 -mt-2 h-8 w-8" onClick={onClose} aria-label={tx('关闭', 'Close')}>
            <Icon name="close" size={16} />
          </button>
        )}
      </div>

      <h2 className="h-display mt-2 text-[24px] sm:text-[26px]">{pick(lang, p.nameZh, p.nameEn)}</h2>
      <p className="label-serif mt-1 text-[14px]">{lang === 'zh' ? p.nameEn : p.nameZh}</p>

      <div className="mt-5 border-t border-line pt-2">
        <DataRow k={tx('成矿体制', 'Regime')} v={pick(lang, regime.zh, regime.en)} />
        <DataRow k={tx('大地构造', 'Tectonics')} v={pick(lang, p.tectZh, p.tectEn)} />
        <DataRow k={tx('赋矿岩石', 'Host rocks')} v={pick(lang, p.petroZh, p.petroEn)} />
        <DataRow k={tx('特征矿物', 'Mineralogy')} v={pick(lang, p.minerZh, p.minerEn)} />
        <DataRow k={tx('矿相特征', 'Ore microscopy')} v={pick(lang, p.oreMicZh, p.oreMicEn)} />
        <DataRow k={tx('代表矿床', 'Key deposits')} v={pick(lang, p.depZh, p.depEn)} />
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <div className="eyebrow mb-3 flex items-center justify-between">
          <span>{tx('产地代表标本', 'Provincial Specimens')}</span>
          <span className="num">
            {specs.filter((s) => owned[s.id]).length} / {specs.length}
          </span>
        </div>
        <div className="space-y-2.5">
          {specs.map((s) => {
            const vis = unlocked(s.id);
            return (
              <button
                key={s.id}
                onClick={() => openDossier(s.id)}
                className="group flex w-full items-center gap-3 rounded-xl border border-line bg-[var(--surface-2)] p-2.5 text-left transition-colors hover:border-[var(--brass)]"
              >
                <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg">
                  <Img src={asset(s.images.thumb)} alt={vis ? s.nameZh : ''} className="h-full w-full" silhouette={!vis} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="num text-[11px] text-ink-3">№ {pad3(s.no)}</span>
                    <Seal r={s.rarity} />
                    {owned[s.id] > 0 && <span className="text-[10.5px] text-brass">{tx('已收录', 'Owned')}</span>}
                  </div>
                  <div className="mt-0.5 truncate font-display text-[14.5px]">
                    {vis ? pick(lang, s.nameZh, s.nameEn) : tx('未收录标本', 'Uncatalogued specimen')}
                  </div>
                  {vis && <div className="num truncate text-[11px] text-ink-3">{formatAgeRange(s.ageMa)} · {s.formula}</div>}
                </div>
                <Icon name="chevronRight" size={16} className="text-ink-3 transition-transform group-hover:translate-x-0.5" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
