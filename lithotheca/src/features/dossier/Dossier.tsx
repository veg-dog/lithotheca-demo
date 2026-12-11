import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getEntry, PROVINCE_BY_ID, REGIME_BY_ID, REGIME_STYLE, TRAIT_BY_ID, PAIRS, VOLUMES } from '@/data';
import { isSpecimen, type AnyEntry, type Specimen, type StudyEntry } from '@/data/types';
import { Sheet, DataRow, Seal, Gauge } from '@/components/ui';
import { Icon, RegimeGlyph } from '@/components/Icon';
import { SpecimenCard, kindLabel } from '@/components/SpecimenCard';
import { MichelLevy, MohsScale } from '@/components/Science';
import { ProceduralMicro, defaultMicroMode } from '@/features/micro/ProceduralMicro';
import { asset, eonOf, formatAgeRange, midAge, pad3, pick } from '@/lib/format';
import { retardationOf } from '@/lib/optics';
import { useLang, useTx } from '@/lib/hooks';
import { useGame, useSettings, useUI, useUnlocked } from '@/store';

export function Dossier({ id, onClose }: { id: string | null; onClose: () => void }) {
  const entry = id ? getEntry(id) : undefined;
  const markViewed = useGame((s) => s.markViewed);
  const tx = useTx();
  useEffect(() => {
    if (entry) markViewed(entry.id);
  }, [entry, markViewed]);
  return (
    <Sheet open={!!entry} onClose={onClose} label={tx('标本档案', 'Specimen dossier')} wide>
      {entry && (isSpecimen(entry) ? <SpecimenDossier s={entry} /> : <StudyDossier e={entry} />)}
    </Sheet>
  );
}

function Section({ title, children, defaultOpen = true, eyebrow }: { title: string; eyebrow?: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-t border-line py-5">
      <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>
          {eyebrow && <span className="eyebrow mb-1 block">{eyebrow}</span>}
          <span className="font-display text-[19px]">{title}</span>
        </span>
        <Icon name="chevronDown" size={18} className={`text-ink-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.2, 0.7, 0.1, 1] }} className="overflow-hidden">
            <div className="pt-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function MicroPreview({ e, onOpen }: { e: AnyEntry; onOpen: () => void }) {
  const [angle, setAngle] = useState(0);
  const tx = useTx();
  const mode = defaultMicroMode(e);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let t0 = performance.now();
    const loop = (t: number) => {
      if (t - t0 > 60) { setAngle((a) => (a + 1.2) % 360); t0 = t; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <button onClick={onOpen} className="group relative block aspect-square w-full overflow-hidden rounded-full bg-black" aria-label={tx('进入镜下观察', 'Open microscope')}>
      <ProceduralMicro entry={e} mode={mode} angle={angle} />
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[6%] bottom-[6%] w-px -translate-x-1/2 bg-white/25" />
        <div className="absolute top-1/2 left-[6%] right-[6%] h-px -translate-y-1/2 bg-white/25" />
      </div>
      <span className="touch-hint absolute bottom-[12%] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/65 px-3 py-1 text-[11px] text-white/90 backdrop-blur">
        {mode === 'xpl' ? 'XPL' : 'RL'} · {tx('点击进入载物台', 'Open stage')}
      </span>
    </button>
  );
}

function Header({ eyebrow, title, sub, extra }: { eyebrow: ReactNode; title: string; sub: string; extra?: ReactNode }) {
  return (
    <header className="pr-10">
      <div className="eyebrow mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">{eyebrow}</div>
      <h1 className="h-display text-[30px] sm:text-[38px]">{title}</h1>
      <p className="label-serif mt-2 text-[16px]">{sub}</p>
      {extra}
    </header>
  );
}

function SpecimenDossier({ s }: { s: Specimen }) {
  const lang = useLang();
  const tx = useTx();
  const unlocked = useUnlocked()(s.id);
  const owned = useGame((g) => g.owned[s.id] || 0);
  const acquired = useGame((g) => g.acquiredAt[s.id]);
  const toggleStudy = useSettings((x) => x.toggleStudy);
  const openLoupe = useUI((u) => u.openLoupe);
  const nav = useNavigate();
  const p = PROVINCE_BY_ID.get(s.province)!;
  const regime = REGIME_BY_ID.get(p.regime)!;
  const gamma = retardationOf(s);
  const o = s.optics;
  const pair = PAIRS.find((x) => x.a === s.id || x.b === s.id);
  const eon = eonOf(midAge(s));

  return (
    <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(300px,400px)_1fr] lg:gap-12 lg:p-10">
      {/* Left — the object */}
      <div className="lg:sticky lg:top-0 lg:self-start">
        <div className="mx-auto max-w-[290px] sm:max-w-[360px]">
          <SpecimenCard s={s} locked={!unlocked} gyro={unlocked} onClick={unlocked ? () => openLoupe(s.id, 'hand') : undefined} />
        </div>
        {unlocked ? (
          <div className="mx-auto mt-5 grid max-w-[290px] grid-cols-2 gap-2 sm:max-w-[360px]">
            <button className="btn" onClick={() => openLoupe(s.id, 'hand')}><Icon name="loupe" size={18} />{tx('放大镜', 'Loupe')}</button>
            <button className="btn" onClick={() => openLoupe(s.id, 'micro')}><Icon name="polar" size={18} />{tx('镜下观察', 'Microscope')}</button>
            <button className="btn col-span-2" onClick={() => nav(`/study?tab=compare&a=${s.id}${pair ? `&b=${pair.a === s.id ? pair.b : pair.a}` : ''}`)}><Icon name="compare" size={18} />{pair ? tx('与易混标本对比', 'Compare with look-alike') : tx('加入对比台', 'Add to compare')}</button>
          </div>
        ) : (
          <div className="panel mx-auto mt-5 max-w-[360px] p-5 text-center">
            <Icon name="lock" size={22} className="mx-auto text-ink-3" />
            <p className="prose-soft mt-2 text-[13.5px]">{tx('该标本尚未收录。拆开卡包获得它，或开启研习直查立即学习。', 'Not yet in your cabinet. Open packs to collect it, or switch on Study Mode to learn now.')}</p>
            <div className="mt-4 flex justify-center gap-2">
              <button className="btn btn-sm btn-primary" onClick={toggleStudy}><Icon name="microscope" size={16} />{tx('研习直查', 'Study Mode')}</button>
              <button className="btn btn-sm" onClick={() => nav('/packs')}>{tx('去拆包', 'Open packs')}</button>
            </div>
          </div>
        )}
      </div>

      {/* Right — the scientific label */}
      <div className="min-w-0">
        <Header
          eyebrow={<><span className="num">№ {pad3(s.no)}</span><span>·</span><span>{kindLabel(s.kind, lang)}</span><span>·</span><Seal r={s.rarity} />{owned > 0 && <span className="text-brass">{tx('已收藏', 'In cabinet')}{owned > 1 ? ` ×${owned}` : ''}</span>}</>}
          title={pick(lang, s.nameZh, s.nameEn)}
          sub={lang === 'zh' ? s.nameEn : s.nameZh}
          extra={unlocked && <p className="mt-5 max-w-[60ch] border-l-2 border-[var(--brass)] pl-4 font-display text-[16px] italic leading-relaxed text-ink-2">“{pick(lang, s.quoteZh, s.quoteEn)}”</p>}
        />

        {unlocked ? (
          <div className="mt-6">
            <Section title={tx('科学展签', 'Scientific label')} eyebrow="Specimen data">
              <DataRow k={tx('化学式', 'Formula')} v={s.formula} mono />
              <DataRow k={tx('地质年代', 'Age')} v={<span><span className="num">{formatAgeRange(s.ageMa)}</span> <span className="text-ink-3">· {pick(lang, eon.zh, eon.en)}</span></span>} />
              <DataRow k={tx('成因模型', 'Genetic model')} v={pick(lang, s.modelZh, s.modelEn)} />
              <DataRow k={tx('产地 / 成矿带', 'Locality')} v={
                <button className="inline-flex items-center gap-2 text-left underline decoration-[var(--hairline-2)] underline-offset-4 hover:decoration-[var(--brass)]" onClick={() => nav(`/atlas?p=${p.id}`)}>
                  <RegimeGlyph glyph={REGIME_STYLE[p.regime].glyph} color={REGIME_STYLE[p.regime].color} size={10} />{pick(lang, p.nameZh, p.nameEn)}
                </button>} />
              <DataRow k={tx('构造体制', 'Tectonic regime')} v={pick(lang, regime.zh, regime.en)} />
              <DataRow k={tx('构造背景', 'Setting')} v={pick(lang, p.tectZh, p.tectEn)} />
            </Section>

            <Section title={tx('光学鉴定', 'Optical identification')} eyebrow={o.mode === 'transmitted' ? 'Transmitted · PPL / XPL' : 'Reflected · RL ore microscopy'}>
              <div className="mb-5">
                <div className="mb-2 flex items-baseline justify-between"><span className="text-[13px] text-ink-3">{tx('摩氏硬度', 'Mohs hardness')}</span><span className="num text-[15px]">H {o.mohs}</span></div>
                <MohsScale value={o.mohs} />
              </div>
              {o.mode === 'transmitted' ? (
                <>
                  <DataRow k={tx('突起', 'Relief')} v={pick(lang, o.reliefZh, o.reliefEn)} />
                  <DataRow k={tx('干涉色', 'Interference')} v={pick(lang, o.interferenceZh, o.interferenceEn)} />
                  <DataRow k={tx('消光', 'Extinction')} v={pick(lang, o.extinctionZh, o.extinctionEn)} />
                  <DataRow k={tx('光性', 'Optic sign')} v={o.opticSign} mono />
                  <DataRow k={tx('解理 / 结构', 'Cleavage / texture')} v={pick(lang, o.cleavageZh, o.cleavageEn)} />
                  <div className="mt-5">
                    <div className="mb-3 text-[13px] text-ink-3">{tx('米歇尔-列维干涉色定位', 'Michel-Lévy position')}</div>
                    <MichelLevy gamma={gamma} />
                  </div>
                </>
              ) : (
                <>
                  <DataRow k={tx('反射率', 'Reflectance')} v={pick(lang, o.reflectance, o.reflectanceEn)} />
                  <DataRow k={tx('双反射', 'Bireflectance')} v={pick(lang, o.bireflectanceZh, o.bireflectanceEn)} />
                  <DataRow k={tx('非均质性', 'Anisotropism')} v={pick(lang, o.anisotropismZh, o.anisotropismEn)} />
                  <DataRow k={tx('内反射', 'Internal reflections')} v={pick(lang, o.internalRefZh, o.internalRefEn)} />
                  <div className="mt-4 flex items-center gap-3 text-[13px] text-ink-3">
                    {tx('非均质等级', 'Anisotropy level')}
                    <span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-6 rounded-full" style={{ background: i < o.anisoLevel ? 'var(--brass)' : 'var(--hairline-2)' }} />)}</span>
                  </div>
                </>
              )}
              {!s.curatedOptics && <p className="mt-4 text-[12px] text-ink-3">{tx('* 部分参数为按矿床类型推定的代表值。', '* Some values are representative estimates for the deposit type.')}</p>}
            </Section>

            <Section title={tx('镜下描述', 'Under the microscope')} eyebrow="Microscopy">
              <div className="grid items-center gap-6 sm:grid-cols-[180px_1fr]">
                <div className="mx-auto w-[180px]"><MicroPreview e={s} onOpen={() => openLoupe(s.id, 'micro')} /></div>
                <div>
                  <p className="leading-relaxed">{pick(lang, s.microNoteZh, s.microNoteEn)}</p>
                  {s.traits.length > 0 && (
                    <div className="mt-4 space-y-3">
                      {s.traits.map((t) => { const tr = TRAIT_BY_ID.get(t); return tr ? (
                        <div key={t} className="text-[13px]"><span className="font-medium text-ink">{pick(lang, tr.zh, tr.en)}</span><span className="text-ink-3"> — {pick(lang, tr.descZh, tr.descEn)}</span></div>
                      ) : null; })}
                    </div>
                  )}
                </div>
              </div>
            </Section>

            {pair && (
              <Section title={tx('易混提示', 'Look-alike alert')} eyebrow="Confusable pair" defaultOpen={false}>
                <p className="font-medium">{pick(lang, pair.titleZh, pair.titleEn)}</p>
                <p className="prose-soft mt-2 text-[14px]" dangerouslySetInnerHTML={{ __html: pick(lang, pair.keyDiffZh, pair.keyDiffEn).replace(/\*\*(.+?)\*\*/g, '<strong style="color:var(--ink);font-weight:600">$1</strong>') }} />
              </Section>
            )}

            <Section title={tx('收藏属性', 'Collector attributes')} eyebrow="Game values · separate from science" defaultOpen={false}>
              <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                {[['展陈', 'Display'], ['稀缺', 'Scarcity'], ['科研', 'Research'], ['经济', 'Economic'], ['光学', 'Optical'], ['传奇', 'Legend']].map(([zh, en], i) => (
                  <div key={en}>
                    <div className="mb-1.5 flex justify-between text-[12px]"><span className="text-ink-3">{tx(zh, en)}</span><span className="num">{s.stats[i]}</span></div>
                    <Gauge value={s.stats[i]} max={100} ticks={4} />
                  </div>
                ))}
              </div>
              {acquired && <p className="mt-4 text-[12px] text-ink-3">{tx('首次收录于', 'First catalogued')} <span className="num">{new Date(acquired).toLocaleDateString()}</span></p>}
            </Section>
          </div>
        ) : (
          <div className="mt-8 border-t border-line pt-6">
            <DataRow k={tx('产地 / 成矿带', 'Locality')} v={pick(lang, p.nameZh, p.nameEn)} />
            <DataRow k={tx('稀缺度', 'Rarity')} v={<Seal r={s.rarity} />} />
            <DataRow k={tx('科学数据', 'Scientific data')} v={<span className="text-ink-3">{tx('收录后解锁', 'Unlocks once catalogued')}</span>} />
          </div>
        )}
      </div>
    </div>
  );
}

function StudyDossier({ e }: { e: StudyEntry }) {
  const lang = useLang();
  const tx = useTx();
  const openLoupe = useUI((u) => u.openLoupe);
  const nav = useNavigate();
  const gamma = retardationOf(e);
  const vol = VOLUMES.find((v) => v.id === e.volume)!;
  const rockClass = { igneous: ['岩浆岩', 'Igneous'], sedimentary: ['沉积岩', 'Sedimentary'], metamorphic: ['变质岩', 'Metamorphic'] } as const;
  const keyHtml = useMemo(() => e.key.replace(/([MR]\d{2,3})/g, '<span class="num" style="color:var(--brass)">$1</span>'), [e.key]);

  return (
    <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(280px,360px)_1fr] lg:gap-12 lg:p-10">
      <div className="lg:sticky lg:top-0 lg:self-start">
        <div className="mx-auto max-w-[320px]"><MicroPreview e={e} onOpen={() => openLoupe(e.id, 'micro')} /></div>
        <p className="mt-3 text-center text-[12px] text-ink-3">{tx('程序化薄片 · 物理干涉色模拟', 'Procedural section · physical interference colours')}</p>
        <div className="mx-auto mt-5 grid max-w-[320px] grid-cols-2 gap-2">
          <button className="btn" onClick={() => openLoupe(e.id, 'micro')}><Icon name="polar" size={18} />{tx('载物台', 'Stage')}</button>
          <button className="btn" onClick={() => nav(`/study?tab=compare&a=${e.id}`)}><Icon name="compare" size={18} />{tx('对比', 'Compare')}</button>
        </div>
      </div>
      <div className="min-w-0">
        <Header
          eyebrow={<><span className="num">{e.code}</span><span>·</span><span>{pick(lang, vol.zh, vol.en)}</span><span>·</span><span className="seal">{e.batch}</span></>}
          title={e.nameZh}
          sub={e.nameEn || (e.kind === 'rock' ? 'Rock' : 'Mineral')}
        />
        <div className="mt-6">
          <Section title={tx('鉴定参数', 'Identification')} eyebrow={e.mode === 'reflected' ? 'Reflected · RL' : e.kind === 'rock' ? 'Thin-section petrography' : 'Transmitted · PPL / XPL'}>
            {e.formula && <DataRow k={tx('化学式', 'Formula')} v={e.formula} mono />}
            {e.hardness && (
              <div className="border-b border-line py-3">
                <div className="mb-2 flex justify-between text-[13.5px]"><span className="text-ink-3">{tx('摩氏硬度', 'Mohs')}</span><span className="num">H {e.hardness}</span></div>
                <MohsScale value={e.hardness} />
              </div>
            )}
            {e.kind === 'rock' ? (
              <>
                <DataRow k={tx('岩类', 'Class')} v={e.rockClass ? tx(rockClass[e.rockClass][0], rockClass[e.rockClass][1]) : ''} />
                <DataRow k={tx('亚类 / 产状', 'Subclass')} v={e.subclass} />
                <DataRow k={tx('矿物组合', 'Assemblage')} v={e.assemblage} />
              </>
            ) : e.mode === 'reflected' ? (
              <>
                <DataRow k={tx('反射率 / 反射色', 'Reflectance')} v={e.reflectance} />
                <DataRow k={tx('双反射', 'Bireflectance')} v={e.bireflectance} />
                <DataRow k={tx('非均质性', 'Anisotropism')} v={e.anisotropism} />
              </>
            ) : (
              <>
                <DataRow k={tx('突起', 'Relief')} v={e.relief} />
                <DataRow k={tx('最高干涉色', 'Max interference')} v={e.interference} />
                <DataRow k={tx('消光', 'Extinction')} v={e.extinction} />
                <DataRow k={tx('光性', 'Optic sign')} v={e.sign} mono />
              </>
            )}
            {gamma != null && e.kind !== 'rock' && (
              <div className="mt-5">
                <div className="mb-3 flex justify-between text-[13px] text-ink-3"><span>{tx('米歇尔-列维定位（30 µm 薄片）', 'Michel-Lévy (30 µm section)')}</span>{e.delta != null && <span className="num">δ = {e.delta}</span>}</div>
                <MichelLevy gamma={gamma} />
              </div>
            )}
          </Section>
          <Section title={tx('鉴定要点', 'Diagnostic keys')} eyebrow="Key features">
            <p className="leading-relaxed" dangerouslySetInnerHTML={{ __html: keyHtml }} />
          </Section>
        </div>
      </div>
    </div>
  );
}

export { asset };
