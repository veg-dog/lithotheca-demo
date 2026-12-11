import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SPECIMEN_BY_ID, RARITY_RANK } from '@/data';
import type { Rarity } from '@/data/types';
import { Icon } from '@/components/Icon';
import { Gauge, Seal } from '@/components/ui';
import { CardBack, SpecimenCard } from '@/components/SpecimenCard';
import { Pack3D, RARITY_GLOW, type PackControl } from '@/features/pack/Pack3D';
import { PACKS, PITY_LIMIT, type PackDef } from '@/lib/gacha';
import { asset, pick } from '@/lib/format';
import { useInView, useIsShortLandscape, useLang, usePageVisible, useReducedMotion, useTx, useKey, useScrollLock } from '@/lib/hooks';
import { useOpenDossier } from '@/lib/nav';
import { useGame, useUI, type PullResult } from '@/store';

type Phase = 'idle' | 'ready' | 'torn' | 'reveal';

export default function Packs() {
  const tx = useTx();
  const lang = useLang();
  const reduce = useReducedMotion();
  const shortLandscape = useIsShortLandscape();
  const visible = usePageVisible();
  const [stageRef, inView] = useInView<HTMLDivElement>({ rootMargin: '0px' });
  const [pack, setPack] = useState<PackDef>(PACKS[0]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [results, setResults] = useState<PullResult[]>([]);
  const tickets = useGame((s) => s.tickets);
  const pity = useGame((s) => s.pity);
  const birth = useGame((s) => s.birth);
  const lastDaily = useGame((s) => s.lastDaily);
  const open = useGame((s) => s.open);
  const claimDaily = useGame((s) => s.claimDaily);
  const notify = useUI((s) => s.notify);

  const ctl = useRef<PackControl>({ rotY: 0, rotX: 0, velY: 0, dragging: false, tear: 0, torn: false, glow: 0, glowColor: '#f3ead8', pointer: [0, 0] });
  const drag = useRef({ x: 0, y: 0, lastX: 0, t: 0, startTear: 0, active: false, lockedAxis: null as 'x' | 'y' | null, mode: 'rotate' as 'rotate' | 'tear' });
  const [tearUI, setTearUI] = useState(0);

  const best: Rarity = useMemo(() => results.reduce<Rarity>((b, r) => (RARITY_RANK[r.rarity] > RARITY_RANK[b] ? r.rarity : b), 'N'), [results]);
  const canDaily = lastDaily !== new Date().toISOString().slice(0, 10);

  const start = (count: 1 | 10) => {
    const cost = pack.cost * count;
    if (tickets < cost) { notify(tx(`补给券不足（需要 ${cost} 张）`, `Not enough tickets (need ${cost})`)); return; }
    const res = open(pack, count);
    if (!res) return;
    setResults(res);
    const top = res.reduce<Rarity>((b, r) => (RARITY_RANK[r.rarity] > RARITY_RANK[b] ? r.rarity : b), 'N');
    Object.assign(ctl.current, { tear: 0, torn: false, glow: 0, glowColor: RARITY_GLOW[top], velY: 0 });
    setTearUI(0);
    if (reduce) { setPhase('reveal'); return; }
    // present the front face before tearing
    ctl.current.rotY = Math.round(ctl.current.rotY / (Math.PI * 2)) * Math.PI * 2;
    ctl.current.rotX = 0;
    setPhase('ready');
  };

  const completeTear = () => {
    if (ctl.current.torn) return;
    ctl.current.tear = 1;
    ctl.current.torn = true;
    setPhase('torn');
    navigator.vibrate?.([10, 40, 18]);
    setTimeout(() => setPhase('reveal'), RARITY_RANK[best] >= 4 ? 1500 : 1050);
  };

  const finish = () => {
    setPhase('idle');
    setResults([]);
    Object.assign(ctl.current, { tear: 0, torn: false, glow: 0 });
    setTearUI(0);
  };

  /* ---------- drag layer: rotate (idle, horizontal only on touch so vertical scroll works) or tear (ready) ---------- */
  const onPointerDown = (e: React.PointerEvent) => {
    const d = drag.current;
    d.x = d.lastX = e.clientX; d.y = e.clientY; d.t = performance.now();
    d.mode = phase === 'ready' ? 'tear' : 'rotate';
    d.startTear = ctl.current.tear;
    d.active = true;
    d.lockedAxis = e.pointerType === 'mouse' || d.mode === 'tear' ? 'x' : null;
    if (d.lockedAxis === 'x') {
      try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ignore */ }
      ctl.current.dragging = d.mode === 'rotate';
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    ctl.current.pointer = [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)];
    const d = drag.current;
    if (!d.active) return;
    if (!(e.buttons & 1) && e.pointerType === 'mouse') return;

    // On touch in idle mode, wait until gesture direction is clear so vertical page scroll is never hijacked
    if (d.lockedAxis === null) {
      const adx = Math.abs(e.clientX - d.x);
      const ady = Math.abs(e.clientY - d.y);
      if (adx < 6 && ady < 6) return;
      if (ady > adx) {
        d.lockedAxis = 'y';
        d.active = false;
        ctl.current.dragging = false;
        return;
      }
      d.lockedAxis = 'x';
      try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ignore */ }
      ctl.current.dragging = d.mode === 'rotate';
    }
    if (d.lockedAxis !== 'x') return;

    if (d.mode === 'rotate' && phase === 'idle') {
      const dx = e.clientX - d.lastX;
      ctl.current.rotY += dx * 0.012;
      ctl.current.rotX = Math.max(-0.6, Math.min(0.6, (e.clientY - d.y) * 0.004));
      ctl.current.velY = dx * 0.012 * 0.6;
      d.lastX = e.clientX;
    } else if (d.mode === 'tear' && phase === 'ready') {
      const p = Math.max(0, Math.min(1, d.startTear + Math.abs(e.clientX - d.x) / (r.width * 0.55)));
      ctl.current.tear = p;
      setTearUI(p);
      if (p >= 0.98) completeTear();
    }
  };
  const onPointerUp = () => {
    const d = drag.current;
    d.active = false;
    d.lockedAxis = null;
    ctl.current.dragging = false;
    if (d.mode === 'tear' && phase === 'ready') {
      if (ctl.current.tear >= 0.6) completeTear();
      else {
        // spring back
        const from = ctl.current.tear;
        const t0 = performance.now();
        const step = (t: number) => {
          const k = Math.min(1, (t - t0) / 260);
          ctl.current.tear = from * (1 - k * (2 - k));
          setTearUI(ctl.current.tear);
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    }
  };

  useKey(' ', (e) => { if (phase === 'ready') { e.preventDefault(); completeTear(); } }, phase === 'ready');

  const active = inView && visible && phase !== 'reveal';
  const soulLocked = pack.id === 'soul' && !birth;

  return (
    <div className="mx-auto max-w-[1600px] px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10">
      <header className={`${shortLandscape ? 'mb-3' : 'mb-5 sm:mb-6'} flex flex-wrap items-end justify-between gap-3`}>
        <div>
          <div className="eyebrow mb-2">Pack Atelier · {tx('拆包工坊', 'Booster atelier')}</div>
          <h1 className={`h-display ${shortLandscape ? 'text-[30px]' : 'text-[34px] sm:text-[52px]'}`}>{tx('拆包', 'Packs')}</h1>
        </div>
        {canDaily && (
          <button className="btn btn-sm sm:min-h-[44px] sm:px-[18px] sm:text-[14px]" onClick={() => { claimDaily() && notify(tx('已领取今日补给 · 补给券 +5', 'Daily supply claimed · +5 tickets')); }}>
            <Icon name="gift" size={17} className="text-brass" />{tx('领取今日补给 +5', 'Claim daily +5')}
          </button>
        )}
      </header>

      <div className={`grid gap-5 lg:grid-cols-[220px_1fr_340px] lg:gap-8 xl:grid-cols-[260px_1fr_360px] ${shortLandscape ? 'grid-cols-[1fr_290px]' : 'grid-cols-1'}`}>
        {/* Pack shelf */}
        <aside className={`min-w-0 max-w-full lg:order-1 ${shortLandscape ? 'order-3 col-span-2 lg:col-span-1' : 'order-2'}`}>
          <div className="eyebrow mb-3 hidden lg:block">{tx('补给系列', 'Series')}</div>
          <div className="scroll-x scroll-fade-x -mx-4 px-4 lg:mx-0 lg:max-h-[calc(100dvh-220px)] lg:overflow-y-auto lg:px-0 lg:pr-1">
            <div className="flex gap-2.5 lg:flex-col lg:gap-1.5">
              {PACKS.map((p) => (
                <button key={p.id} disabled={phase !== 'idle'} onClick={() => setPack(p)} aria-pressed={pack.id === p.id}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl border p-2 text-left transition-all disabled:opacity-50 lg:w-full lg:gap-3 ${pack.id === p.id ? 'border-[var(--brass)] bg-[color-mix(in_oklab,var(--brass)_8%,transparent)]' : 'border-transparent hover:border-line'}`}>
                  <img src={asset(p.cover)} alt="" className="h-[52px] w-[39px] shrink-0 rounded-md object-cover sm:h-[60px] sm:w-[45px]" loading="lazy" />
                  <span className="min-w-0 pr-2">
                    <span className="block whitespace-nowrap font-display text-[14px] sm:text-[15px]">{pick(lang, p.nameZh, p.nameEn)}</span>
                    <span className="num block text-[11px] text-ink-3">{p.cost} × <Icon name="ticket" size={12} className="inline align-[-2px]" /></span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Stage + mobile quick-draw bar */}
        <section className="order-1 min-w-0 max-w-full lg:order-2">
          <div ref={stageRef} className={`relative overflow-hidden rounded-[22px] border border-line ${shortLandscape ? 'h-[calc(100dvh-160px)] min-h-[240px]' : 'h-[min(46dvh,430px)] sm:h-[min(56dvh,560px)] lg:h-[calc(100dvh-200px)] lg:max-h-[780px]'}`}
            style={{ background: 'radial-gradient(60% 50% at 50% 42%, color-mix(in oklab, var(--brass) 10%, transparent), transparent 70%), var(--bg-2)' }}>
            <div className="absolute inset-0" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
              style={{ cursor: phase === 'ready' ? 'col-resize' : 'grab', touchAction: phase === 'ready' ? 'none' : 'pan-y' }}>
              <Pack3D pack={pack} ctl={ctl} active={active} lockTouch={phase === 'ready'} tear={tearUI} />
            </div>
            {/* pedestal shadow */}
            <div className="pointer-events-none absolute bottom-[9%] left-1/2 h-6 w-[38%] -translate-x-1/2 rounded-[50%] bg-black/40 blur-xl" />

            <AnimatePresence>
              {phase === 'ready' && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-x-0 top-4 flex flex-col items-center gap-2.5 sm:top-5 sm:gap-3">
                  <span className="rounded-full bg-black/55 px-4 py-1.5 text-[12.5px] text-white/90 backdrop-blur sm:py-2 sm:text-[13px]">{tx('沿封口横向滑动，撕开卡包', 'Swipe along the seal to tear it open')}</span>
                  <div className="h-[3px] w-[160px] overflow-hidden rounded-full bg-white/15 sm:w-[180px]"><div className="h-full rounded-full bg-[var(--brass-2)]" style={{ width: `${tearUI * 100}%` }} /></div>
                  {!reduce && (
                    <motion.span className="mt-0.5 text-white/70" animate={{ x: [-40, 40, -40] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}><Icon name="hand" size={20} /></motion.span>
                  )}
                </motion.div>
              )}
              {phase === 'torn' && (
                <motion.div key="flash" className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.9, 0] }} transition={{ duration: 1.1, times: [0, 0.35, 1] }}
                  style={{ background: `radial-gradient(circle at 50% 30%, ${RARITY_GLOW[best]}, transparent 60%)`, mixBlendMode: 'screen' }} />
              )}
            </AnimatePresence>

            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between text-[11.5px] text-ink-3 sm:bottom-4 sm:left-4 sm:right-4">
              <span>{phase === 'idle' ? tx('左右滑动 360° 翻转把玩', 'Swipe horizontally to turn over') : phase === 'ready' ? tx('横向划开或点击右侧按钮', 'Swipe across or tap Tear now') : ''}</span>
              {phase === 'ready' && <button className="btn btn-sm pointer-events-auto bg-[var(--surface)]" onClick={completeTear}>{tx('直接撕开', 'Tear now')}</button>}
            </div>
          </div>

          {/* Mobile & tablet above-the-fold primary draw bar */}
          {!shortLandscape && (
            <div className="mt-3.5 grid grid-cols-2 gap-2.5 lg:hidden">
              <button className="btn" disabled={phase !== 'idle' || tickets < pack.cost} onClick={() => start(1)}>
                {tx('单抽', 'Single')}<span className="num text-ink-3">· {pack.cost}</span>
              </button>
              <button className="btn btn-primary" disabled={phase !== 'idle' || tickets < pack.cost * 10} onClick={() => start(10)}>
                {tx('十连', '10 pulls')}<span className="num opacity-75">· {pack.cost * 10}</span>
              </button>
            </div>
          )}
        </section>

        {/* Info + actions */}
        <aside className={`min-w-0 max-w-full lg:order-3 ${shortLandscape ? 'order-2' : 'order-3'}`}>
          <div className="panel p-5 sm:p-6">
            <div className="eyebrow mb-2">{tx('当前补给', 'Selected')}</div>
            <h2 className="font-display text-[26px] leading-tight">{pick(lang, pack.nameZh, pack.nameEn)}</h2>
            <p className="label-serif mt-1 text-[14px]">{lang === 'zh' ? pack.nameEn : pack.nameZh}</p>
            <p className="prose-soft mt-3 text-[13.5px]">{pick(lang, pack.taglineZh, pack.taglineEn)}</p>
            {soulLocked && <p className="mt-3 rounded-lg border border-dashed border-line p-3 text-[12.5px] text-ink-3">{tx('尚未测定本命标本 —— 此时按全库均衡投放。可在「档案」中测定。', 'No kindred specimen yet — draws are balanced. Set one in Cabinet.')}</p>}

            <div className="mt-5 space-y-1.5">
              {(['UR', 'SSR', 'SR', 'R', 'N'] as Rarity[]).map((r) => (
                <div key={r} className="grid grid-cols-[44px_1fr_44px] items-center gap-3 text-[12px]">
                  <Seal r={r} />
                  <div className="h-[5px] overflow-hidden rounded-full bg-[var(--surface-2)]"><div className="h-full rounded-full" style={{ width: `${pack.rates[r] * 100 * 2}%`, background: r === 'N' ? 'var(--ink-3)' : 'var(--brass)', opacity: 0.4 + RARITY_RANK[r] * 0.15 }} /></div>
                  <span className="num text-right text-ink-2">{(pack.rates[r] * 100).toFixed(0)}%</span>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <div className="mb-2 flex justify-between text-[12px]"><span className="text-ink-3">{tx('SSR 保底进度', 'SSR pity')}</span><span className="num">{pity} / {PITY_LIMIT}</span></div>
              <Gauge value={pity} max={PITY_LIMIT} ticks={8} />
              <p className="mt-2 text-[11.5px] text-ink-3">{tx(`至多再 ${PITY_LIMIT - pity} 抽必得 SSR 或以上 · 十连必含 SR+`, `SSR+ within ${PITY_LIMIT - pity} pulls · 10× always has SR+`)}</p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2">
              <button className="btn" disabled={phase !== 'idle' || tickets < pack.cost} onClick={() => start(1)}>
                {tx('单抽', 'Single')}<span className="num text-ink-3">· {pack.cost}</span>
              </button>
              <button className="btn btn-primary" disabled={phase !== 'idle' || tickets < pack.cost * 10} onClick={() => start(10)}>
                {tx('十连', '10 pulls')}<span className="num opacity-70">· {pack.cost * 10}</span>
              </button>
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-ink-3"><Icon name="ticket" size={14} />{tx('持有补给券', 'Tickets held')} <span className="num text-ink">{tickets}</span></div>
          </div>
        </aside>
      </div>

      <Reveal open={phase === 'reveal'} results={results} onDone={finish} onAgain={(n) => { finish(); setTimeout(() => start(n), 60); }} count={results.length as 1 | 10} pack={pack} />
    </div>
  );
}

/* ---------------- Reveal ritual ---------------- */
const BACK_GLOW: Record<Rarity, string> = {
  N: '0 0 0 1px rgba(255,255,255,.06)',
  R: '0 0 26px -6px rgba(220,226,235,.55)',
  SR: '0 0 34px -4px rgba(217,187,128,.75)',
  SSR: '0 0 40px -2px rgba(160,200,255,.8), 0 0 70px -10px rgba(220,160,255,.6)',
  UR: '0 0 50px 2px rgba(255,255,255,.9), 0 0 110px -10px rgba(255,230,200,.8)',
};

function Reveal({ open, results, onDone, onAgain, count, pack }: { open: boolean; results: PullResult[]; onDone: () => void; onAgain: (n: 1 | 10) => void; count: 1 | 10; pack: PackDef }) {
  const tx = useTx();
  const lang = useLang();
  const reduce = useReducedMotion();
  const tickets = useGame((s) => s.tickets);
  const openDossier = useOpenDossier();
  const [flipped, setFlipped] = useState<boolean[]>([]);
  useScrollLock(open);
  useEffect(() => { setFlipped(results.map(() => !!reduce)); }, [results, reduce]);
  useKey('Escape', onDone, open);

  const flip = (i: number) => setFlipped((f) => f.map((v, j) => (j === i ? true : v)));
  const flipAll = () => {
    const order = results.map((r, i) => ({ i, k: RARITY_RANK[r.rarity] })).sort((a, b) => a.k - b.k).filter(({ i }) => !flipped[i]);
    order.forEach(({ i }, n) => setTimeout(() => flip(i), n * (reduce ? 0 : 160) + (RARITY_RANK[results[i].rarity] >= 3 ? 280 : 0)));
  };
  const allOpen = flipped.length > 0 && flipped.every(Boolean);
  const newCount = results.filter((r) => r.isNew).length;
  const dust = results.reduce((a, r) => a + r.dust, 0);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[55] flex flex-col overflow-y-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ background: 'radial-gradient(70% 60% at 50% 35%, rgba(184,151,90,.14), transparent 70%), rgba(6,6,8,.94)', backdropFilter: 'blur(10px)', paddingTop: 'env(safe-area-inset-top)' }}>
          <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 py-6 sm:px-8 sm:py-10">
            <div className="mb-6 flex items-center justify-between text-[#ece7dd]">
              <div>
                <div className="text-[10.5px] uppercase tracking-[0.22em] text-white/40">{pick(lang, pack.nameZh, pack.nameEn)} · {count === 10 ? tx('十连', '10 pulls') : tx('单抽', 'Single')}</div>
                <div className="mt-1 font-display text-[24px] sm:text-[30px]">{allOpen ? tx('本次收获', 'Your haul') : tx('轻触卡牌翻面', 'Tap a card to reveal')}</div>
              </div>
              {!allOpen && <button className="h-10 rounded-full border border-white/20 px-4 text-[13px] text-white/85 hover:bg-white/10" onClick={flipAll}>{tx('全部翻开', 'Reveal all')}</button>}
            </div>

            <div className={`grid flex-1 content-center gap-3 sm:gap-5 ${count === 10 ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5' : 'grid-cols-1 justify-items-center'}`}>
              {results.map((r, i) => {
                const s = SPECIMEN_BY_ID.get(r.id)!;
                const on = flipped[i];
                return (
                  <motion.div key={i} className={count === 1 ? 'w-[min(320px,76vw)]' : 'w-full max-w-[220px] justify-self-center'}
                    initial={reduce ? false : { y: 60, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ delay: i * 0.06, type: 'spring', stiffness: 260, damping: 24 }}>
                    <div className="relative" style={{ perspective: 1200 }}>
                      <motion.div className="relative" style={{ transformStyle: 'preserve-3d' }} animate={{ rotateY: on ? 0 : 180 }} transition={{ duration: reduce ? 0 : 0.7, ease: [0.2, 0.7, 0.1, 1] }}>
                        <div style={{ backfaceVisibility: 'hidden' }}>
                          <SpecimenCard s={s} onClick={on ? () => openDossier(s.id) : undefined} tilt={on} gyro={on && count === 1} />
                        </div>
                        <button className="card-wrap absolute inset-0" style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }} onClick={() => flip(i)} aria-label={tx('翻开', 'Reveal')}>
                          <div className="card" style={{ boxShadow: BACK_GLOW[r.rarity] }}><CardBack /></div>
                        </button>
                      </motion.div>
                    </div>
                    <AnimatePresence>
                      {on && (
                        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 flex h-5 items-center justify-center gap-2 text-[11px]">
                          {r.isNew ? <span className="rounded-full bg-[var(--brass)] px-2 py-0.5 font-semibold tracking-wider text-[#1a1408]">NEW</span>
                            : <span className="num text-white/55">+{r.dust} {tx('晶尘', 'dust')}</span>}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>

            <AnimatePresence>
              {allOpen && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="sticky bottom-0 -mx-4 mt-8 flex flex-col items-center gap-3 border-t border-white/10 bg-[#060608]/88 px-4 py-4 pb-[max(16px,env(safe-area-inset-bottom))] text-[#ece7dd] backdrop-blur-md sm:-mx-8 sm:flex-row sm:justify-between sm:px-8">
                  <div className="text-[13px] text-white/65">
                    {tx('新收录', 'New')} <span className="num text-white">{newCount}</span> · {tx('重复转化晶尘', 'Duplicates → dust')} <span className="num text-white">+{dust}</span>
                  </div>
                  <div className="flex gap-2">
                    <button className="h-11 rounded-full border border-white/20 px-5 text-[14px] hover:bg-white/10 disabled:opacity-40" disabled={tickets < pack.cost * count} onClick={() => onAgain(count)}>{tx('再来一次', 'Again')}</button>
                    <button className="h-11 rounded-full bg-[#d9bb80] px-6 text-[14px] font-medium text-[#1a1408] hover:bg-[#e6cc97]" onClick={onDone}>{tx('收入陈列柜', 'Add to cabinet')}</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
