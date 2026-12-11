import { useMemo, useState, useDeferredValue } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { PROVINCE_BY_ID, REGIMES, REGIME_STYLE, SPECIMENS, STUDY, VOLUMES, RARITIES, RARITY_RANK } from '@/data';
import type { Kind, Rarity, RegimeId, Specimen, StudyEntry, VolumeId } from '@/data/types';
import { Img, Seal, Gauge } from '@/components/ui';
import { Icon, RegimeGlyph } from '@/components/Icon';
import { kindLabel } from '@/components/SpecimenCard';
import { asset, midAge, pad3, pick } from '@/lib/format';
import { search } from '@/lib/search';
import { interferenceColor, retardationOf, toCss } from '@/lib/optics';
import { microParams } from '@/features/micro/params';
import { useLang, useTx } from '@/lib/hooks';
import { useOpenDossier } from '@/lib/nav';
import { useGame, useSettings } from '@/store';

type Owned = 'all' | 'owned' | 'missing';
type Sort = 'no' | 'rarity' | 'age';

export function Catalogue() {
  const tx = useTx();
  const [params, setParams] = useSearchParams();
  const vol = (params.get('v') as VolumeId) || 'world';
  const setVol = (v: VolumeId) => { const n = new URLSearchParams(params); n.set('v', v); setParams(n, { replace: true }); };

  return (
    <div className="mx-auto max-w-[1600px] px-4 pt-8 sm:px-6 lg:px-10 lg:pt-12">
      <header className="mb-8 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <div className="eyebrow mb-3">Catalogue · {tx('典藏总目', 'The collection')}</div>
          <h1 className="h-display text-[40px] sm:text-[56px]">{tx('典藏', 'Catalogue')}</h1>
        </div>
        <div className="scroll-x scroll-fade-x -mx-4 min-w-0 max-w-full px-4 sm:mx-0 sm:px-0">
          <div className="flex gap-2">
            {VOLUMES.map((v, i) => (
              <button key={v.id} onClick={() => setVol(v.id)} aria-pressed={vol === v.id}
                className={`min-w-[200px] rounded-2xl border px-4 py-3 text-left transition-all ${vol === v.id ? 'border-[var(--brass)] bg-[color-mix(in_oklab,var(--brass)_8%,transparent)]' : 'border-line hover:border-[var(--hairline-2)]'}`}>
                <div className="flex items-center justify-between"><span className="num text-[11px] text-ink-3">VOL. {['I', 'II', 'III'][i]}</span><span className="num text-[11px] text-ink-3">{v.count}</span></div>
                <div className="mt-1 font-display text-[16px] leading-snug">{tx(v.zh, v.en)}</div>
                <div className="mt-0.5 text-[11.5px] text-ink-3">{tx(v.noteZh, v.noteEn)}</div>
              </button>
            ))}
          </div>
        </div>
      </header>
      {vol === 'world' ? <WorldVolume /> : <StudyVolume vol={vol} />}
    </div>
  );
}

function FilterInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative w-full sm:w-[320px]">
      <Icon name="filter" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
      <input className="input pl-10" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {value && <button className="icon-btn absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2" onClick={() => onChange('')} aria-label="clear"><Icon name="close" size={14} /></button>}
    </div>
  );
}

function WorldVolume() {
  const tx = useTx();
  const lang = useLang();
  const owned = useGame((s) => s.owned);
  const study = useSettings((s) => s.studyMode);
  const open = useOpenDossier();
  const [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [rar, setRar] = useState<Rarity[]>([]);
  const [regime, setRegime] = useState<RegimeId | null>(null);
  const [own, setOwn] = useState<Owned>('all');
  const [sort, setSort] = useState<Sort>('no');
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const list = useMemo(() => {
    let l: Specimen[] = SPECIMENS;
    if (dq.trim()) {
      const ids = new Set(search(dq, { types: ['specimen'], limit: 200 }).map((h) => h.id));
      l = l.filter((s) => ids.has(s.id));
    }
    if (kinds.length) l = l.filter((s) => kinds.includes(s.kind));
    if (rar.length) l = l.filter((s) => rar.includes(s.rarity));
    if (regime) l = l.filter((s) => PROVINCE_BY_ID.get(s.province)?.regime === regime);
    if (own === 'owned') l = l.filter((s) => owned[s.id]);
    if (own === 'missing') l = l.filter((s) => !owned[s.id]);
    const sorted = [...l];
    if (sort === 'rarity') sorted.sort((a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || a.no - b.no);
    if (sort === 'age') sorted.sort((a, b) => midAge(b) - midAge(a));
    return sorted;
  }, [dq, kinds, rar, regime, own, sort, owned]);

  const collected = SPECIMENS.filter((s) => owned[s.id]).length;

  return (
    <>
      <div className="mb-6 grid gap-5 md:grid-cols-[1fr_280px] md:items-end">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <FilterInput value={q} onChange={setQ} placeholder={tx('筛选：名称 / 化学式 / 产地 / 内反射…', 'Filter: name, formula, locality, optics…')} />
          <div className="segmented self-start">
            {(['all', 'owned', 'missing'] as Owned[]).map((o) => (
              <button key={o} aria-pressed={own === o} onClick={() => setOwn(o)}>{{ all: tx('全部', 'All'), owned: tx('已收藏', 'Owned'), missing: tx('未收藏', 'Missing') }[o]}</button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 flex justify-between text-[12px]"><span className="text-ink-3">{tx('收录进度', 'Catalogued')}</span><span className="num">{collected} / {SPECIMENS.length}</span></div>
          <Gauge value={collected} max={SPECIMENS.length} ticks={10} />
        </div>
      </div>

      <div className="scroll-x scroll-fade-x -mx-4 mb-3 px-4 sm:mx-0 sm:px-0">
        <div className="flex items-center gap-2 pr-6 sm:pr-0">
          {(['ore', 'mineral', 'rock', 'tectonic'] as Kind[]).map((k) => (
            <button key={k} className="chip" aria-pressed={kinds.includes(k)} onClick={() => setKinds(toggle(kinds, k))}>{kindLabel(k, lang)}</button>
          ))}
          <span className="mx-1 h-5 w-px bg-[var(--hairline)]" />
          {RARITIES.map((r) => (
            <button key={r} className="chip px-2" aria-pressed={rar.includes(r)} onClick={() => setRar(toggle(rar, r))} aria-label={r}><Seal r={r} /></button>
          ))}
        </div>
      </div>
      <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="scroll-x scroll-fade-x -mx-4 px-4 sm:mx-0 sm:min-w-0 sm:flex-1 sm:px-0">
          <div className="flex items-center gap-2 pr-6 sm:pr-0">
            {REGIMES.map((r) => (
              <button key={r.id} className="chip" aria-pressed={regime === r.id} onClick={() => setRegime(regime === r.id ? null : r.id)}>
                <RegimeGlyph glyph={REGIME_STYLE[r.id].glyph} color={REGIME_STYLE[r.id].color} size={10} />{pick(lang, r.zh.split(' / ')[0], r.en.split(',')[0])}
              </button>
            ))}
          </div>
        </div>
        <label className="flex shrink-0 items-center justify-between gap-2 whitespace-nowrap text-[12.5px] text-ink-3 sm:justify-end">
          <span>{tx('排序', 'Sort')}</span>
          <select className="input h-9 w-auto rounded-full px-3 text-[12.5px]" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="no">{tx('编号', 'Number')}</option>
            <option value="rarity">{tx('稀缺度', 'Rarity')}</option>
            <option value="age">{tx('地质年代（古→新）', 'Age (old → young)')}</option>
          </select>
        </label>
      </div>

      <div className="mb-4 text-[12.5px] text-ink-3"><span className="num">{list.length}</span> {tx('件标本', 'specimens')}{study && <span className="ml-2 text-brass">· {tx('研习直查已开启', 'Study Mode on')}</span>}</div>
      <motion.div layout className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] sm:gap-x-6 sm:gap-y-10">
        <AnimatePresence mode="popLayout">
          {list.map((s) => {
            const unlocked = study || !!owned[s.id];
            return (
              <motion.button layout key={s.id} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.3, ease: [0.2, 0.7, 0.1, 1] }}
                onClick={() => open(s.id)} className="group block text-left">
                <div className="relative overflow-hidden rounded-[10px]" style={{ boxShadow: '0 0 0 1px var(--hairline)' }}>
                  <Img src={asset(s.images.thumb)} alt={unlocked ? s.nameZh : ''} className="aspect-[16/9] w-full transition-transform duration-700 group-hover:scale-[1.04]" silhouette={!unlocked} />
                  {!unlocked && <div className="absolute inset-0 grid place-items-center"><Icon name="lock" size={18} className="text-ink-3" /></div>}
                  {owned[s.id] > 1 && <span className="num absolute right-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] text-white/85 backdrop-blur">×{owned[s.id]}</span>}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <span className="num text-[11px] text-ink-3">№ {pad3(s.no)}</span>
                  <Seal r={s.rarity} />
                  <span className="truncate text-[11px] text-ink-3">{kindLabel(s.kind, lang)}</span>
                </div>
                <div className={`mt-1.5 font-display text-[15.5px] leading-snug ${unlocked ? '' : 'text-ink-3'} line-clamp-2`}>{unlocked ? pick(lang, s.nameZh, s.nameEn) : tx('未收录标本', 'Uncatalogued specimen')}</div>
                {unlocked && <div className="num mt-1 truncate text-[11.5px] text-ink-3">{s.formula}</div>}
              </motion.button>
            );
          })}
        </AnimatePresence>
      </motion.div>
      {!list.length && <Empty />}
    </>
  );
}

function Empty() {
  const tx = useTx();
  return <div className="py-24 text-center text-ink-3"><Icon name="search" size={28} className="mx-auto mb-3" />{tx('没有匹配的标本，换个关键词试试。', 'No matches. Try another keyword.')}</div>;
}

/** Interference / reflectance swatch: computed colour disc (no WebGL needed for grids). */
export function Swatch({ e, size = 44 }: { e: StudyEntry | Specimen; size?: number }) {
  const g = retardationOf(e);
  const mp = microParams(e);
  const bg = mp.reflected
    ? `radial-gradient(circle at 35% 30%, ${mp.colors[1]}, ${mp.colors[3]} 60%, ${mp.colors[0]})`
    : g != null && g > 0
      ? `conic-gradient(from 0deg, ${toCss(interferenceColor(g))}, #111 25%, ${toCss(interferenceColor(g))} 25%, #111 50%, ${toCss(interferenceColor(g))} 50%, #111 75%, ${toCss(interferenceColor(g))} 75%, #111)`
      : 'radial-gradient(circle, #222, #000)';
  return <span className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: bg, boxShadow: '0 0 0 1px var(--hairline-2), inset 0 0 8px rgba(0,0,0,.4)', filter: mp.reflected ? undefined : 'blur(0.2px)' }} aria-hidden />;
}

function StudyVolume({ vol }: { vol: VolumeId }) {
  const tx = useTx();
  const open = useOpenDossier();
  const [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  const [batch, setBatch] = useState<string | null>(null);
  const [sub, setSub] = useState<string | null>(null);
  const subs = vol === 'ug-minerals'
    ? [['mineral', '透明造岩矿物', 'Transparent'], ['ore', '金属矿石矿物', 'Opaque ores']]
    : [['igneous', '岩浆岩', 'Igneous'], ['sedimentary', '沉积岩', 'Sedimentary'], ['metamorphic', '变质岩', 'Metamorphic']];

  const list = useMemo(() => {
    let l = STUDY.filter((s) => s.volume === vol);
    if (dq.trim()) { const ids = new Set(search(dq, { types: ['study'], limit: 300 }).map((h) => h.id)); l = l.filter((s) => ids.has(s.id)); }
    if (batch) l = l.filter((s) => s.batch === batch);
    if (sub) l = l.filter((s) => (vol === 'ug-minerals' ? s.kind === sub : s.rockClass === sub));
    return l;
  }, [vol, dq, batch, sub]);

  return (
    <>
      <div className="panel mb-6 flex flex-wrap items-center gap-4 p-4 text-[13px] sm:p-5">
        <Icon name="book" size={20} className="text-brass" />
        <span className="flex-1 text-ink-2">{tx('研习卷无需抽卡解锁，按本科岩矿鉴定实验课分 S1 / S2 / S3 三批组织；薄片图为基于真实双折射率的程序化模拟。', 'Study volumes are always open — organised by undergraduate lab batches S1–S3. Thin sections are procedurally simulated from real birefringence.')}</span>
      </div>
      <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-center">
        <FilterInput value={q} onChange={setQ} placeholder={tx('筛选：石英 / 聚片双晶 / 高级白…', 'Filter: quartz, twinning, high-order…')} />
        <div className="scroll-x scroll-fade-x -mx-4 min-w-0 max-w-full px-4 sm:mx-0 sm:px-0">
          <div className="flex items-center gap-2">
            {['S1', 'S2', 'S3'].map((b) => <button key={b} className="chip num" aria-pressed={batch === b} onClick={() => setBatch(batch === b ? null : b)}>{b}</button>)}
            <span className="mx-1 h-5 w-px bg-[var(--hairline)]" />
            {subs.map(([id, zh, en]) => <button key={id} className="chip" aria-pressed={sub === id} onClick={() => setSub(sub === id ? null : id)}>{tx(zh, en)}</button>)}
          </div>
        </div>
      </div>
      <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-[var(--hairline)] sm:grid-cols-2 xl:grid-cols-3">
        {list.map((e) => (
          <button key={e.id} onClick={() => open(e.id)} className="group flex items-start gap-4 bg-[var(--bg)] p-4 text-left transition-colors hover:bg-[var(--surface)] sm:p-5">
            <Swatch e={e} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2"><span className="num text-[11px] text-ink-3">{e.code}</span><span className="seal">{e.batch}</span></div>
              <div className="mt-1 font-display text-[16px] leading-snug">{e.nameZh}</div>
              {e.nameEn && <div className="label-serif truncate text-[12.5px]">{e.nameEn}</div>}
              <div className="mt-1.5 line-clamp-2 text-[12.5px] text-ink-3">{e.formula ? <span className="num text-ink-2">{e.formula} · </span> : null}{e.key}</div>
            </div>
            <Icon name="chevronRight" size={16} className="mt-1 text-ink-3 transition-transform group-hover:translate-x-0.5" />
          </button>
        ))}
      </div>
      {!list.length && <Empty />}
    </>
  );
}
