import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import { RARITY_RANK, REGIME_STYLE, SPECIMEN_BY_ID } from '@/data';
import type { Rarity } from '@/data/types';
import { Icon, RegimeGlyph } from '@/components/Icon';
import { CardBack, SpecimenCard } from '@/components/SpecimenCard';
import { Seal } from '@/components/ui';
import { Pack3DStage, RARITY_BEAM } from '@/features/pack/Pack3D';
import { PACKS, PACK_BY_ID, PITY_LIMIT, type PackDef } from '@/lib/gacha';
import { asset, pad3, pick } from '@/lib/format';
import { useLang, useReducedMotion, useTx } from '@/lib/hooks';
import { useOpenDossier } from '@/lib/nav';
import { useGame, useUI, type PullResult } from '@/store';

type Phase = 'sealed' | 'burst' | 'reveal';

export default function Packs() {
  const tx = useTx();
  const lang = useLang();
  const reduce = useReducedMotion();
  const [params, setParams] = useSearchParams();
  const packId = params.get('pack') || 'basic';
  const pack: PackDef = PACK_BY_ID.get(packId) || PACKS[0];

  const tickets = useGame((s) => s.tickets);
  const dust = useGame((s) => s.dust);
  const pity = useGame((s) => s.pity);
  const openPackAction = useGame((s) => s.open);
  const notify = useUI((s) => s.notify);
  const openLoupe = useUI((s) => s.openLoupe);
  const openDossier = useOpenDossier();

  const [count, setCount] = useState<1 | 10>(1);
  const [tear, setTear] = useState(0);
  const [phase, setPhase] = useState<Phase>('sealed');
  const [results, setResults] = useState<PullResult[]>([]);
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const [showOdds, setShowOdds] = useState(false);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  useEffect(() => () => clearTimers(), []);

  const selectPack = (id: string) => {
    if (phase === 'burst') return;
    clearTimers();
    setPhase('sealed');
    setTear(0);
    setResults([]);
    setFlipped({});
    const next = new URLSearchParams(params);
    next.set('pack', id);
    setParams(next, { replace: true });
  };

  const topRarity: Rarity = useMemo(() => {
    if (!results.length) return pack.id === 'golden' ? 'SR' : 'R';
    return results.reduce<Rarity>((best, r) => (RARITY_RANK[r.rarity] > RARITY_RANK[best] ? r.rarity : best), 'N');
  }, [results, pack.id]);

  const totalCost = pack.cost * count;
  const canAfford = tickets >= totalCost;

  const commitOpen = (overrideCount?: 1 | 10) => {
    if (phase !== 'sealed') return;
    const c = overrideCount ?? count;
    const need = pack.cost * c;
    if (tickets < need) {
      setTear(0);
      notify(tx(`补给券不足（需 ${need} 张，当前 ${tickets} 张），可前往档案领取每日配给`, `Need ${need} ticket(s) (${tickets} available). Claim daily supply in Cabinet.`));
      return;
    }
    const pulled = openPackAction(pack, c);
    if (!pulled) return;
    setCount(c);
    setResults(pulled);
    setFlipped({});
    setTear(1);

    const highest = pulled.reduce<Rarity>((best, r) => (RARITY_RANK[r.rarity] > RARITY_RANK[best] ? r.rarity : best), 'N');
    if (reduce) {
      setPhase('reveal');
      if (c === 1) setFlipped({ 0: true });
      return;
    }

    setPhase('burst');
    // UR gets a dramatic 0.42s incandescent pause before unfurling
    const delay = highest === 'UR' ? 1050 : highest === 'SSR' ? 820 : 640;
    const t1 = window.setTimeout(() => {
      setPhase('reveal');
      if (c === 1) {
        const t2 = window.setTimeout(() => setFlipped({ 0: true }), 220);
        timers.current.push(t2);
      }
    }, delay);
    timers.current.push(t1);
  };

  const revealAll = () => {
    clearTimers();
    // Flip in ascending rarity order (N -> R -> SR -> SSR -> UR) so highest rarity lands last
    const order = results
      .map((r, idx) => ({ idx, rank: RARITY_RANK[r.rarity] }))
      .filter(({ idx }) => !flipped[idx])
      .sort((a, b) => a.rank - b.rank || a.idx - b.idx);

    let acc = 0;
    order.forEach(({ idx, rank }) => {
      acc += rank >= 3 ? 240 : 115;
      const tid = window.setTimeout(() => {
        if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(rank >= 3 ? [10, 20, 16] : 6);
        setFlipped((prev) => ({ ...prev, [idx]: true }));
      }, acc);
      timers.current.push(tid);
    });
  };

  const resetToAtelier = () => {
    clearTimers();
    setPhase('sealed');
    setTear(0);
    setResults([]);
    setFlipped({});
  };

  const allFlipped = results.length > 0 && results.every((_, i) => flipped[i]);
  const newCount = results.filter((r) => r.isNew).length;
  const gainedDust = results.reduce((s, r) => s + r.dust, 0);
  const beam = RARITY_BEAM[topRarity];

  return (
    <div className="mx-auto max-w-[1600px] px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10">
      {/* Page header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-2">Pack Atelier · {tx('立体铝箔拆包工坊', '3D Foil Booster Ritual')}</div>
          <h1 className="h-display text-[36px] sm:text-[48px]">{tx('拆包工坊', 'Pack Atelier')}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="segmented" role="group" aria-label={tx('抽取数量', 'Draw count')}>
            <button aria-pressed={count === 1} onClick={() => phase === 'sealed' && setCount(1)}>
              {tx('单抽 ×1', 'Single ×1')}
            </button>
            <button aria-pressed={count === 10} onClick={() => phase === 'sealed' && setCount(10)}>
              {tx('十连 ×10（保 SR+）', 'Folio ×10 (SR+)')}
            </button>
          </div>
          <Link to="/cabinet" className="btn btn-sm">
            <Icon name="gift" size={15} className="text-brass" />
            {tx('补给配给', 'Supply Desk')}
          </Link>
        </div>
      </header>

      {phase !== 'reveal' ? (
          <motion.div
            key="atelier"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0.7, 0.1, 1] }}
            className="grid gap-6 lg:grid-cols-[290px_1fr_300px] xl:grid-cols-[320px_1fr_320px]"
          >
            {/* Left column (desktop) / Top strip (mobile): 10 Pack Editions */}
            <aside className="order-2 min-w-0 lg:order-1">
              <div className="eyebrow mb-3 flex items-center justify-between">
                <span>{tx('十款专题铝箔包', '10 Curated Editions')}</span>
                <span className="num">{PACKS.length}</span>
              </div>
              <div className="scroll-x -mx-4 flex gap-2.5 px-4 pb-2 lg:mx-0 lg:max-h-[640px] lg:flex-col lg:overflow-y-auto lg:px-0 lg:pr-1">
                {PACKS.map((p) => {
                  const active = p.id === pack.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => selectPack(p.id)}
                      aria-pressed={active}
                      className={`group flex w-[228px] shrink-0 items-center gap-3 rounded-2xl border p-2.5 text-left transition-all lg:w-full ${
                        active
                          ? 'border-[var(--brass)] bg-[color-mix(in_oklab,var(--brass)_11%,var(--surface))]'
                          : 'border-line bg-[var(--surface)] hover:border-[var(--hairline-2)]'
                      }`}
                    >
                      <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-black">
                        <img src={asset(p.cover)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="truncate font-display text-[15px]">{pick(lang, p.nameZh, p.nameEn)}</span>
                          <span className="num flex shrink-0 items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[11px] text-ink-2">
                            <Icon name="ticket" size={11} className="text-brass" />
                            {p.cost}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] text-ink-3">
                          {p.regime && <RegimeGlyph glyph={REGIME_STYLE[p.regime].glyph} color={REGIME_STYLE[p.regime].color} size={9} />}
                          <span className="truncate">{pick(lang, p.taglineZh, p.taglineEn)}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Center: Interactive 3D Foil Pack & Tear Ritual */}
            <section className="panel frame-fine relative order-1 flex min-h-[480px] min-w-0 flex-col overflow-hidden sm:min-h-[560px] lg:order-2 lg:min-h-[640px]">
              {/* Dynamic ambient light burst behind pack */}
              <div
                className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                style={{
                  opacity: phase === 'burst' ? 0.95 : 0.16 + tear * 0.65,
                  background: `radial-gradient(360px circle at 50% 34%, ${phase === 'burst' ? beam.hex : 'rgba(217,187,128,0.28)'}, transparent 72%)`,
                }}
              />
              {phase === 'burst' && topRarity === 'UR' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.92, 0.25] }}
                  transition={{ duration: 0.95, times: [0, 0.42, 1] }}
                  className="pointer-events-none absolute inset-0 z-20 bg-[#fffaf0]"
                />
              )}

              {/* Top instruction bar inside stage */}
              <div className="relative z-10 flex items-center justify-between gap-3 px-4 pt-4 text-[12px] text-ink-3 sm:px-5">
                <span className="flex min-w-0 items-center gap-2">
                  <Icon name="rotate" size={14} className="shrink-0 text-brass" />
                  <span className="truncate">{tx('拖拽包身 360° 翻转把玩（背面印有配比与条码）', 'Drag body 360° to inspect front & assay back')}</span>
                </span>
                <span className="num shrink-0 whitespace-nowrap uppercase tracking-widest text-brass">
                  {count === 10 ? 'FOLIO ×10' : 'SINGLE ×1'}
                </span>
              </div>

              {/* 3D WebGL viewport (or static crisp card if reduced-motion) */}
              <div className="relative min-h-0 flex-1">
                {reduce ? (
                  <div className="flex h-full items-center justify-center p-8">
                    <div className="relative aspect-[3/4.2] w-[230px] overflow-hidden rounded-2xl border border-[var(--brass)] shadow-2xl">
                      <img src={asset(pack.cover)} alt={pack.nameZh} className="h-full w-full object-cover" />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-4 text-center text-[#ece7dd]">
                        <div className="font-display text-[20px]">{pick(lang, pack.nameZh, pack.nameEn)}</div>
                        <div className="mt-0.5 text-[11.5px] text-white/65">{pick(lang, pack.taglineZh, pack.taglineEn)}</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <Pack3DStage
                    pack={pack}
                    tear={tear}
                    opened={phase === 'burst'}
                    topRarity={topRarity}
                    onTearChange={setTear}
                    onTearCommit={() => commitOpen()}
                  />
                )}

                {/* Subtle perforation hint aligned with top seal */}
                {!reduce && phase === 'sealed' && (
                  <div className="pointer-events-none absolute inset-x-0 top-[18%] flex justify-center">
                    <div className="flex items-center gap-2 rounded-full border border-[color-mix(in_oklab,var(--brass)_45%,transparent)] bg-[color-mix(in_oklab,var(--bg)_72%,transparent)] px-3.5 py-1 text-[11.5px] text-brass backdrop-blur-md">
                      <Icon name="arrowRight" size={13} />
                      <span>{tear > 0.04 ? tx(`撕封进度 ${Math.round(tear * 100)}%`, `Tearing ${Math.round(tear * 100)}%`) : tx('沿顶部封口横向滑动撕开', 'Swipe across top seal to tear open')}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom tactile tear track & primary draw controls */}
              <div className="relative z-10 border-t border-line bg-[color-mix(in_oklab,var(--surface)_88%,transparent)] p-4 backdrop-blur-md sm:px-6">
                <div className="mx-auto flex max-w-[540px] flex-col gap-3">
                  {/* Accessible tactile slide-to-tear track */}
                  <div className="relative flex h-11 items-center rounded-full border border-line bg-[var(--surface-2)] px-3">
                    <div
                      className="pointer-events-none absolute inset-y-0 left-0 rounded-full"
                      style={{
                        width: `${Math.max(8, tear * 100)}%`,
                        background: 'linear-gradient(90deg, color-mix(in oklab, var(--brass) 28%, transparent), color-mix(in oklab, var(--brass) 55%, transparent))',
                      }}
                    />
                    <span className="pointer-events-none relative z-10 flex-1 text-center text-[12.5px] text-ink-2">
                      {canAfford
                        ? tx(`向右拉动封条撕开 · 消耗 ${totalCost} 补给券`, `Slide seal right to tear · ${totalCost} ticket(s)`)
                        : tx(`补给券不足（需 ${totalCost} 张）`, `Insufficient tickets (need ${totalCost})`)}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(tear * 100)}
                      disabled={!canAfford || phase !== 'sealed'}
                      aria-label={tx('滑动撕开卡包封口', 'Slide to tear booster seal')}
                      onChange={(e) => {
                        const v = Number(e.target.value) / 100;
                        setTear(v);
                        if (v >= 0.82) commitOpen();
                      }}
                      onPointerUp={() => {
                        if (phase === 'sealed' && tear < 0.82) setTear(0);
                      }}
                      className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[12.5px] text-ink-3">
                      <span className="font-display text-[15px] text-ink">{pick(lang, pack.nameZh, pack.nameEn)}</span>
                      <span className="mx-2">·</span>
                      <span className="num">{tx(`余券 ${tickets}`, `${tickets} tickets`)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        className="btn btn-sm"
                        disabled={tickets < pack.cost || phase !== 'sealed'}
                        onClick={() => commitOpen(1)}
                      >
                        <Icon name="ticket" size={15} className="text-brass" />
                        {tx(`单抽 (${pack.cost})`, `Draw ×1 (${pack.cost})`)}
                      </button>
                      <button
                        className="btn btn-sm btn-primary"
                        disabled={tickets < pack.cost * 10 || phase !== 'sealed'}
                        onClick={() => commitOpen(10)}
                      >
                        <Icon name="sparkle" size={15} />
                        {tx(`十连拆封 (${pack.cost * 10})`, `Open ×10 (${pack.cost * 10})`)}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Right column: Graduated Pity Burette & Assay Odds */}
            <aside className="order-3 flex min-w-0 flex-col gap-4">
              {/* Pity Burette Instrument */}
              <div className="panel p-5">
                <div className="eyebrow mb-1">Assay Burette · {tx('保底刻度管', 'Pity Gauge')}</div>
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-[20px]">{tx('SSR / UR 保底', 'SSR / UR Guarantee')}</span>
                  <span className="num text-[18px] text-brass">
                    {pity} <span className="text-[12px] text-ink-3">/ {PITY_LIMIT}</span>
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] text-ink-3">
                  {tx(`再抽 ${PITY_LIMIT - pity} 次必得晶格全息 (SSR) 或孤品 (UR)；任意包型共享保底计数。`, `Guaranteed SSR or UR within ${PITY_LIMIT - pity} draw(s). Shared across all editions.`)}
                </p>

                {/* Vertical/horizontal graduated glass tube visual */}
                <div className="mt-4 rounded-xl border border-line bg-[var(--surface-2)] p-3.5">
                  <div className="relative h-4 overflow-hidden rounded-full border border-line bg-[var(--bg)]">
                    <motion.div
                      className="absolute inset-y-0 left-0 rounded-full"
                      animate={{ width: `${Math.min(100, (pity / PITY_LIMIT) * 100)}%` }}
                      transition={{ type: 'spring', stiffness: 220, damping: 28 }}
                      style={{
                        background: 'linear-gradient(90deg, rgba(184,151,90,0.45), var(--brass), var(--brass-2))',
                        boxShadow: '0 0 14px rgba(217,187,128,0.45)',
                      }}
                    />
                  </div>
                  <div className="num mt-2 flex justify-between text-[10px] text-ink-3">
                    <span>0</span>
                    <span>10</span>
                    <span>20</span>
                    <span>30</span>
                    <span className="text-brass">40 MAX</span>
                  </div>
                </div>
              </div>

              {/* Odds & Edition Assay */}
              <div className="panel p-5">
                <button
                  onClick={() => setShowOdds((v) => !v)}
                  className="flex w-full items-center justify-between text-left lg:pointer-events-none"
                  aria-expanded={showOdds}
                >
                  <div>
                    <div className="eyebrow mb-1">Assay Table · {tx('稀缺度配比', 'Drop Distribution')}</div>
                    <div className="font-display text-[18px]">{pick(lang, pack.nameZh, pack.nameEn)}</div>
                  </div>
                  <Icon name="chevronDown" size={17} className={`text-ink-3 transition-transform lg:hidden ${showOdds ? 'rotate-180' : ''}`} />
                </button>

                <div className={`mt-4 space-y-2.5 ${showOdds ? 'block' : 'hidden lg:block'}`}>
                  {(['UR', 'SSR', 'SR', 'R', 'N'] as Rarity[]).map((r) => {
                    const pct = pack.rates[r] * 100;
                    return (
                      <div key={r} className="flex items-center gap-3 text-[13px]">
                        <Seal r={r} className="w-10 shrink-0" />
                        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
                          <div
                            className="absolute inset-y-0 left-0 rounded-full"
                            style={{ width: `${Math.min(100, pct * 2.2)}%`, background: r === 'UR' || r === 'SSR' ? 'var(--brass-2)' : 'var(--ink-3)' }}
                          />
                        </div>
                        <span className="num w-12 text-right text-ink-2">{pct.toFixed(0)}%</span>
                      </div>
                    );
                  })}
                  <div className="rule my-3" />
                  <p className="text-[12px] leading-relaxed text-ink-3">
                    {pack.boost
                      ? tx('专题定向包：命中对应稀缺度时，65% 权重优先抽取本专题成矿带或特征标本；重复标本自动转化为晶尘（', 'Thematic boost: 65% weight toward matching regime/trait specimens. Duplicates crystallize into ')
                      : tx('标准均衡包：79 件世界级标本等权投放；重复标本自动转化为晶尘（', 'Balanced pool across all 79 specimens. Duplicates crystallize into ')}
                    <span className="num text-ink-2">{dust}</span> {tx('当前晶尘）。', 'dust held).')}
                  </p>
                </div>
              </div>
            </aside>
          </motion.div>
        ) : (
          /* ==========================================================================
             Reveal Stage — Single Ceremony & 10-Pull Folio Spread
             ========================================================================== */
          <motion.section
            key="reveal"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, ease: [0.2, 0.7, 0.1, 1] }}
            className="panel p-5 sm:p-8 lg:p-10"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
              <div>
                <div className="eyebrow mb-1">
                  {pick(lang, pack.nameZh, pack.nameEn)} · {results.length === 1 ? tx('单件揭示', 'Single Specimen') : tx('十连典藏揭示', 'Ten-Specimen Folio')}
                </div>
                <h2 className="h-display text-[26px] sm:text-[32px]">
                  {allFlipped
                    ? tx(`新收录 ${newCount} 件 · 转化晶尘 +${gainedDust}`, `${newCount} newly catalogued · +${gainedDust} crystal dust`)
                    : tx('轻触卡背翻开标本，或按稀缺度依次全翻', 'Tap any card back to reveal, or unveil in rarity order')}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!allFlipped && results.length > 1 && (
                  <button className="btn btn-primary" onClick={revealAll}>
                    <Icon name="sparkle" size={16} />
                    {tx('全部依次翻开', 'Reveal All (N → UR)')}
                  </button>
                )}
                {allFlipped && (
                  <>
                    <button
                      className="btn btn-primary"
                      disabled={tickets < pack.cost * count}
                      onClick={() => {
                        resetToAtelier();
                        window.setTimeout(() => commitOpen(count), 40);
                      }}
                    >
                      <Icon name="pack" size={16} />
                      {tx(`再拆 ${count === 10 ? '十连' : '一包'} (${pack.cost * count})`, `Open ×${count} Again (${pack.cost * count})`)}
                    </button>
                    <button className="btn" onClick={resetToAtelier}>
                      <Icon name="arrowLeft" size={16} />
                      {tx('返回工坊', 'Back to Atelier')}
                    </button>
                  </>
                )}
              </div>
            </div>

            {results.length === 1 ? (
              /* Single pull showcase */
              (() => {
                const r = results[0];
                const sp = SPECIMEN_BY_ID.get(r.id)!;
                const isOpen = !!flipped[0];
                return (
                  <div className="grid items-center gap-8 py-4 md:grid-cols-[320px_1fr] lg:mx-auto lg:max-w-[820px]">
                    <div className="mx-auto w-full max-w-[300px]">
                      <FlipCard
                        result={r}
                        flipped={isOpen}
                        onFlip={() => setFlipped({ 0: true })}
                        onInspect={() => openDossier(sp.id)}
                      />
                    </div>
                    <div>
                      <div className="mb-3 flex flex-wrap items-center gap-2.5">
                        <span className="num text-[12px] text-ink-3">№ {pad3(sp.no)}</span>
                        <Seal r={sp.rarity} />
                        {r.isNew ? (
                          <span className="rounded-full border border-[var(--brass)] bg-[color-mix(in_oklab,var(--brass)_16%,transparent)] px-2.5 py-0.5 text-[11px] font-medium text-brass">
                            {tx('首次收录 NEW', 'NEW ACQUISITION')}
                          </span>
                        ) : (
                          <span className="num rounded-full border border-line px-2.5 py-0.5 text-[11px] text-ink-3">
                            +{r.dust} {tx('晶尘', 'Dust')}
                          </span>
                        )}
                      </div>
                      <h3 className="h-display text-[30px] sm:text-[36px]">{pick(lang, sp.nameZh, sp.nameEn)}</h3>
                      <p className="label-serif mt-1 text-[16px]">{lang === 'zh' ? sp.nameEn : sp.nameZh}</p>
                      <p className="num mt-4 text-[13px] text-ink-2">{sp.formula}</p>
                      <p className="prose-soft mt-3 text-[14px] italic">“{pick(lang, sp.quoteZh, sp.quoteEn)}”</p>
                      <div className="mt-6 flex flex-wrap gap-2">
                        <button className="btn btn-primary" onClick={() => openDossier(sp.id)}>
                          {tx('查阅科学展签', 'Scientific Dossier')}
                          <Icon name="arrowRight" size={15} />
                        </button>
                        <button className="btn" onClick={() => openLoupe(sp.id, 'micro')}>
                          <Icon name="polar" size={16} />
                          {tx('偏光镜下观察', 'Polarizing Stage')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              /* Ten-pull responsive editorial spread */
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 lg:gap-5">
                {results.map((r, i) => (
                  <motion.div
                    key={`${r.id}-${i}`}
                    initial={{ opacity: 0, y: 18, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: i * 0.045, duration: 0.36, ease: [0.2, 0.7, 0.1, 1] }}
                  >
                    <FlipCard
                      result={r}
                      flipped={!!flipped[i]}
                      onFlip={() => {
                        if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(RARITY_RANK[r.rarity] >= 3 ? [10, 18, 14] : 6);
                        setFlipped((prev) => ({ ...prev, [i]: true }));
                      }}
                      onInspect={() => openDossier(r.id)}
                    />
                  </motion.div>
                ))}
              </div>
            )}
          </motion.section>
        )}
    </div>
  );
}

/** 3D Y-axis flip card between embossed CardBack (with rarity edge aura) and SpecimenCard. */
function FlipCard({
  result,
  flipped,
  onFlip,
  onInspect,
}: {
  result: PullResult;
  flipped: boolean;
  onFlip: () => void;
  onInspect: () => void;
}) {
  const tx = useTx();
  const sp = SPECIMEN_BY_ID.get(result.id)!;
  const aura =
    result.rarity === 'UR'
      ? '0 0 28px rgba(246, 232, 188, 0.55), 0 0 0 1.5px rgba(246, 232, 188, 0.75)'
      : result.rarity === 'SSR'
        ? '0 0 22px rgba(154, 216, 255, 0.36), 0 0 0 1px rgba(185, 162, 201, 0.65)'
        : result.rarity === 'SR'
          ? '0 0 16px rgba(184, 151, 90, 0.28), 0 0 0 1px rgba(184, 151, 90, 0.5)'
          : undefined;

  return (
    <div className="relative" style={{ perspective: 1100 }}>
      <motion.div
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative aspect-[5/7] w-full"
      >
        {/* Front of physical unflipped state = CardBack */}
        <button
          type="button"
          onClick={onFlip}
          aria-label={tx('点击翻开标本卡', 'Flip specimen card')}
          style={{ backfaceVisibility: 'hidden', boxShadow: aura, containerType: 'inline-size' }}
          className={`absolute inset-0 block h-full w-full cursor-pointer rounded-[12px] text-left transition-transform hover:scale-[1.02] ${flipped ? 'pointer-events-none' : ''}`}
        >
          <CardBack />
          {RARITY_RANK[result.rarity] >= 2 && (
            <span className="num absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] tracking-widest text-[#ebd094] backdrop-blur">
              {result.rarity === 'UR' ? 'SINGULARITY' : result.rarity === 'SSR' ? 'PRISMATIC' : 'ETCHED'}
            </span>
          )}
        </button>

        {/* Back of flip = Revealed SpecimenCard */}
        <div
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          className={`absolute inset-0 ${flipped ? '' : 'pointer-events-none'}`}
        >
          <SpecimenCard s={sp} onClick={onInspect} />
          <div className="pointer-events-none absolute right-3.5 top-[41%] z-20">
            {result.isNew ? (
              <span className="rounded bg-[var(--brass)] px-1.5 py-0.5 font-mono text-[9.5px] font-bold tracking-wider text-[var(--brass-ink)] shadow-md">
                NEW
              </span>
            ) : (
              <span className="num rounded border border-white/15 bg-black/75 px-1.5 py-0.5 text-[9.5px] text-white/85 backdrop-blur">
                +{result.dust}
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
