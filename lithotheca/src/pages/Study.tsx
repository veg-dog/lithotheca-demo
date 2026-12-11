import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PAIRS, SPECIMENS, STUDY, STUDY_BY_CODE, STUDY_RULES, getEntry, VOLUMES } from '@/data';
import type { AnyEntry, ConfusablePair, StudyEntry, StudyRule } from '@/data/types';
import { isSpecimen } from '@/data/types';
import { dueErrors, useGame, useUnlocked, useUI, type ErrorItem } from '@/store';
import { useLang, useTx } from '@/lib/hooks';
import { useOpenDossier } from '@/lib/nav';
import { asset } from '@/lib/format';
import { retardationOf } from '@/lib/optics';
import { Icon } from '@/components/Icon';
import { Img, SectionHead, Sheet } from '@/components/ui';
import { MichelLevy, MohsScale } from '@/components/Science';
import { ProceduralMicro } from '@/features/micro/ProceduralMicro';
import type { MicroMode } from '@/features/micro/params';

/* ------------------------------------------------------------------ */
/* Entry field helpers — uniform access for Specimen & StudyEntry       */
/* ------------------------------------------------------------------ */
type Side = 'a' | 'b' | 'c';
type ViewMode = MicroMode | 'hand';
const SIDES: Side[] = ['a', 'b', 'c'];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const L = (zh: string, en: string, l: string) => (l === 'zh' ? zh : en || zh);
const isReflected = (entry: AnyEntry) =>
  isSpecimen(entry) ? entry.optics.mode === 'reflected' : entry.mode === 'reflected';
const hardnessOf = (e: AnyEntry) => (isSpecimen(e) ? e.optics.mohs : e.hardness || '');
const formulaOf = (e: AnyEntry) =>
  isSpecimen(e) ? e.formula : e.formula || ('assemblage' in e ? e.assemblage || '' : '');
const kindOf = (e: AnyEntry) =>
  isSpecimen(e)
    ? L({ ore: '矿石', rock: '岩石', mineral: '矿物', tectonic: '构造岩' }[e.kind], { ore: 'Ore', rock: 'Rock', mineral: 'Mineral', tectonic: 'Tectonite' }[e.kind], 'zh')
    : L({ ore: '矿石', rock: '岩石', mineral: '矿物' }[e.kind], { ore: 'Ore', rock: 'Rock', mineral: 'Mineral' }[e.kind], 'zh');
const rockClassZh: Record<NonNullable<StudyEntry['rockClass']>, string> = { igneous: '岩浆岩', sedimentary: '沉积岩', metamorphic: '变质岩' };
const rockClassEn: Record<NonNullable<StudyEntry['rockClass']>, string> = { igneous: 'Igneous', sedimentary: 'Sedimentary', metamorphic: 'Metamorphic' };

/* ------------------------------------------------------------------ */
/* Tiny inline text renderer: **bold** → <strong>                       */
/* ------------------------------------------------------------------ */
function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <strong key={i} className="font-semibold" style={{ boxShadow: 'inset 0 -1px 0 var(--brass)', color: 'var(--ink)' }}>{p.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

/* Redact the specimen's own names so the blind stimulus stays spoiler-free. */
function makeRedactor(entry: AnyEntry | null) {
  const tokens = entry ? [entry.nameZh, entry.nameEn, entry.nameZh.split(/[\s/、，,]+/).sort((x, y) => y.length - x.length)[0]].filter((t): t is string => !!t && t.length >= 2) : [];
  const unique = Array.from(new Set(tokens)).sort((x, y) => y.length - x.length);
  return (text?: string | null) => {
    if (!text) return '';
    let out = text;
    for (const t of unique) out = out.split(t).join('[ — ]');
    return out;
  };
}

/* ------------------------------------------------------------------ */
/* Search matcher across SPECIMENS + STUDY                              */
/* ------------------------------------------------------------------ */
const ALL: AnyEntry[] = [...SPECIMENS, ...STUDY];

function searchEntries(q: string, exclude: Set<string>, limit = 40): AnyEntry[] {
  const s = q.trim().toLowerCase();
  const out: AnyEntry[] = [];
  for (const e of ALL) {
    if (exclude.has(e.id)) continue;
    if (s) {
      const hay = isSpecimen(e)
        ? `${e.nameZh} ${e.nameEn} ${e.formula}`
        : `${e.nameZh} ${e.nameEn} ${e.code} ${e.formula || ''} ${e.assemblage || ''}`;
      if (!hay.toLowerCase().includes(s)) continue;
    }
    out.push(e);
    if (out.length >= limit) break;
  }
  return out;
}

const codeOf = (e: AnyEntry) => (isSpecimen(e) ? `No.${String(e.no).padStart(2, '0')}` : e.code);

/* ------------------------------------------------------------------ */
/* Shared optical controls                                              */
/* ------------------------------------------------------------------ */
function StageSlider({ angle, setAngle, tx }: { angle: number; setAngle: (n: number) => void; tx: (zh: string, en: string) => string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="eyebrow">{tx('载物台转角', 'Stage angle')}</span>
        <span className="num text-[16px] text-ink">{String(angle).padStart(3, '0')}°</span>
      </div>
      <input
        type="range" min={0} max={360} step={1} value={angle}
        onChange={(ev) => setAngle(Number(ev.target.value))}
        aria-label={tx('载物台转角', 'Stage rotation angle')}
        className="w-full accent-[var(--brass)]"
      />
      <div className="num flex items-center justify-between text-[10px] text-ink-3" aria-hidden>
        <span>0°</span><span>90°</span><span>180°</span><span>270°</span><span>360°</span>
      </div>
    </div>
  );
}

function Ocular({ entry, mode, angle, unlocked, tx, lang }: { entry: AnyEntry; mode: ViewMode; angle: number; unlocked: boolean; tx: (zh: string, en: string) => string; lang: string }) {
  const hand = isSpecimen(entry) ? entry.images.hand : null;
  const showHand = mode === 'hand' && !!hand;
  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-full" style={{ background: 'var(--raised)', border: '1px solid var(--hairline-2)', boxShadow: 'inset 0 0 0 6px var(--surface), inset 0 0 0 7px var(--hairline), 0 18px 40px -24px rgba(0,0,0,.55)' }}>
      <div className="absolute inset-[7px] overflow-hidden rounded-full" style={{ opacity: unlocked ? 1 : 0.22 }}>
        {showHand && hand ? (
          <Img src={asset(hand)} alt={L(entry.nameZh, entry.nameEn, lang)} className="h-full w-full" silhouette={!unlocked} eager />
        ) : (
          <ProceduralMicro entry={entry} mode={mode === 'hand' ? (isReflected(entry) ? 'rl' : 'ppl') : mode} angle={angle} label={`${entry.nameEn} ${mode}`} />
        )}
      </div>
      <div className="pointer-events-none absolute inset-0 rounded-full" style={{ boxShadow: 'inset 0 0 60px 10px rgba(0,0,0,.28)' }} aria-hidden />
      {!unlocked && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-ink-2">
          <Icon name="lock" size={22} />
          <span className="eyebrow">{tx('未解锁 · 典藏模式可见', 'Locked · unlock in collection')}</span>
        </div>
      )}
      <div className="num pointer-events-none absolute bottom-2 left-0 right-0 text-center text-[10px] tracking-[.18em]" style={{ color: 'rgba(255,255,255,.75)' }} aria-hidden>
        {showHand ? 'HAND SPECIMEN' : isReflected(entry) ? `RL · ${mode === 'rlx' ? 'XPL' : 'PPL'}` : mode.toUpperCase()}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Compare tab                                                          */
/* ------------------------------------------------------------------ */
type DiffKey = 'volume' | 'kind' | 'formula' | 'hardness' | 'mode' | 'relief' | 'interf' | 'ext' | 'sign' | 'texture';

interface DiffRow { key: DiffKey; zh: string; en: string; render: (e: AnyEntry, lang: string) => ReactNode }

const DIFF_ROWS: DiffRow[] = [
  {
    key: 'volume', zh: '卷册 / 编号', en: 'Volume / Code',
    render: (e, l) => (
      <div className="font-mono text-[11.5px] text-ink-2">
        <div>{isSpecimen(e) ? VOLUMES[0][l === 'zh' ? 'zh' : 'en'] : e.volume === 'ug-minerals' ? VOLUMES[1][l === 'zh' ? 'zh' : 'en'] : VOLUMES[2][l === 'zh' ? 'zh' : 'en']}</div>
        <div className="text-ink">{codeOf(e)}</div>
      </div>
    ),
  },
  {
    key: 'kind', zh: '类别 / 亚类', en: 'Category / Subclass',
    render: (e, l) => (
      <div className="text-[13.5px]">
        <div className="text-ink">{kindOf(e)}</div>
        <div className="text-ink-2">
          {isSpecimen(e) ? L(e.modelZh, e.modelEn, l) : 'rockClass' in e && e.rockClass ? L(rockClassZh[e.rockClass], rockClassEn[e.rockClass], l) : ''}
          {'subclass' in e && e.subclass ? ` · ${e.subclass}` : ''}
        </div>
      </div>
    ),
  },
  {
    key: 'formula', zh: '化学式 / 矿物组合', en: 'Chemical Formula / Assemblage',
    render: (e) => <div className="font-mono break-words text-[12.5px] text-ink">{formulaOf(e) || '—'}</div>,
  },
  {
    key: 'hardness', zh: '摩氏硬度', en: 'Mohs Hardness',
    render: (e) => (hardnessOf(e) ? <><div className="num mb-1 text-[12.5px] text-ink">{hardnessOf(e)}</div><MohsScale value={hardnessOf(e)} /></> : <span className="text-ink-3">—</span>),
  },
  {
    key: 'mode', zh: '光学方式', en: 'Optical Mode',
    render: (e, l) => {
      const refl = isReflected(e);
      return (
        <span className="inline-flex items-center gap-1.5 text-[13px] text-ink">
          <Icon name="microscope" size={14} />
          {refl ? tx2(l, '反射光 RL', 'Reflected') : tx2(l, '透射光', 'Transmitted')}
        </span>
      );
    },
  },
  {
    key: 'relief', zh: '突起 / 反射率', en: 'Relief / Reflectance',
    render: (e, l) => {
      if (isSpecimen(e)) {
        const o = e.optics;
        return <div className="text-[13px] text-ink">{o.mode === 'reflected' ? L(o.reflectance, o.reflectanceEn, l) : L(o.reliefZh, o.reliefEn, l)}</div>;
      }
      if (e.mode === 'reflected') return <div className="text-[13px] text-ink">{e.reflectance || '—'}</div>;
      if (e.kind === 'rock') return <div className="text-[13px] text-ink">{L('多矿物集合体，各相突起不一', 'Polyphase: per-grain relief varies', l)}</div>;
      return <div className="text-[13px] text-ink">{e.relief || '—'}</div>;
    },
  },
  {
    key: 'interf', zh: '干涉色 / 双反射', en: 'Interference / Bireflectance',
    render: (e, l) => {
      if (isReflected(e)) {
        if (isSpecimen(e)) return <div className="text-[13px] text-ink">{e.optics.mode === 'reflected' ? L(e.optics.bireflectanceZh, e.optics.bireflectanceEn, l) : '—'}</div>;
        return <div className="text-[13px] text-ink">{e.bireflectance || '—'}</div>;
      }
      return (
        <div className="flex flex-col gap-1.5">
          <div className="text-[12.5px] text-ink">{isSpecimen(e) ? (e.optics.mode === 'transmitted' ? L(e.optics.interferenceZh, e.optics.interferenceEn, l) : '—') : e.interference || L('多矿物集合体', 'Polyphase', l)}</div>
          <MichelLevy gamma={retardationOf(e)} compact />
        </div>
      );
    },
  },
  {
    key: 'ext', zh: '消光 / 非均质性', en: 'Extinction / Anisotropism',
    render: (e, l) => {
      if (isSpecimen(e)) {
        const o = e.optics;
        return <div className="text-[13px] text-ink">{o.mode === 'reflected' ? L(o.anisotropismZh, o.anisotropismEn, l) : L(o.extinctionZh, o.extinctionEn, l)}</div>;
      }
      return <div className="text-[13px] text-ink">{e.mode === 'reflected' ? e.anisotropism || '—' : e.extinction || L('集合体：各粒消光位不同', 'Polyphase extinction', l)}</div>;
    },
  },
  {
    key: 'sign', zh: '光性符号 / 内反射', en: 'Optic Sign / Internal Reflection',
    render: (e) => {
      if (isSpecimen(e)) {
        const o = e.optics;
        return <div className="font-mono text-[12.5px] text-ink">{o.mode === 'reflected' ? o.internalRefZh : o.opticSign}</div>;
      }
      return <div className="font-mono text-[12.5px] text-ink">{e.mode === 'reflected' ? '—' : e.sign || '—'}</div>;
    },
  },
  {
    key: 'texture', zh: '关键鉴定特征 / 显微结构', en: 'Key Diagnostic Features / Micro-texture',
    render: (e, l) => <div className="text-[12.5px] leading-relaxed text-ink">{isSpecimen(e) ? L(e.microNoteZh, e.microNoteEn, l) : e.key}</div>,
  },
];

const tx2 = (l: string, zh: string, en: string) => (l === 'zh' ? zh : en);

function CompareTab({ params, setParam, openDossier, tx, lang }: {
  params: URLSearchParams; setParam: (patch: Record<string, string | null>) => void; openDossier: (id: string) => void; tx: (zh: string, en: string) => string; lang: string;
}) {
  const openLoupe = useUI((s) => s.openLoupe);
  const unlocked = useUnlocked();
  const [angle, setAngle] = useState(45);
  const [auto, setAuto] = useState(false);
  const [mode, setMode] = useState<ViewMode>('xpl');
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [picker, setPicker] = useState<Side | null>(null);
  const [query, setQuery] = useState('');
  const [callout, setCallout] = useState<{ kind: 'pair' | 'rule'; pair?: ConfusablePair; rule?: StudyRule } | null>(null);

  // Auto rotation — 3°/tick, pauses with reduced-motion via idle throttling.
  useEffect(() => {
    if (!auto) return;
    const t = window.setInterval(() => setAngle((a) => (a + 3) % 361), 90);
    return () => window.clearInterval(t);
  }, [auto]);

  const a = getEntry(params.get('a') || '') ?? getEntry(PAIRS[0].a);
  const b = getEntry(params.get('b') || '') ?? getEntry(PAIRS[0].b);
  const cId = params.get('c');
  const c = cId ? getEntry(cId) : undefined;
  const entries: (AnyEntry | undefined)[] = [a, b, c];

  const resolvedMode = (e: AnyEntry): ViewMode => {
    if (mode === 'hand') return isSpecimen(e) && unlocked(e.id) ? 'hand' : isReflected(e) ? 'rl' : 'ppl';
    if (mode === 'rlx') return 'rlx';
    if (mode === 'rl') return 'rl';
    // xpl/ppl requested: reflectively persistent for opaques
    return isReflected(e) ? (mode === 'xpl' ? 'rlx' : 'rl') : mode;
  };

  const setTrio = (ids: (string | null)[]) => {
    setParam({ a: ids[0] ?? null, b: ids[1] ?? null, c: ids[2] ?? null });
  };
  const choosePair = (p: ConfusablePair) => { setTrio([p.a, p.b, null]); setCallout({ kind: 'pair', pair: p }); };
  const chooseRule = (r: StudyRule) => {
    const ids = r.refs.map((code) => STUDY_BY_CODE.get(code)?.id).filter((x): x is string => !!x);
    setTrio([ids[0] ?? null, ids[1] ?? null, ids.length >= 3 ? ids[2] : null]);
    setCallout({ kind: 'rule', rule: r });
  };
  const pick = (id: string) => {
    if (!picker) return;
    const next: Record<string, string | null> = { [picker]: id };
    setParam(next);
    setPicker(null);
    setQuery('');
  };
  const addThird = () => {
    const used = new Set([a?.id, b?.id].filter(Boolean) as string[]);
    const cand = [...SPECIMENS, ...STUDY].find((e) => !used.has(e.id));
    if (cand) setParam({ c: cand.id });
    setPicker('c');
  };

  const diffs = useMemo(() => {
    const m = new Map<DiffKey, boolean>();
    for (const row of DIFF_ROWS) {
      const vals = entries.filter((e): e is AnyEntry => !!e).map((e) => `${isReflected(e) ? 'R' : 'T'}|${JSON.stringify(row.render(e, 'zh'))}`);
      m.set(row.key, new Set(vals).size > 1);
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a?.id, b?.id, c?.id]);

  const rows = onlyDiff ? DIFF_ROWS.filter((r) => diffs.get(r.key)) : DIFF_ROWS;
  const totalDiff = DIFF_ROWS.filter((r) => diffs.get(r.key)).length;
  const colCount = c ? 3 : 2;
  const gridStyle: React.CSSProperties = { gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))` };
  const exclude = new Set(entries.filter(Boolean).map((e) => e!.id));
  const matches = searchEntries(query, exclude);

  const slotLabel = (i: number) => (i === 0 ? tx('甲栏', 'Slot A') : i === 1 ? tx('乙栏', 'Slot B') : tx('丙栏', 'Slot C'));

  return (
    <div className="flex flex-col gap-6">
      {/* Presets */}
      <div className="scroll-x -mx-1 flex gap-2 px-1 pb-2">
        <span className="eyebrow shrink-0 self-center pr-1">{tx('易混对', 'Pairs')}</span>
        {PAIRS.map((p) => {
          const active = params.get('a') === p.a && params.get('b') === p.b && !params.get('c');
          return (
            <button key={p.id} className={`chip shrink-0 whitespace-nowrap ${active ? 'is-active' : ''}`} onClick={() => choosePair(p)} title={p.titleZh}>
              <Icon name="compare" size={14} className="mr-1 inline" />{L(p.titleZh, p.titleEn, lang)}
            </button>
          );
        })}
        <span className="mx-1 w-px shrink-0 self-stretch bg-[var(--hairline)]" aria-hidden />
        <span className="eyebrow shrink-0 self-center pr-1">{tx('诊断规则', 'Rules')}</span>
        {STUDY_RULES.map((r) => (
          <button key={r.id} className="chip shrink-0 whitespace-nowrap" onClick={() => chooseRule(r)} title={r.ruleZh}>
            <span className="num mr-1.5 text-brass">{r.id}</span>{r.titleZh}
          </button>
        ))}
      </div>

      {callout?.kind === 'pair' && callout.pair && (
        <div className="panel border-l-2 px-5 py-4" style={{ borderRadius: 0, borderLeftColor: 'var(--brass)' }}>
          <div className="eyebrow mb-1.5">{tx('编辑批注 · 关键差异', 'Editorial · Key difference')}</div>
          <div className="h-display mb-2 text-[18px]">{L(callout.pair.titleZh, callout.pair.titleEn, lang)}</div>
          <p className="prose-soft text-[14px] leading-relaxed"><Rich text={L(callout.pair.keyDiffZh, callout.pair.keyDiffEn, lang)} /></p>
        </div>
      )}
      {callout?.kind === 'rule' && callout.rule && (
        <div className="panel border-l-2 px-5 py-3.5" style={{ borderRadius: 0, borderLeftColor: 'var(--signal)' }}>
          <div className="eyebrow mb-1.5 flex items-center gap-2"><Icon name="info" size={13} />{tx('诊断规则', 'Diagnostic rule')} · <span className="num text-ink-2">{callout.rule.id}</span></div>
          <div className="mb-1 text-[15px] text-ink">{callout.rule.titleZh}</div>
          <p className="prose-soft text-[13.5px] leading-relaxed">{callout.rule.ruleZh}</p>
        </div>
      )}

      {/* Optical stage bar */}
      <div className="panel px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow mr-1">{tx('镜场', 'View')}</span>
            <div className="segmented" role="group" aria-label={tx('观察模式', 'View mode')}>
              {([['xpl', tx('正交 XPL', 'XPL')], ['ppl', tx('单偏 PPL', 'PPL')], ['hand', tx('手标本', 'Hand')]] as [MicroMode, string][]).map(([m, label]) => (
                <button key={m} className={mode === m ? 'is-active' : ''} aria-pressed={mode === m} onClick={() => setMode(m)}>{label}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button className="btn btn-sm btn-ghost" onClick={() => setAngle((v) => (v - 45 + 361) % 361)}><Icon name="minus" size={14} />45°</button>
            <button className="btn btn-sm btn-ghost" onClick={() => setAngle((v) => (v + 45) % 361)}><Icon name="plus" size={14} />45°</button>
            <button className="btn btn-sm btn-ghost" onClick={() => { setAngle(0); setAuto(false); }}>{tx('归零 0°', '0°')}</button>
            <button className={`btn btn-sm ${auto ? 'btn-primary' : ''}`} aria-pressed={auto} onClick={() => setAuto((v) => !v)}><Icon name="rotate" size={14} />Auto</button>
          </div>
        </div>
        <div className="mt-3 max-w-xl"><StageSlider angle={angle} setAngle={(v) => { setAuto(false); setAngle(v); }} tx={tx} /></div>
      </div>

      {/* Columns */}
      <div className="flex items-center justify-between gap-3">
        <div className="eyebrow">{tx('并置比较台 · 2–3 栏', 'Side-by-side bench · 2–3 columns')}</div>
        <div className="flex items-center gap-2">
          {c && <button className="btn btn-sm btn-ghost" onClick={() => setParam({ c: null })}><Icon name="close" size={13} />{tx('收起第三栏', 'Remove 3rd')}</button>}
          {!c && <button className="btn btn-sm hidden min-[760px]:inline-flex" onClick={addThird}><Icon name="plus" size={14} />{tx('添加第三栏', 'Add 3rd specimen')}</button>}
        </div>
      </div>

      <div>
        <div className={`grid grid-cols-1 gap-4 ${colCount === 3 ? 'md:grid-cols-3' : 'sm:grid-cols-2'}`}>
          {entries.slice(0, colCount).map((e, i) =>
            e ? (
              <div key={SIDES[i]} className="panel flex min-w-0 flex-col gap-3 p-3.5 sm:p-4">
                <div className="flex items-center justify-between">
                  <span className="eyebrow">{slotLabel(i)}</span>
                  <button className="btn btn-sm btn-ghost" onClick={() => { setPicker(SIDES[i]); setQuery(''); }}><Icon name="search" size={13} />{tx('更换', 'Swap')}</button>
                </div>
                <div className="mx-auto w-full max-w-[260px] sm:max-w-none">
                  <Ocular entry={e} mode={resolvedMode(e)} angle={angle} unlocked={unlocked(e.id)} tx={tx} lang={lang} />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10.5px] tracking-[.16em] text-ink-3">{codeOf(e)}</div>
                  <div className="h-display truncate text-[17px]">{isSpecimen(e) ? e.nameZh : e.nameZh}</div>
                  <div className="label-serif truncate text-[12.5px] text-ink-2">{isSpecimen(e) ? e.nameEn : e.nameEn || '—'}</div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button className="btn btn-sm" onClick={() => openDossier(e.id)}><Icon name="book" size={13} />{tx('档案', 'Dossier')}</button>
                  <button className="btn btn-sm btn-ghost" onClick={() => openLoupe(e.id, 'micro')}><Icon name="loupe" size={13} />{tx('放大镜', 'Loupe')}</button>
                </div>
              </div>
            ) : (
              <button key={SIDES[i]} onClick={() => { setPicker(SIDES[i]); setQuery(''); }} className="panel flex min-h-[280px] flex-col items-center justify-center gap-3 border border-dashed p-4 text-ink-3 transition-colors hover:text-brass" style={{ borderColor: 'var(--hairline-2)', background: 'transparent' }}>
                <span className="grid h-11 w-11 place-items-center rounded-full" style={{ boxShadow: 'inset 0 0 0 1px var(--hairline-2)' }}><Icon name="plus" size={20} /></span>
                <span className="label-serif text-[13px]">{tx('+ 添加第三件标本', '+ Add 3rd specimen')}</span>
              </button>
            ),
          )}
        </div>
        {!c && (
          <button onClick={addThird} className="btn mt-3 inline-flex min-[760px]:hidden"><Icon name="plus" size={15} />{tx('+ 添加第三件标本', '+ Add 3rd specimen')}</button>
        )}
      </div>

      {/* Comparison rows */}
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5" style={{ borderColor: 'var(--hairline)' }}>
          <div>
            <div className="eyebrow">{tx('对齐科学对比', 'Aligned scientific comparison')}</div>
            <div className="text-[12.5px] text-ink-2">{tx(`${totalDiff} 项参数存在差异`, `${totalDiff} fields differ`)}</div>
          </div>
          <button className={`btn btn-sm ${onlyDiff ? 'btn-primary' : ''}`} aria-pressed={onlyDiff} onClick={() => setOnlyDiff((v) => !v)}>
            <Icon name="filter" size={14} />{tx('仅看差异', 'Highlight / Filter Differences')}
          </button>
        </div>
        {rows.length === 0 && <div className="px-4 py-10 text-center prose-soft text-[13.5px]">{tx('所选标本各项参数一致。', 'No differing fields between the selected specimens.')}</div>}
        {rows.map((row) => {
          const d = diffs.get(row.key);
          return (
            <div key={row.key} className="border-b last:border-0 md:grid" style={{ borderColor: 'var(--hairline)', gridTemplateColumns: `minmax(132px, 0.55fr) repeat(${colCount}, minmax(0, 1fr))` }}>
              <div className="flex min-w-0 items-center justify-between gap-2 border-b px-3.5 py-2.5 md:flex-col md:items-start md:justify-start md:gap-1 md:border-b-0 md:border-r md:py-3" style={{ borderColor: 'var(--hairline)', background: d ? 'color-mix(in oklab, var(--brass) 7%, transparent)' : 'color-mix(in oklab, var(--ink) 2%, transparent)' }}>
                <div className="flex items-center gap-2">
                  {d && <span className="h-[2px] w-4 shrink-0" style={{ background: 'var(--brass)' }} aria-hidden />}
                  <span className="label-serif text-[12.5px] text-ink">{L(row.zh, row.en, lang)}</span>
                </div>
                <span className="text-[10.5px] text-ink-3">{lang === 'zh' ? '' : row.zh}</span>
              </div>
              <div className={`grid ${colCount === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'} md:contents`}>
                {entries.slice(0, colCount).map((e, i) => (
                  <div key={i} className="min-w-0 border-r px-3.5 py-3 last:border-r-0 md:border-r-0" style={{ borderColor: 'var(--hairline)', boxShadow: d ? 'inset 0 -1px 0 var(--brass)' : undefined }}>
                    {e ? row.render(e, lang) : <span className="text-ink-3">—</span>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Column selector */}
      <Sheet open={picker !== null} onClose={() => { setPicker(null); setQuery(''); }} label={tx('选择标本', 'Select specimen')}>
        <div className="p-4 sm:p-6">
          <div className="eyebrow mb-1">{tx('标本索引', 'Specimen index')}</div>
          <h3 className="h-display mb-3 text-[20px]">{picker ? tx(`更换${slotLabel(SIDES.indexOf(picker))}标本`, `Swap ${slotLabel(SIDES.indexOf(picker))}`) : ''}</h3>
          <div className="relative mb-3">
            <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input autoFocus className="input w-full pl-9" placeholder={tx('按名称 / 编号 / 化学式检索…', 'Name / code / formula…')} value={query} onChange={(ev) => setQuery(ev.target.value)} />
          </div>
          <div className="max-h-[52dvh] overflow-y-auto overscroll-contain">
            {matches.length === 0 && <div className="py-8 text-center prose-soft text-[13px]">{tx('无匹配标本', 'No matching specimen')}</div>}
            {matches.map((e) => (
              <button key={e.id} onClick={() => pick(e.id)} className="flex w-full items-center gap-3 border-b px-1 py-2.5 text-left transition-colors hover:bg-[var(--surface-2)]" style={{ borderColor: 'var(--hairline)' }}>
                <span className="num w-14 shrink-0 font-mono text-[10.5px] text-ink-3">{codeOf(e)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] text-ink">{e.nameZh}</span>
                  <span className="block truncate font-mono text-[11px] text-ink-3">{e.nameEn}{formulaOf(e) ? ` · ${formulaOf(e)}` : ''}</span>
                </span>
                <span className="shrink-0 text-[11px] text-ink-3">{isSpecimen(e) ? tx('典藏', 'World') : e.volume === 'ug-minerals' ? tx('矿物', 'Mineral') : tx('岩石', 'Rock')}</span>
                <Icon name="chevronRight" size={14} className="text-ink-3" />
              </button>
            ))}
          </div>
        </div>
      </Sheet>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Quiz tab                                                            */
/* ------------------------------------------------------------------ */
type PoolId = 'world' | 'ug-minerals' | 'ug-rocks' | 'all';
const POOLS: { id: PoolId; zh: string; en: string }[] = [
  { id: 'world', zh: `世界成矿典藏 (World ${SPECIMENS.length})`, en: `World (${SPECIMENS.length})` },
  { id: 'ug-minerals', zh: '本科造岩与矿石矿物 (UG Minerals)', en: 'UG Minerals' },
  { id: 'ug-rocks', zh: '本科三大岩 (UG Rocks)', en: 'UG Rocks' },
  { id: 'all', zh: '全库混合 (All)', en: 'All' },
];
const poolOf = (id: PoolId): AnyEntry[] =>
  id === 'world' ? SPECIMENS : id === 'all' ? [...SPECIMENS, ...STUDY] : STUDY.filter((s) => s.volume === id);

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function ClueBody({ entry, level, txLang, redact }: { entry: AnyEntry; level: 1 | 2 | 3; txLang: string; redact: (s?: string | null) => string }) {
  const l = txLang;
  const lines: [string, string][] = [];
  if (level === 1) {
    if (isSpecimen(entry)) {
      const o = entry.optics;
      lines.push([L('光学方式', 'Optical mode', l), tx2(l, o.mode === 'reflected' ? '反射光 · 矿石光片' : '透射光 · 薄片', o.mode === 'reflected' ? 'Reflected · polished section' : 'Transmitted · thin section')]);
      lines.push([L('摩氏硬度', 'Mohs hardness', l), o.mohs || '—']);
      lines.push([L('光性符号', 'Optic sign', l), o.mode === 'reflected' ? '—' : o.opticSign]);
    } else if (entry.kind === 'rock') {
      lines.push([L('岩类', 'Rock class', l), entry.rockClass ? L(rockClassZh[entry.rockClass], rockClassEn[entry.rockClass], l) : '—']);
      lines.push([L('亚类', 'Subclass', l), entry.subclass || '—']);
      lines.push([L('光学方式', 'Optical mode', l), tx2(l, entry.mode === 'reflected' ? '反射光' : '透射光', entry.mode === 'reflected' ? 'Reflected' : 'Transmitted')]);
    } else {
      lines.push([L('光学方式', 'Optical mode', l), tx2(l, entry.mode === 'reflected' ? '反射光' : '透射光', entry.mode === 'reflected' ? 'Reflected' : 'Transmitted')]);
      lines.push([L('摩氏硬度', 'Mohs hardness', l), entry.hardness || '—']);
      lines.push([L('光性符号', 'Optic sign', l), entry.sign || '—']);
    }
  } else if (level === 2) {
    if (isSpecimen(entry)) {
      const o = entry.optics;
      if (o.mode === 'reflected') {
        lines.push([L('反射率', 'Reflectance', l), o.reflectanceEn ? L(o.reflectance, o.reflectanceEn, l) : o.reflectance]);
        lines.push([L('非均质性', 'Anisotropism', l), L(o.anisotropismZh, o.anisotropismEn, l)]);
        lines.push([L('内反射', 'Internal reflection', l), L(o.internalRefZh, o.internalRefEn, l)]);
      } else {
        lines.push([L('突起', 'Relief', l), L(o.reliefZh, o.reliefEn, l)]);
        lines.push([L('干涉色', 'Interference', l), L(o.interferenceZh, o.interferenceEn, l)]);
        lines.push([L('消光', 'Extinction', l), L(o.extinctionZh, o.extinctionEn, l)]);
      }
    } else if (entry.mode === 'reflected') {
      lines.push([L('反射率', 'Reflectance', l), entry.reflectance || '—']);
      lines.push([L('非均质性', 'Anisotropism', l), entry.anisotropism || '—']);
      lines.push([L('双反射', 'Bireflectance', l), entry.bireflectance || '—']);
    } else {
      lines.push([L('突起', 'Relief', l), entry.relief || (entry.kind === 'rock' ? L('多相不一', 'Variable per phase', l) : '—')]);
      lines.push([L('干涉色', 'Interference', l), entry.interference || (entry.kind === 'rock' ? L('多相干涉色叠加', 'Composite orders', l) : '—')]);
      lines.push([L('消光', 'Extinction', l), entry.extinction || (entry.kind === 'rock' ? L('各粒消光位不同', 'Grain-by-grain', l) : '—')]);
    }
  } else {
    if (isSpecimen(entry)) {
      lines.push([L('关键线索', 'Clue', l), redact(L(entry.clueZh, entry.clueEn, l))]);
      lines.push([L('化学式', 'Formula', l), entry.formula]);
    } else {
      lines.push([L('关键特征', 'Key', l), redact(entry.key)]);
      lines.push([L('化学式 / 组合', 'Formula / Assemblage', l), entry.formula || entry.assemblage || '—']);
    }
  }
  return (
    <dl className="divide-y" style={{ borderColor: 'var(--hairline)' }}>
      {lines.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[minmax(88px,32%)_1fr] gap-3 py-2 last:border-0" style={{ borderColor: 'var(--hairline)' }}>
          <dt className="text-[12px] text-ink-3">{k}</dt>
          <dd className="min-w-0 break-words text-[13px] text-ink">{v || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

function QuizTab({ tx, lang, restrictTo, onExit, openDossier }: {
  tx: (zh: string, en: string) => string; lang: string; restrictTo?: { ids: string[]; titleZh: string; titleEn: string }; onExit?: () => void; openDossier: (id: string) => void;
}) {
  const gameQuiz = useGame((s) => s.quiz);
  const answer = useGame((s) => s.answer);
  const openLoupe = useUI((s) => s.openLoupe);
  const unlocked = useUnlocked();

  const reviewMode = !!restrictTo;
  const [pool, setPool] = useState<PoolId>('world');
  const [stim, setStim] = useState<'micro' | 'hand'>('micro');
  const [microMode, setMicroMode] = useState<MicroMode>('ppl');
  const [angle, setAngle] = useState(0);
  const [answerMode, setAnswerMode] = useState<'choice' | 'search'>('choice');
  const [target, setTarget] = useState<AnyEntry | null>(null);
  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [chosen, setChosen] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [seed, setSeed] = useState(0);

  const ready = useMemo(() => {
    if (restrictTo) return restrictTo.ids;
    return poolOf(pool).map((e) => e.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, restrictTo?.ids.join(',')]);

  const nextQuestion = () => {
    const poolEntries = ready.map(getEntry).filter((e): e is AnyEntry => !!e);
    if (poolEntries.length === 0) { setTarget(null); return; }
    let pickEntry: AnyEntry | undefined;
    for (let i = 0; i < 8; i++) {
      const cand: AnyEntry = poolEntries[Math.floor(Math.random() * poolEntries.length)];
      if (cand.id !== target?.id) { pickEntry = cand; break; }
    }
    setTarget(pickEntry ?? poolEntries[0]);
    setLevel(1); setChosen(null); setTyped(''); setRevealed(false); setSeed((s) => s + 1);
    setAngle(0);
  };

  // Initial & restore when the target disappears (e.g. review IDs exhausted, pool change)
  useEffect(() => {
    nextQuestion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, restrictTo ? restrictTo.ids.join(',') : '']);

  const points = level === 1 ? 3 : level === 2 ? 2 : 1;
  const redact = useMemo(() => makeRedactor(target), [target?.id]);
  const handAvailable = !!target && isSpecimen(target) && !!target.images.hand;
  const effStim = handAvailable ? stim : 'micro';
  const effMode: MicroMode = target ? (isReflected(target) ? (microMode === 'ppl' ? 'rl' : 'rlx') : (microMode === 'xpl' ? 'xpl' : 'ppl')) : 'ppl';

  const distractors = useMemo(() => {
    if (!target) return [];
    const sameKind = ALL.filter((e) => e.id !== target.id && e.kind === target.kind);
    const sameVol = sameKind.filter((e) => e.volume === target.volume);
    const others = shuffle(sameKind.filter((e) => e.volume !== target.volume));
    const picks: AnyEntry[] = [];
    const add = (arr: AnyEntry[]) => { for (const e of arr) { if (picks.length >= 3) return; if (!picks.some((p) => p.id === e.id)) picks.push(e); } };
    add(shuffle(sameVol).slice(0, 2));
    add(others);
    if (picks.length < 3) add(shuffle(ALL.filter((e) => e.id !== target.id && !picks.some((p) => p.id === e.id))));
    return shuffle([target, ...picks.slice(0, 3)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.id, seed]);

  const submit = (id: string | null) => {
    if (!target || revealed || !id) return;
    const ok = id === target.id;
    setChosen(id); setRevealed(true);
    answer(target.id, ok, points);
  };

  const suggestions = useMemo(() => (typed.trim() ? searchEntries(typed, new Set(), 6) : []), [typed]);

  if (!target) {
    return (
      <div className="panel flex flex-col items-center gap-3 px-6 py-14 text-center">
        <Icon name="check" size={26} className="text-ok" />
        <div className="h-display text-[20px]">{tx('本轮复习已完成', 'Review round complete')}</div>
        <p className="prose-soft max-w-[42ch] text-[13.5px]">{tx('所有到期错题均已复习，盒子已推进。', 'All due cards are reviewed; boxes advanced.')}</p>
        {onExit && <button className="btn btn-primary btn-sm" onClick={onExit}><Icon name="arrowLeft" size={14} />{tx('返回错题本', 'Back to Review')}</button>}
      </div>
    );
  }

  const correct = revealed && chosen === target.id;
  const accuracy = gameQuiz.answered ? Math.round((gameQuiz.correct / gameQuiz.answered) * 100) : 0;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Stimulus */}
      <div className="panel flex flex-col gap-3 p-4">
        {!reviewMode ? (
          <>
            <div className="scroll-x flex gap-1.5">
              {POOLS.map((p) => (
                <button key={p.id} className={`chip shrink-0 whitespace-nowrap ${pool === p.id ? 'is-active' : ''}`} onClick={() => { setPool(p.id); }} aria-pressed={pool === p.id}>
                  {L(p.zh, p.en, lang)}
                </button>
              ))}
            </div>
            <div className="segmented" role="group" aria-label={tx('刺激视图', 'Stimulus')}>
              <button className={effStim === 'micro' ? 'is-active' : ''} aria-pressed={effStim === 'micro'} onClick={() => setStim('micro')}><Icon name="microscope" size={14} className="mr-1 inline" />{tx('镜下盲测', 'Microscope')}</button>
              <button className={effStim === 'hand' ? 'is-active' : ''} aria-pressed={effStim === 'hand'} disabled={!handAvailable} onClick={() => setStim('hand')}><Icon name="hand" size={14} className="mr-1 inline" />{tx('手标本盲测', 'Hand specimen')}</button>
            </div>
          </>
        ) : (
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="eyebrow">{tx('错题复习模式', 'Error review mode')}</div>
              <div className="h-display text-[17px]">{L(restrictTo!.titleZh, restrictTo!.titleEn, lang)}</div>
            </div>
            <button className="btn btn-sm btn-ghost" onClick={onExit}><Icon name="arrowLeft" size={14} />{tx('退出', 'Exit')}</button>
          </div>
        )}

        <div className="mx-auto w-full max-w-[360px]">
          {effStim === 'hand' && target ? (
            <div className="relative aspect-square w-full overflow-hidden rounded-[3px]" style={{ boxShadow: 'inset 0 0 0 1px var(--hairline-2)' }}>
              {isSpecimen(target) && unlocked(target.id) ? (
                <Img src={asset(target.images.hand)} alt={tx('未知手标本', 'Unknown hand specimen')} className="h-full w-full" eager />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2" style={{ background: 'var(--surface-2)' }}>
                  <Icon name="lock" size={22} />
                  <span className="eyebrow">{tx('手标本未解锁', 'Hand specimen locked')}</span>
                </div>
              )}
            </div>
          ) : (
            <Ocular entry={target} mode={effMode} angle={angle} unlocked={unlocked(target.id)} tx={tx} lang={lang} />
          )}
        </div>

        {effStim === 'micro' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="segmented" role="group" aria-label={tx('偏光设置', 'Polarisation')}>
                <button className={microMode === 'ppl' ? 'is-active' : ''} onClick={() => setMicroMode('ppl')} aria-pressed={microMode === 'ppl'}>{isReflected(target) ? 'RL' : 'PPL'}</button>
                <button className={microMode === 'xpl' ? 'is-active' : ''} onClick={() => setMicroMode('xpl')} aria-pressed={microMode === 'xpl'}>{isReflected(target) ? 'RL-XPL' : 'XPL'}</button>
              </div>
              <span className="text-[11px] text-ink-3">{tx('旋转载物台，观察消光位与干涉色', 'Rotate the stage to test extinction')}</span>
            </div>
            <StageSlider angle={angle} setAngle={setAngle} tx={tx} />
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 border-t pt-3 sm:grid-cols-4" style={{ borderColor: 'var(--hairline)' }}>
          <div><div className="eyebrow mb-0.5">{tx('已答', 'Answered')}</div><div className="num text-[16px]">{gameQuiz.answered}</div></div>
          <div><div className="eyebrow mb-0.5">{tx('正确率', 'Accuracy')}</div><div className="num text-[16px]">{accuracy}%</div></div>
          <div><div className="eyebrow mb-0.5">{tx('连击', 'Streak')}</div><div className="num text-[16px]">{gameQuiz.streak}</div></div>
          <div><div className="eyebrow mb-0.5">{tx('最佳', 'Best')}</div><div className="num text-[16px]">{gameQuiz.best}</div></div>
        </div>
      </div>

      {/* Clues & answers */}
      <div className="flex flex-col gap-4">
        <div className="panel p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="eyebrow">{tx('递进线索', 'Progressive clues')}</span>
            <span className="num chip">{points} pts</span>
          </div>
          <ClueBody entry={target} level={1} txLang={lang} redact={redact} />
          {level >= 2 && <div className="mt-2 border-t pt-2" style={{ borderColor: 'var(--hairline)' }}><ClueBody entry={target} level={2} txLang={lang} redact={redact} /></div>}
          {level >= 3 && <div className="mt-2 border-t pt-2" style={{ borderColor: 'var(--hairline)' }}><ClueBody entry={target} level={3} txLang={lang} redact={redact} /></div>}
          {!revealed && level < 3 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {level < 2 && <button className="btn btn-sm" onClick={() => setLevel(2)}><Icon name="eye" size={14} />{tx('揭示二级线索 (-1 pt)', 'Reveal tier 2 (-1 pt)')}</button>}
              {level < 3 && <button className="btn btn-sm btn-ghost" onClick={() => setLevel(3)}><Icon name="eye" size={14} />{tx('揭示三级线索 (-1 pt)', 'Reveal tier 3 (-1 pt)')}</button>}
            </div>
          )}
        </div>

        {!revealed && (
          <div className="panel p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="eyebrow">{tx('鉴定作答', 'Identify')}</span>
              <div className="segmented" role="group" aria-label={tx('作答方式', 'Answer mode')}>
                <button className={answerMode === 'choice' ? 'is-active' : ''} onClick={() => setAnswerMode('choice')}>{tx('四选一', '4-choice')}</button>
                <button className={answerMode === 'search' ? 'is-active' : ''} onClick={() => setAnswerMode('search')}>{tx('检索作答', 'Type search')}</button>
              </div>
            </div>
            {answerMode === 'choice' ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {distractors.map((d) => (
                  <button key={d.id} className="btn justify-start text-left" style={{ minHeight: 48 }} onClick={() => submit(d.id)}>
                    <span className="num font-mono text-[10.5px] text-ink-3">{codeOf(d)}</span>
                    <span className="min-w-0 truncate">{d.nameZh}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div>
                <input className="input w-full" placeholder={tx('输入名称 / 编号 / 化学式…', 'Type name / code / formula…')} value={typed} onChange={(ev) => setTyped(ev.target.value)}
                  onKeyDown={(ev) => { if (ev.key === 'Enter' && suggestions[0]) submit(suggestions[0].id); }} />
                {typed.trim() && (
                  <div className="mt-2 overflow-hidden rounded-[3px]" style={{ boxShadow: 'inset 0 0 0 1px var(--hairline)' }}>
                    {suggestions.length === 0 && <div className="px-3 py-3 text-[12.5px] text-ink-3">{tx('无匹配', 'No match')}</div>}
                    {suggestions.map((s) => (
                      <button key={s.id} onClick={() => submit(s.id)} className="flex w-full items-center justify-between gap-3 border-b px-3 py-2.5 text-left text-[13px] last:border-0 hover:bg-[var(--surface-2)]" style={{ borderColor: 'var(--hairline)' }}>
                        <span className="min-w-0 truncate">{s.nameZh} <span className="text-ink-3">· {s.nameEn}</span></span>
                        <span className="num font-mono shrink-0 text-[10.5px] text-ink-3">{codeOf(s)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {revealed && (
          <div className="panel p-4" style={{ borderLeft: `2px solid ${correct ? 'var(--ok)' : 'var(--signal)'}` }}>
            <div className="mb-2 flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-full" style={{ color: correct ? 'var(--ok)' : 'var(--signal)', boxShadow: `inset 0 0 0 1px ${correct ? 'var(--ok)' : 'var(--signal)'}` }}>
                <Icon name={correct ? 'check' : 'close'} size={15} />
              </span>
              <span className="h-display text-[17px]">{correct ? tx('鉴定正确', 'Correct') : tx('鉴定有误', 'Incorrect')}</span>
              <span className="num ml-auto text-[13px]" style={{ color: correct ? 'oklch(0.62 0.12 140)' : 'var(--signal)' }}>{correct ? `+${points * 5}` : '+0'} {tx('晶尘', 'dust')}</span>
            </div>
            <div className="mb-3 flex flex-wrap items-baseline gap-x-2">
              <span className="h-display text-[20px]">{target.nameZh}</span>
              <span className="label-serif text-[13px] text-ink-2">{target.nameEn}</span>
              <span className="num font-mono ml-auto text-[11px] text-ink-3">{codeOf(target)}</span>
            </div>
            {!correct && <p className="mb-3 text-[12.5px]" style={{ color: 'var(--signal)' }}>{tx(`你选择了 ${getEntry(chosen || '')?.nameZh ?? '—'} · 已加入错题本（Box I）`, `You chose ${getEntry(chosen || '')?.nameEn || '—'} · added to Box I`)}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <div><div className="eyebrow mb-1">{tx('化学式 / 组合', 'Formula / Assemblage')}</div><div className="font-mono text-[12.5px]">{formulaOf(target) || '—'}</div></div>
              <div><div className="eyebrow mb-1">{tx('硬度', 'Mohs')}</div><div className="num text-[12.5px]">{hardnessOf(target) || '—'}</div></div>
              <div className="sm:col-span-2 text-[12.5px] leading-relaxed text-ink-2">{isSpecimen(target) ? L(target.microNoteZh, target.microNoteEn, lang) : target.key}</div>
            </div>
            {correct && gameQuiz.streak > 0 && gameQuiz.streak % 5 === 0 && (
              <div className="mt-3 inline-flex items-center gap-1.5 chip"><Icon name="ticket" size={13} />{tx('连击满 5 · +1 补给券', 'Streak x5 · +1 ticket')}</div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn btn-primary" onClick={nextQuestion}><Icon name="arrowRight" size={15} />{tx('下一题 Next Specimen', 'Next Specimen')}</button>
              <button className="btn" onClick={() => openDossier(target.id)}><Icon name="book" size={15} />{tx('查阅档案 Dossier', 'Open Dossier')}</button>
              <button className="btn btn-ghost" onClick={() => openLoupe(target.id, 'micro')}><Icon name="loupe" size={15} />{tx('放大镜', 'Loupe')}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Review tab (Leitner 5-box)                                           */
/* ------------------------------------------------------------------ */
const BOXES = [
  { zh: 'Box I · 即时', en: 'Box I · Now' },
  { zh: 'Box II · 1d', en: 'Box II · 1d' },
  { zh: 'Box III · 2d', en: 'Box III · 2d' },
  { zh: 'Box IV · 4d', en: 'Box IV · 4d' },
  { zh: 'Box V · 7d+', en: 'Box V · 7d+' },
];
const NEXT_DAYS = [0, 1, 2, 4, 7, 14];

function fmtDate(ms: number, lang: string) {
  const d = new Date(ms);
  return d.toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB', { month: 'short', day: 'numeric' });
}

function ReviewTab({ tx, lang, openDossier, startReview }: { tx: (zh: string, en: string) => string; lang: string; openDossier: (id: string) => void; startReview: (ids: string[]) => void }) {
  const errors = useGame((s) => s.errors) as Record<string, ErrorItem>;
  const openLoupe = useUI((s) => s.openLoupe);
  const entries = Object.entries(errors);
  const due = dueErrors(errors);
  const counts = range(5).map((i) => entries.filter(([, e]) => e.box === i + 1).length);
  const [filter, setFilter] = useState<'all' | 'due' | number>('all');

  const visible = entries
    .filter(([, e]) => (filter === 'all' ? true : filter === 'due' ? e.due <= Date.now() : e.box === filter))
    .sort((x, y) => (x[1].due <= Date.now() ? 0 : 1) - (y[1].due <= Date.now() ? 0 : 1) || x[1].due - y[1].due);

  return (
    <div className="flex flex-col gap-5">
      <SectionHead
        eyebrow={tx('间隔重复 · 莱特纳盒', 'Spaced repetition · Leitner')}
        title={tx('错题本', 'Error Notebook')}
        sub={tx('答错的标本进入 Box I，答对则逐级推进；答错退回 Box I。', 'Missed specimens enter Box I; correct answers promote a box, misses reset to Box I.')}
      />

      {/* Shelf */}
      <div className="panel overflow-hidden">
        <div className="grid grid-cols-5">
          {BOXES.map((b, i) => (
            <button key={b.zh} onClick={() => setFilter(filter === i + 1 ? 'all' : i + 1)} aria-pressed={filter === i + 1}
              className="relative flex flex-col items-center gap-1.5 border-r px-1 py-4 transition-colors last:border-r-0 hover:bg-[var(--surface-2)]"
              style={{ borderColor: 'var(--hairline)', background: filter === i + 1 ? 'color-mix(in oklab, var(--brass) 10%, transparent)' : undefined }}>
              <span className="num text-[22px] leading-none text-ink">{counts[i]}</span>
              <span className="label-serif text-center text-[11px] leading-tight text-ink-2">{L(b.zh, b.en, lang)}</span>
              <span className="absolute bottom-0 left-0 right-0 h-[2px]" style={{ background: counts[i] ? 'var(--brass)' : 'var(--hairline)' }} aria-hidden />
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t px-4 py-3" style={{ borderColor: 'var(--hairline)' }}>
          <button className={`chip ${filter === 'all' ? 'is-active' : ''}`} onClick={() => setFilter('all')}>{tx('全部', 'All')} {entries.length}</button>
          <button className={`chip ${filter === 'due' ? 'is-active' : ''}`} onClick={() => setFilter('due')}>{tx('待复习', 'Due')} {due.length}</button>
          <span className="ml-auto text-[11.5px] text-ink-3">{tx('合格线：Box V 后出箱', 'Graduates after Box V')}</span>
        </div>
      </div>

      {due.length > 0 ? (
        <button onClick={() => startReview(due)} className="panel group flex flex-wrap items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--surface-2)]" style={{ borderLeft: '2px solid var(--brass)' }}>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-brass" style={{ boxShadow: 'inset 0 0 0 1px var(--brass)' }}><Icon name="hourglass" size={20} /></span>
          <span className="min-w-0 flex-1">
            <span className="block h-display text-[18px]">{tx(`开始今日复习 (${due.length})`, `Review Due Cards (${due.length})`)}</span>
            <span className="block prose-soft text-[12.5px]">{tx('以盲测形式复习全部到期错题', 'Blind quiz over every due card')}</span>
          </span>
          <Icon name="arrowRight" size={18} className="text-ink-3 transition-transform group-hover:translate-x-0.5" />
        </button>
      ) : entries.length > 0 && (
        <div className="panel flex items-center gap-3 px-5 py-4 text-[13px] text-ink-2">
          <Icon name="check" size={18} className="text-ok" />{tx('今日无到期错题 —— 明天再来巩固。', 'No cards due today — return tomorrow.')}
        </div>
      )}

      {entries.length === 0 ? (
        <div className="panel flex flex-col items-center gap-3 px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full text-brass" style={{ boxShadow: 'inset 0 0 0 1px var(--brass)' }}><Icon name="quiz" size={24} /></span>
          <div className="h-display text-[20px]">{tx('错题本尚空', 'Notebook empty')}</div>
          <p className="prose-soft max-w-[46ch] text-[13.5px]">{tx('完成一轮盲测后，答错的标本将自动收录于此。', 'Specimens you miss in Blind Quiz will be collected here automatically.')}</p>
        </div>
      ) : (
        <div className="panel overflow-hidden">
          <div className="grid items-center gap-2 border-b px-4 py-2.5 text-[10.5px] uppercase" style={{ borderColor: 'var(--hairline)', color: 'var(--ink-3)', letterSpacing: '.14em', gridTemplateColumns: 'minmax(0,1fr) auto auto' }}>
            <span>{tx('标本 / 盒', 'Specimen / Box')}</span>
            <span>{tx('状态', 'Status')}</span>
            <span className="text-right">{tx('操作', 'Actions')}</span>
          </div>
          {visible.length === 0 && <div className="px-4 py-8 text-center prose-soft text-[13px]">{tx('此盒暂无条目', 'No cards in this box')}</div>}
          {visible.map(([id, e]) => {
            const ent = getEntry(id);
            const isDue = e.due <= Date.now();
            return (
              <div key={id} className="grid items-center gap-2 border-b px-4 py-3 last:border-0" style={{ borderColor: 'var(--hairline)', gridTemplateColumns: 'minmax(0,1fr) auto auto' }}>
                <button className="min-w-0 text-left" onClick={() => ent && openDossier(id)}>
                  <span className="flex items-center gap-2">
                    <span className="num font-mono shrink-0 rounded-[3px] px-1.5 py-0.5 text-[10px]" style={{ boxShadow: 'inset 0 0 0 1px var(--hairline-2)', color: 'var(--brass)' }}>{['I', 'II', 'III', 'IV', 'V'][e.box - 1]}</span>
                    <span className="truncate text-[14px] text-ink">{ent?.nameZh ?? id}</span>
                    <span className="shrink-0 text-[11px] text-ink-3">×{e.misses}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-ink-3">{ent?.nameEn ?? ''}{ent && !isSpecimen(ent) ? ` · ${ent.code}` : ''}</span>
                </button>
                <span className="shrink-0 text-[11.5px]" style={{ color: isDue ? 'var(--signal)' : 'var(--ink-2)' }}>
                  {isDue ? tx('待复习 Due', 'Due') : tx(`下次 ${fmtDate(e.due, lang)}`, `Next ${fmtDate(e.due, lang)}`)}
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => openDossier(id)} aria-label={tx('查阅档案', 'Open dossier')}><Icon name="book" size={16} /></button>
                  <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => openLoupe(id, 'micro')} aria-label={tx('镜下观察', 'Open loupe')}><Icon name="loupe" size={16} /></button>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */
type Tab = 'compare' | 'quiz' | 'review';

export default function Study() {
  const [params, setParams] = useSearchParams();
  const tx = useTx();
  const lang = useLang();
  const openDossier = useOpenDossier();
  const errors = useGame((s) => s.errors);
  const dueCount = dueErrors(errors).length;
  const [reviewIds, setReviewIds] = useState<string[] | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const tab = (params.get('tab') as Tab) || 'compare';
  const setParam = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) next.delete(k); else next.set(k, v);
    }
    setParams(next);
  };
  const setTab = (t: Tab) => { setReviewIds(null); setParam({ tab: t === 'compare' ? null : t }); };

  const startReview = (ids: string[]) => { setReviewIds(ids); setParam({ tab: 'review' }); topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  const TABS: { id: Tab; zh: string; en: string; icon: string; badge?: number }[] = [
    { id: 'compare', zh: '对比台', en: 'Compare', icon: 'compare' },
    { id: 'quiz', zh: '盲测训练', en: 'Blind Quiz', icon: 'quiz' },
    { id: 'review', zh: '错题本', en: 'Review', icon: 'book', badge: dueCount },
  ];

  return (
    <div ref={topRef} className="mx-auto w-full max-w-[1600px] px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pt-10">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="eyebrow mb-2 flex items-center gap-2"><Icon name="study" size={14} />Study Suite · {tx('光学鉴定与研习室', 'Optical Identification Lab')}</div>
          <h1 className="h-display text-[36px] sm:text-[48px]">{tx('研习室', 'Study Suite')}</h1>
        </div>
        <div className="scroll-x -mx-4 px-4 sm:mx-0 sm:px-0">
          <div className="segmented" role="tablist" aria-label={tx('研习模式', 'Study modes')}>
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
                <Icon name={t.icon} size={15} />
                <span>{tx(t.zh, t.en)}</span>
                {t.id === 'review' && !!t.badge && (
                  <span className="num ml-1 rounded-full px-1.5 py-0.5 text-[10px] leading-none" style={{ background: 'var(--brass)', color: 'var(--brass-ink)' }}>
                    {t.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="min-h-[50vh]">
        {tab === 'compare' && (
          <CompareTab params={params} setParam={setParam} openDossier={openDossier} tx={tx} lang={lang} />
        )}
        {tab === 'quiz' && <QuizTab tx={tx} lang={lang} openDossier={openDossier} />}
        {tab === 'review' && (
          reviewIds ? (
            <QuizTab
              key={reviewIds.join(',')}
              tx={tx} lang={lang} openDossier={openDossier}
              restrictTo={{ ids: reviewIds, titleZh: `到期错题 ${reviewIds.length} 张`, titleEn: `${reviewIds.length} due cards` }}
              onExit={() => setReviewIds(null)}
            />
          ) : (
            <ReviewTab tx={tx} lang={lang} openDossier={openDossier} startReview={startReview} />
          )
        )}
      </div>

    </div>
  );
}