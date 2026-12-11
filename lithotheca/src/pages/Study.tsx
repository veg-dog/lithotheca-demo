import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { getEntry, PAIRS, SPECIMENS, STUDY, STUDY_BY_CODE, STUDY_RULES } from '@/data';
import { isSpecimen, type AnyEntry } from '@/data/types';
import { Icon } from '@/components/Icon';
import { Img, Seal, SectionHead } from '@/components/ui';
import { MichelLevy } from '@/components/Science';
import { ProceduralMicro, isReflected } from '@/features/micro/ProceduralMicro';
import type { MicroMode } from '@/features/micro/params';
import { Swatch } from '@/pages/Catalogue';
import { asset, entryHardness, pick } from '@/lib/format';
import { retardationOf } from '@/lib/optics';
import { search } from '@/lib/search';
import { useLang, useTx } from '@/lib/hooks';
import { useOpenDossier } from '@/lib/nav';
import { dueErrors, useGame, useSettings, useUnlocked } from '@/store';

type Tab = 'compare' | 'quiz' | 'review';

export default function Study() {
  const tx = useTx();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'compare';
  const errors = useGame((s) => s.errors);
  const due = dueErrors(errors).length;
  const setTab = (t: Tab) => { const n = new URLSearchParams(params); n.set('tab', t); setParams(n, { replace: true }); };
  const tabs: [Tab, string, string, string][] = [['compare', 'compare', '对比台', 'Compare'], ['quiz', 'quiz', '盲测', 'Blind test'], ['review', 'book', '错题本', 'Review']];
  return (
    <div className="mx-auto max-w-[1600px] px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-3">Study Room · {tx('研习室', 'Study room')}</div>
          <h1 className="h-display text-[40px] sm:text-[56px]">{tx('研习', 'Study')}</h1>
        </div>
        <div className="segmented">
          {tabs.map(([t, icon, zh, en]) => (
            <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)} className="flex items-center gap-1.5">
              <Icon name={icon} size={15} />{tx(zh, en)}{t === 'review' && due > 0 && <span className="num ml-0.5 rounded-full bg-[var(--signal)] px-1.5 text-[10px] text-white">{due}</span>}
            </button>
          ))}
        </div>
      </header>
      {tab === 'compare' && <Compare />}
      {tab === 'quiz' && <Quiz />}
      {tab === 'review' && <Review />}
    </div>
  );
}

/* ====================================================================== */
/* Compare desk                                                            */
/* ====================================================================== */

interface Row { k: [string, string]; get: (e: AnyEntry, lang: 'zh' | 'en') => string; diag?: boolean }
const ROWS: Row[] = [
  { k: ['化学式', 'Formula'], get: (e) => (isSpecimen(e) ? e.formula : e.formula || '') },
  { k: ['摩氏硬度', 'Mohs'], get: (e) => entryHardness(e), diag: true },
  { k: ['观察方式', 'Mode'], get: (e, l) => (isReflected(e) ? (l === 'zh' ? '反光 RL' : 'Reflected') : l === 'zh' ? '透射 PPL/XPL' : 'Transmitted') },
  { k: ['突起 / 反射率', 'Relief / R%'], get: (e, l) => isSpecimen(e) ? (e.optics.mode === 'transmitted' ? pick(l, e.optics.reliefZh, e.optics.reliefEn) : pick(l, e.optics.reflectance, e.optics.reflectanceEn)) : e.relief || e.reflectance || '', diag: true },
  { k: ['干涉色 / 双反射', 'Interference / bireflectance'], get: (e, l) => isSpecimen(e) ? (e.optics.mode === 'transmitted' ? pick(l, e.optics.interferenceZh, e.optics.interferenceEn) : pick(l, e.optics.bireflectanceZh, e.optics.bireflectanceEn)) : e.interference || e.bireflectance || '', diag: true },
  { k: ['消光 / 非均质', 'Extinction / anisotropism'], get: (e, l) => isSpecimen(e) ? (e.optics.mode === 'transmitted' ? pick(l, e.optics.extinctionZh, e.optics.extinctionEn) : pick(l, e.optics.anisotropismZh, e.optics.anisotropismEn)) : e.extinction || e.anisotropism || '', diag: true },
  { k: ['光性 / 内反射', 'Sign / internal refl.'], get: (e, l) => isSpecimen(e) ? (e.optics.mode === 'transmitted' ? e.optics.opticSign : pick(l, e.optics.internalRefZh, e.optics.internalRefEn)) : e.sign || '', diag: true },
  { k: ['镜下 / 鉴定要点', 'Microscopy / keys'], get: (e, l) => (isSpecimen(e) ? pick(l, e.microNoteZh, e.microNoteEn) : e.key), diag: true },
];

function Compare() {
  const tx = useTx();
  const lang = useLang();
  const [params, setParams] = useSearchParams();
  const unlocked = useUnlocked();
  const ids = ['a', 'b', 'c'].map((k) => params.get(k)).filter((x): x is string => !!x && !!getEntry(x));
  const entries = ids.map((id) => getEntry(id)!);
  const [angle, setAngle] = useState(30);
  const [crossed, setCrossed] = useState(true);
  const [q, setQ] = useState('');
  const setIds = (next: string[]) => {
    const n = new URLSearchParams(params);
    ['a', 'b', 'c'].forEach((k, i) => (next[i] ? n.set(k, next[i]) : n.delete(k)));
    setParams(n, { replace: true });
  };
  const add = (id: string) => { if (!ids.includes(id) && ids.length < 3) setIds([...ids, id]); setQ(''); };
  const remove = (id: string) => setIds(ids.filter((x) => x !== id));
  const hits = useMemo(() => (q.trim() ? search(q, { types: ['specimen', 'study'], limit: 8 }) : []), [q]);

  const pair = entries.length >= 2 ? PAIRS.find((p) => ids.includes(p.a) && ids.includes(p.b)) : undefined;
  const rule = entries.length >= 2 ? STUDY_RULES.find((r) => r.refs.filter((c) => ids.includes(STUDY_BY_CODE.get(c)?.id || '')).length >= 2) : undefined;
  const modeFor = (e: AnyEntry): MicroMode => (isReflected(e) ? (crossed ? 'rlx' : 'rl') : crossed ? 'xpl' : 'ppl');
  const locked = entries.filter((e) => !unlocked(e.id));

  return (
    <div>
      {/* Presets */}
      <div className="mb-6">
        <div className="eyebrow mb-3">{tx('易混组合预设', 'Look-alike presets')}</div>
        <div className="scroll-x -mx-4 px-4 sm:mx-0 sm:px-0">
          <div className="flex gap-2">
            {STUDY_RULES.map((r) => {
              const refs = r.refs.map((c) => STUDY_BY_CODE.get(c)?.id).filter((x): x is string => !!x).slice(0, 3);
              return refs.length >= 2 ? <button key={r.id} className="chip h-auto py-2 text-left" onClick={() => setIds(refs)}><span className="num text-ink-3">{r.id}</span> {r.titleZh.replace(/\s*\([MR]\d+\)/g, '')}</button> : null;
            })}
            {PAIRS.map((p) => <button key={p.id} className="chip h-auto py-2" onClick={() => setIds([p.a, p.b])}>{pick(lang, p.titleZh.split('：')[1] || p.titleZh, p.titleEn.split(':')[1] || p.titleEn)}</button>)}
          </div>
        </div>
      </div>

      {/* Picker */}
      <div className="relative mb-6 max-w-[520px]">
        <Icon name="plus" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
        <input className="input pl-10" value={q} onChange={(e) => setQ(e.target.value)} disabled={ids.length >= 3} placeholder={ids.length >= 3 ? tx('最多并排 3 件', 'Up to 3 side by side') : tx('添加标本：名称 / 化学式 / 编号…', 'Add: name, formula, code…')} />
        {hits.length > 0 && (
          <div className="panel absolute inset-x-0 top-[calc(100%+6px)] z-20 max-h-[320px] overflow-y-auto p-1.5">
            {hits.map((h) => { const e = getEntry(h.id)!; const ok = unlocked(e.id); return (
              <button key={h.id} disabled={!ok} onClick={() => add(h.id)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13.5px] hover:bg-[color-mix(in_oklab,var(--ink)_6%,transparent)] disabled:opacity-40">
                {isSpecimen(e) ? <img src={asset(e.images.thumb)} alt="" className={`h-8 w-12 rounded object-cover ${ok ? '' : 'silhouette'}`} /> : <Swatch e={e} size={28} />}
                <span className="flex-1 truncate">{ok ? pick(lang, e.nameZh, e.nameEn) : tx('未收录（开启研习直查）', 'Locked (enable Study Mode)')}</span>
                {!ok && <Icon name="lock" size={14} />}
              </button>
            ); })}
          </div>
        )}
      </div>

      {!entries.length ? (
        <div className="panel flex flex-col items-center gap-3 p-12 text-center">
          <Icon name="compare" size={30} className="text-brass" />
          <p className="font-display text-[20px]">{tx('把易混标本并排放上对比台', 'Place look-alikes side by side')}</p>
          <p className="prose-soft max-w-[46ch] text-[13.5px]">{tx('选择上方预设，或搜索添加最多 3 件标本。镜下视图将同步旋转同一角度，差异字段以黄铜下划线高亮。', 'Pick a preset or add up to three. Microscope views rotate in sync and differing fields get a brass underline.')}</p>
        </div>
      ) : (
        <>
          {(pair || rule) && (
            <div className="panel mb-6 border-l-2 p-5" style={{ borderLeftColor: 'var(--brass)' }}>
              <div className="eyebrow mb-2">{tx('一句话秒杀口诀', 'Instant diagnostic rule')}</div>
              {pair && <p className="text-[14.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: pick(lang, pair.keyDiffZh, pair.keyDiffEn).replace(/\*\*(.+?)\*\*/g, '<strong style="color:var(--brass-2)">$1</strong>') }} />}
              {!pair && rule && <p className="text-[14.5px] leading-relaxed">{rule.ruleZh}</p>}
            </div>
          )}
          {locked.length > 0 && <LockedNote />}

          {/* Linked stage controls */}
          <div className="mb-5 flex flex-wrap items-center gap-4">
            <div className="segmented">
              <button aria-pressed={!crossed} onClick={() => setCrossed(false)}>{tx('单偏光', 'Plane')}</button>
              <button aria-pressed={crossed} onClick={() => setCrossed(true)}>{tx('正交偏光', 'Crossed')}</button>
            </div>
            <label className="flex min-w-[240px] flex-1 items-center gap-3 text-[12.5px] text-ink-3">
              <span>{tx('联动载物台', 'Linked stage')}</span>
              <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(+e.target.value)} className="flex-1 accent-[var(--brass)]" aria-label={tx('载物台角度', 'Stage angle')} />
              <span className="num w-12 text-right text-ink">{angle}°</span>
            </label>
          </div>

          {/* Mobile stacked field-by-field comparison (<768px): zero awkward horizontal table scrolling */}
          <div className="md:hidden">
            <div className="grid gap-3 pb-4" style={{ gridTemplateColumns: `repeat(${entries.length}, minmax(0, 1fr))` }}>
              {entries.map((e) => (
                <div key={e.id} className="panel relative p-2.5 text-center">
                  <button className="icon-btn absolute right-1 top-1 z-10 h-7 w-7 bg-[var(--surface)]" onClick={() => remove(e.id)} aria-label={tx('移除', 'Remove')}><Icon name="close" size={13} /></button>
                  <div className="mx-auto aspect-square w-full max-w-[110px] overflow-hidden rounded-full bg-black" style={{ boxShadow: '0 0 0 1px var(--hairline-2)' }}>
                    {unlocked(e.id) ? <ProceduralMicro entry={e} mode={modeFor(e)} angle={angle} /> : <div className="grid h-full place-items-center text-ink-3"><Icon name="lock" size={16} /></div>}
                  </div>
                  <div className="mt-2 flex items-center justify-center gap-1.5">{isSpecimen(e) ? <Seal r={e.rarity} /> : <span className="num text-[10.5px] text-ink-3">{e.code}</span>}</div>
                  <div className="mt-1 line-clamp-2 font-display text-[14px] leading-snug">{unlocked(e.id) ? pick(lang, e.nameZh, e.nameEn) : '—'}</div>
                </div>
              ))}
            </div>
            <div className="divide-y divide-[var(--hairline)] border-t border-line">
              {ROWS.map((r) => {
                const vals = entries.map((e) => (unlocked(e.id) ? r.get(e, lang) : '—'));
                const differ = r.diag && new Set(vals.map((v) => v.trim())).size > 1;
                return (
                  <div key={r.k[0]} className="py-3.5">
                    <div className="mb-2 text-[11.5px] font-medium text-ink-3">
                      {tx(r.k[0], r.k[1])}
                      {differ && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[var(--brass)] align-middle" title={tx('存在差异', 'Differs')} />}
                    </div>
                    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${entries.length}, minmax(0, 1fr))` }}>
                      {vals.map((v, i) => (
                        <div key={i} className={`min-w-0 break-words text-[13px] leading-relaxed ${r.k[0] === '化学式' ? 'num' : ''}`}>
                          <span style={differ ? { boxShadow: 'inset 0 -1.5px 0 color-mix(in oklab, var(--brass) 70%, transparent)' } : undefined}>{v || '—'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
              <div className="py-3.5">
                <div className="mb-2 text-[11.5px] font-medium text-ink-3">{tx('干涉色定位', 'Michel-Lévy')}</div>
                <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${entries.length}, minmax(0, 1fr))` }}>
                  {entries.map((e) => (
                    <div key={e.id} className="min-w-0">
                      {retardationOf(e) != null && unlocked(e.id) ? <MichelLevy gamma={retardationOf(e)} compact /> : <span className="text-[12px] text-ink-3">{tx('不透明 · RL', 'Opaque · RL')}</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Tablet & Desktop side-by-side table (>=768px) with sticky field labels */}
          <div className="hidden overflow-x-auto md:block">
            <div className="grid min-w-[640px] gap-x-5" style={{ gridTemplateColumns: `150px repeat(${entries.length}, minmax(0, 1fr))` }}>
              {/* header */}
              <div className="sticky left-0 z-10 bg-[var(--bg)]" />
              {entries.map((e) => (
                <div key={e.id} className="relative pb-4">
                  <button className="icon-btn absolute right-0 top-0 z-10 h-8 w-8 bg-[var(--surface)]" onClick={() => remove(e.id)} aria-label={tx('移除', 'Remove')}><Icon name="close" size={14} /></button>
                  <div className="mx-auto aspect-square w-full max-w-[240px] overflow-hidden rounded-full bg-black" style={{ boxShadow: '0 0 0 1px var(--hairline-2)' }}>
                    {unlocked(e.id) ? <ProceduralMicro entry={e} mode={modeFor(e)} angle={angle} /> : <div className="grid h-full place-items-center text-ink-3"><Icon name="lock" /></div>}
                  </div>
                  {isSpecimen(e) && <Img src={asset(e.images.thumb)} alt="" silhouette={!unlocked(e.id)} className="mt-4 aspect-video w-full rounded-lg" />}
                  <div className="mt-3 flex items-center gap-2">{isSpecimen(e) ? <Seal r={e.rarity} /> : <span className="num text-[11px] text-ink-3">{e.code}</span>}</div>
                  <div className="mt-1 font-display text-[18px] leading-snug">{unlocked(e.id) ? pick(lang, e.nameZh, e.nameEn) : '—'}</div>
                </div>
              ))}
              {/* rows */}
              {ROWS.map((r) => {
                const vals = entries.map((e) => (unlocked(e.id) ? r.get(e, lang) : '—'));
                const differ = r.diag && new Set(vals.map((v) => v.trim())).size > 1;
                return (
                  <div key={r.k[0]} className="contents">
                    <div className="sticky left-0 z-10 border-t border-line bg-[var(--bg)] py-3 pr-2 text-[12.5px] text-ink-3">{tx(r.k[0], r.k[1])}{differ && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[var(--brass)] align-middle" title={tx('存在差异', 'Differs')} />}</div>
                    {vals.map((v, i) => (
                      <div key={i} className={`border-t border-line py-3 text-[13.5px] leading-relaxed ${r.k[0] === '化学式' ? 'num' : ''}`}>
                        <span style={differ ? { boxShadow: 'inset 0 -1.5px 0 color-mix(in oklab, var(--brass) 70%, transparent)' } : undefined}>{v || '—'}</span>
                      </div>
                    ))}
                  </div>
                );
              })}
              <div className="sticky left-0 z-10 border-t border-line bg-[var(--bg)] py-3 text-[12.5px] text-ink-3">{tx('干涉色定位', 'Michel-Lévy')}</div>
              {entries.map((e) => <div key={e.id} className="border-t border-line py-3">{retardationOf(e) != null && unlocked(e.id) ? <MichelLevy gamma={retardationOf(e)} compact /> : <span className="text-[13px] text-ink-3">{tx('不透明 · 反光鉴定', 'Opaque · reflected light')}</span>}</div>)}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function LockedNote() {
  const tx = useTx();
  const toggle = useSettings((s) => s.toggleStudy);
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-line p-3 text-[13px] text-ink-2">
      <Icon name="lock" size={16} />{tx('部分标本尚未收录。', 'Some specimens are locked.')}
      <button className="btn btn-sm" onClick={toggle}><Icon name="microscope" size={15} />{tx('开启研习直查', 'Enable Study Mode')}</button>
    </div>
  );
}

/* ====================================================================== */
/* Blind test                                                              */
/* ====================================================================== */

type Source = 'world' | 'ug';
type Cue = 'hand' | 'micro';

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

function buildQuestion(pool: AnyEntry[], target?: AnyEntry) {
  const t = target ?? pool[Math.floor(Math.random() * pool.length)];
  const universe = isSpecimen(t) ? SPECIMENS : STUDY.filter((s) => s.volume === (t as { volume: string }).volume);
  const partnerId = isSpecimen(t) ? PAIRS.find((p) => p.a === t.id || p.b === t.id) : undefined;
  const partner = partnerId ? getEntry(partnerId.a === t.id ? partnerId.b : partnerId.a) : undefined;
  const sameKind = universe.filter((e) => e.id !== t.id && e.kind === t.kind && e.id !== partner?.id);
  const rest = universe.filter((e) => e.id !== t.id && e.id !== partner?.id);
  const distract = [...(partner ? [partner] : []), ...shuffle(sameKind.length >= 3 ? sameKind : rest)].slice(0, 3);
  return { target: t, options: shuffle([t, ...distract]) };
}

const mask = (s: string) => s.replace(/\[target\]/g, '▢▢').replace(/\[[^\]]+\]/g, '▢▢');

function hintsFor(e: AnyEntry, lang: 'zh' | 'en'): string[] {
  if (isSpecimen(e)) {
    const o = e.optics;
    return [
      `${lang === 'zh' ? '摩氏硬度' : 'Mohs'} ${o.mohs} · ${o.mode === 'transmitted' ? (lang === 'zh' ? '透射光鉴定' : 'transmitted light') : lang === 'zh' ? '反光矿相鉴定' : 'reflected light'}`,
      o.mode === 'transmitted' ? `${pick(lang, o.reliefZh, o.reliefEn)} · ${pick(lang, o.interferenceZh, o.interferenceEn)} · ${o.opticSign}` : `${pick(lang, o.reflectance, o.reflectanceEn)} · ${pick(lang, o.anisotropismZh, o.anisotropismEn)}`,
      mask(pick(lang, e.clueZh, e.clueEn)),
    ];
  }
  return [
    `${e.hardness ? `H ${e.hardness} · ` : ''}${e.mode === 'reflected' ? (lang === 'zh' ? '反光矿相' : 'reflected') : e.kind === 'rock' ? (lang === 'zh' ? '岩石薄片' : 'rock thin section') : lang === 'zh' ? '透射偏光' : 'transmitted'}`,
    [e.relief, e.interference, e.extinction, e.sign, e.reflectance, e.anisotropism, e.subclass, e.assemblage].filter(Boolean).slice(0, 3).join(' · '),
    e.key,
  ];
}

export function Quiz({ fixedPool, onFinish }: { fixedPool?: AnyEntry[]; onFinish?: () => void }) {
  const tx = useTx();
  const lang = useLang();
  const owned = useGame((s) => s.owned);
  const quiz = useGame((s) => s.quiz);
  const answer = useGame((s) => s.answer);
  const study = useSettings((s) => s.studyMode);
  const openDossier = useOpenDossier();
  const [source, setSource] = useState<Source>('world');
  const [cue, setCue] = useState<Cue>('hand');

  const pool = useMemo<AnyEntry[]>(() => {
    if (fixedPool) return fixedPool;
    if (source === 'ug') return STUDY.filter((s) => s.volume === 'ug-minerals' && (s.delta != null || s.mode === 'reflected'));
    return SPECIMENS.filter((s) => study || owned[s.id]);
  }, [fixedPool, source, study, owned]);

  const [queue, setQueue] = useState<AnyEntry[]>([]);
  const [q, setQ] = useState<ReturnType<typeof buildQuestion> | null>(null);
  const [hints, setHints] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [angle, setAngle] = useState(25);
  const [session, setSession] = useState({ n: 0, right: 0, points: 0 });

  const next = () => {
    if (!pool.length) { setQ(null); return; }
    let target: AnyEntry | undefined;
    if (fixedPool) {
      const remaining = queue.length ? queue : [];
      if (!remaining.length && session.n > 0) { onFinish?.(); setQ(null); return; }
      target = remaining[0];
      setQueue(remaining.slice(1));
    }
    setQ(buildQuestion(pool, target));
    setHints(0); setPicked(null); setAngle(20 + Math.random() * 40);
  };
  useEffect(() => {
    if (fixedPool) { const qq = shuffle(fixedPool); setQueue(qq.slice(1)); setQ(qq.length ? buildQuestion(fixedPool, qq[0]) : null); }
    else next();
    setSession({ n: 0, right: 0, points: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool]);

  const choose = (id: string) => {
    if (!q || picked) return;
    setPicked(id);
    const ok = id === q.target.id;
    const pts = Math.max(1, 3 - hints);
    answer(q.target.id, ok, pts);
    setSession((s) => ({ n: s.n + 1, right: s.right + (ok ? 1 : 0), points: s.points + (ok ? pts : 0) }));
    navigator.vibrate?.(ok ? 12 : [20, 40, 20]);
  };

  const effectiveCue: Cue = q && !isSpecimen(q.target) ? 'micro' : cue;
  const hintList = q ? hintsFor(q.target, lang) : [];
  const isWorldEmpty = !fixedPool && source === 'world' && pool.length < 4;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        {!fixedPool && (
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <div className="segmented">
              <button aria-pressed={source === 'world'} onClick={() => setSource('world')}>{tx('世界典藏', 'World')}</button>
              <button aria-pressed={source === 'ug'} onClick={() => setSource('ug')}>{tx('本科矿物', 'Undergrad')}</button>
            </div>
            {source === 'world' && (
              <div className="segmented">
                <button aria-pressed={cue === 'hand'} onClick={() => setCue('hand')}>{tx('手标本', 'Hand')}</button>
                <button aria-pressed={cue === 'micro'} onClick={() => setCue('micro')}>{tx('镜下', 'Micro')}</button>
              </div>
            )}
          </div>
        )}

        {isWorldEmpty ? (
          <div className="panel p-10 text-center">
            <Icon name="lock" size={26} className="mx-auto text-ink-3" />
            <p className="mt-3 font-display text-[19px]">{tx('至少需要 4 件已收录标本', 'Collect at least 4 specimens first')}</p>
            <p className="prose-soft mx-auto mt-2 max-w-[40ch] text-[13.5px]">{tx('拆包收集更多标本，或开启研习直查以全库出题；也可以切换到「本科矿物」题库。', 'Open more packs, enable Study Mode, or switch to the undergraduate bank.')}</p>
            <button className="btn mt-5" onClick={() => setSource('ug')}>{tx('改用本科矿物题库', 'Use undergraduate bank')}</button>
          </div>
        ) : q ? (
          <AnimatePresence mode="wait">
            <motion.div key={q.target.id + session.n} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }}>
              <div className="panel overflow-hidden p-0">
                <div className="relative bg-black">
                  {effectiveCue === 'hand' && isSpecimen(q.target) ? (
                    <img src={asset(q.target.images.hand)} alt={tx('待鉴定标本', 'Mystery specimen')} className="aspect-[16/9] w-full object-cover" />
                  ) : (
                    <div className="mx-auto aspect-square w-full max-w-[440px] p-4">
                      <ProceduralMicro entry={q.target} mode={isReflected(q.target) ? 'rlx' : 'xpl'} angle={angle} label={tx('待鉴定薄片', 'Mystery section')} />
                    </div>
                  )}
                  <div className="absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 text-[11.5px] text-white/80 backdrop-blur">{tx('这是什么？', 'What is it?')}</div>
                </div>
                {effectiveCue === 'micro' && (
                  <div className="flex items-center gap-3 border-t border-line px-5 py-3 text-[12px] text-ink-3">
                    <span>{tx('旋转载物台', 'Rotate stage')}</span>
                    <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(+e.target.value)} className="flex-1 accent-[var(--brass)]" aria-label={tx('载物台角度', 'Stage angle')} />
                    <span className="num w-10 text-right">{Math.round(angle)}°</span>
                  </div>
                )}
                <div className="space-y-2 border-t border-line p-5">
                  {hintList.map((h, i) => (
                    <div key={i} className="flex items-start gap-3 text-[13.5px]">
                      <span className="num mt-0.5 w-5 shrink-0 text-[11px] text-ink-3">{i + 1}</span>
                      {i < hints || picked ? <span className="leading-relaxed">{h || '—'}</span> : <span className="h-4 flex-1 rounded bg-[var(--surface-2)]" />}
                    </div>
                  ))}
                  {!picked && hints < 3 && <button className="btn btn-sm mt-2" onClick={() => setHints(hints + 1)}><Icon name="eye" size={15} />{tx(`揭示线索 ${hints + 1}（得分 −1）`, `Reveal clue ${hints + 1} (−1 pt)`)}</button>}
                </div>
              </div>

              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {q.options.map((o) => {
                  const isT = o.id === q.target.id;
                  const state = picked ? (isT ? 'right' : picked === o.id ? 'wrong' : 'idle') : 'idle';
                  return (
                    <button key={o.id} onClick={() => choose(o.id)} disabled={!!picked}
                      className={`min-h-[56px] rounded-xl border px-4 py-3 text-left text-[14px] leading-snug transition-all ${state === 'right' ? 'border-[var(--ok)] bg-[color-mix(in_oklab,var(--ok)_14%,transparent)]' : state === 'wrong' ? 'border-[var(--signal)] bg-[color-mix(in_oklab,var(--signal)_12%,transparent)]' : 'border-line hover:border-[var(--hairline-2)] hover:bg-[color-mix(in_oklab,var(--ink)_4%,transparent)]'} ${picked && state === 'idle' ? 'opacity-50' : ''}`}>
                      <span className="flex items-center gap-2">
                        {state === 'right' && <Icon name="check" size={16} className="text-[var(--ok)]" />}
                        {state === 'wrong' && <Icon name="close" size={16} className="text-[var(--signal)]" />}
                        <span className="font-display">{pick(lang, o.nameZh, o.nameEn)}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {picked && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[14px]">{picked === q.target.id ? <span className="text-[var(--ok)]">{tx(`正确 · +${Math.max(1, 3 - hints)} 分`, `Correct · +${Math.max(1, 3 - hints)}`)}</span> : <span className="text-[var(--signal)]">{tx('已加入错题本', 'Added to review')}</span>}</p>
                  <div className="flex gap-2">
                    <button className="btn btn-sm" onClick={() => openDossier(q.target.id)}>{tx('查看档案', 'Dossier')}</button>
                    <button className="btn btn-sm btn-primary" onClick={next}>{fixedPool && !queue.length ? tx('完成复习', 'Finish') : tx('下一题', 'Next')}<Icon name="arrowRight" size={15} /></button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="panel p-10 text-center text-ink-3">{tx('题库为空', 'No questions')}</div>
        )}
      </div>

      <aside className="space-y-4">
        <div className="panel p-5">
          <div className="eyebrow mb-4">{tx('本轮', 'This session')}</div>
          <div className="grid grid-cols-3 gap-3">
            <div><div className="num text-[24px] leading-none">{session.n}</div><div className="mt-1 text-[11.5px] text-ink-3">{tx('已答', 'Answered')}</div></div>
            <div><div className="num text-[24px] leading-none">{session.n ? Math.round((session.right / session.n) * 100) : 0}<span className="text-[13px]">%</span></div><div className="mt-1 text-[11.5px] text-ink-3">{tx('正确率', 'Accuracy')}</div></div>
            <div><div className="num text-[24px] leading-none text-brass">{session.points}</div><div className="mt-1 text-[11.5px] text-ink-3">{tx('得分', 'Points')}</div></div>
          </div>
        </div>
        <div className="panel p-5">
          <div className="eyebrow mb-4">{tx('累计', 'All time')}</div>
          <div className="space-y-2 text-[13px]">
            <div className="flex justify-between"><span className="text-ink-3">{tx('总答题', 'Answered')}</span><span className="num">{quiz.answered}</span></div>
            <div className="flex justify-between"><span className="text-ink-3">{tx('正确率', 'Accuracy')}</span><span className="num">{quiz.answered ? Math.round((quiz.correct / quiz.answered) * 100) : 0}%</span></div>
            <div className="flex justify-between"><span className="text-ink-3">{tx('当前连对 / 最佳', 'Streak / best')}</span><span className="num">{quiz.streak} / {quiz.best}</span></div>
          </div>
          <p className="mt-4 border-t border-line pt-3 text-[12px] leading-relaxed text-ink-3">{tx('答对获得晶尘（分数 ×5）；每连对 5 题奖励 1 张补给券。线索越少，得分越高。', 'Correct answers earn dust (points ×5); every 5-streak grants a ticket. Fewer clues, more points.')}</p>
        </div>
      </aside>
    </div>
  );
}

/* ====================================================================== */
/* Error book (Leitner spaced repetition)                                  */
/* ====================================================================== */

function Review() {
  const tx = useTx();
  const lang = useLang();
  const errors = useGame((s) => s.errors);
  const openDossier = useOpenDossier();
  const [running, setRunning] = useState(false);
  const due = dueErrors(errors);
  const items = Object.entries(errors).sort((a, b) => a[1].due - b[1].due);
  const pool = useMemo(() => due.map((id) => getEntry(id)).filter((x): x is AnyEntry => !!x), [running]); // eslint-disable-line react-hooks/exhaustive-deps

  if (running && pool.length) return (
    <div>
      <button className="btn btn-sm btn-ghost mb-4" onClick={() => setRunning(false)}><Icon name="arrowLeft" size={15} />{tx('返回错题本', 'Back to review list')}</button>
      <Quiz fixedPool={pool} onFinish={() => setRunning(false)} />
    </div>
  );

  const fmtDue = (t: number) => {
    const d = Math.ceil((t - Date.now()) / 864e5);
    return d <= 0 ? tx('今日', 'Today') : tx(`${d} 天后`, `in ${d}d`);
  };

  return (
    <div>
      <SectionHead eyebrow="Leitner · spaced repetition" title={tx('错题本', 'Review deck')} sub={tx('答错的标本进入第 1 盒；每次答对升一盒（间隔 1 / 2 / 4 / 7 / 14 天），通过第 5 盒即视为掌握。', 'Misses enter box 1; each correct answer promotes it (1/2/4/7/14 days). Pass box 5 to master it.')}
        action={<button className="btn btn-primary" disabled={!due.length} onClick={() => setRunning(true)}><Icon name="quiz" size={17} />{due.length ? tx(`开始复习 ${due.length} 题`, `Review ${due.length} due`) : tx('今日无待复习', 'Nothing due')}</button>} />
      <div className="mb-6 grid grid-cols-5 gap-1.5 sm:gap-2">
        {[1, 2, 3, 4, 5].map((b) => {
          const n = items.filter(([, e]) => e.box === b).length;
          return (
            <div key={b} className="panel px-1.5 py-3 text-center sm:p-4">
              <div className="eyebrow text-[9px] tracking-[0.12em] sm:text-[10.5px] sm:tracking-[0.22em]">{tx(`第${b}盒`, `Box ${b}`)}</div>
              <div className="num mt-1 text-[20px] sm:text-[22px]">{n}</div>
            </div>
          );
        })}
      </div>
      {items.length ? (
        <div className="overflow-hidden rounded-2xl border border-line">
          {items.map(([id, e]) => {
            const en = getEntry(id);
            if (!en) return null;
            return (
              <button key={id} onClick={() => openDossier(id)} className="flex w-full items-center gap-4 border-b border-line px-4 py-3 text-left last:border-0 hover:bg-[var(--surface)]">
                {isSpecimen(en) ? <img src={asset(en.images.thumb)} alt="" className="h-9 w-14 rounded object-cover" /> : <Swatch e={en} size={32} />}
                <span className="min-w-0 flex-1 truncate font-display text-[15px]">{pick(lang, en.nameZh, en.nameEn)}</span>
                <span className="hidden gap-1 sm:flex">{[1, 2, 3, 4, 5].map((b) => <span key={b} className="h-1.5 w-4 rounded-full" style={{ background: b <= e.box ? 'var(--brass)' : 'var(--hairline-2)' }} />)}</span>
                <span className="num w-16 text-right text-[12px] text-ink-3">×{e.misses}</span>
                <span className={`w-16 text-right text-[12px] ${e.due <= Date.now() ? 'text-[var(--signal)]' : 'text-ink-3'}`}>{fmtDue(e.due)}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="panel p-12 text-center">
          <Icon name="book" size={28} className="mx-auto text-brass" />
          <p className="mt-3 font-display text-[19px]">{tx('错题本还是空的', 'No misses yet')}</p>
          <p className="prose-soft mt-1 text-[13.5px]">{tx('去盲测练练手吧。', 'Try a blind test.')}</p>
        </div>
      )}
    </div>
  );
}
