import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PROVINCE_BY_ID, PROVINCES, SPECIMENS, SPECIMEN_BY_ID, VOLUMES, specimenOfDay } from '@/data';
import { Img, Seal } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { SpecimenCard } from '@/components/SpecimenCard';
import { asset, formatAge, formatAgeRange, midAge, pad3, pick } from '@/lib/format';
import { useLang, useTx } from '@/lib/hooks';
import { useOpenDossier } from '@/lib/nav';
import { dueErrors, useGame, useSettings, useUI } from '@/store';

const fade = (i: number) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.06 * i, duration: 0.6, ease: [0.2, 0.7, 0.1, 1] as const } });

export function Atrium() {
  const tx = useTx();
  const lang = useLang();
  const s = useMemo(() => specimenOfDay(), []);
  const p = PROVINCE_BY_ID.get(s.province)!;
  const open = useOpenDossier();
  const openLoupe = useUI((u) => u.openLoupe);
  const owned = useGame((g) => g.owned);
  const recent = useGame((g) => g.recent);
  const tickets = useGame((g) => g.tickets);
  const errors = useGame((g) => g.errors);
  const visited = useGame((g) => g.visitedProvinces);
  const study = useSettings((x) => x.studyMode);
  const due = dueErrors(errors).length;
  const collected = Object.keys(owned).length;
  const date = new Date().toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="mx-auto max-w-[1600px] px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10">
      {/* Hero — exhibit of the day */}
      <section className="grid gap-6 lg:grid-cols-12 lg:gap-10">
        <motion.div {...fade(0)} className="lg:col-span-7">
          <button className="group relative block w-full overflow-hidden rounded-[18px]" onClick={() => openLoupe(s.id, 'hand')} aria-label={tx('放大查看', 'Open loupe')}>
            <Img src={asset(s.images.hand)} low={asset(s.images.thumb)} alt={s.nameZh} eager className="aspect-[16/10] w-full transition-transform duration-[1.6s] ease-out group-hover:scale-[1.03] lg:aspect-[16/9.5]" />
            <div className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(180deg, transparent 55%, rgba(0,0,0,.55))' }} />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white/85">
              <span className="num text-[11px] tracking-[0.2em]">PLATE № {pad3(s.no)}</span>
              <span className="flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-[12px] backdrop-blur"><Icon name="loupe" size={15} />{tx('放大镜', 'Loupe')}</span>
            </div>
          </button>
        </motion.div>
        <div className="flex flex-col justify-center lg:col-span-5">
          <motion.div {...fade(1)} className="eyebrow mb-4 flex items-center gap-3"><span>{tx('今日特展', 'Exhibit of the day')}</span><span className="h-px w-8 bg-[var(--hairline-2)]" /><span className="normal-case tracking-normal">{date}</span></motion.div>
          <motion.h1 {...fade(2)} className="h-display text-[34px] sm:text-[46px] xl:text-[54px]">{pick(lang, s.nameZh, s.nameEn)}</motion.h1>
          <motion.p {...fade(3)} className="label-serif mt-3 text-[17px]">{lang === 'zh' ? s.nameEn : s.nameZh}</motion.p>
          <motion.p {...fade(4)} className="prose-soft mt-6 max-w-[48ch] font-display text-[17px] italic">“{pick(lang, s.quoteZh, s.quoteEn)}”</motion.p>
          <motion.dl {...fade(5)} className="mt-7 grid grid-cols-3 gap-3 border-y border-line py-4 sm:gap-4">
            <div className="min-w-0"><dt className="eyebrow mb-1">{tx('化学式', 'Formula')}</dt><dd className="num truncate text-[13px]">{s.formula.split(' + ')[0]}</dd></div>
            <div className="min-w-0"><dt className="eyebrow mb-1">{tx('年代', 'Age')}</dt><dd className="num truncate text-[13px]">{formatAgeRange(s.ageMa)}</dd></div>
            <div className="min-w-0"><dt className="eyebrow mb-1">{tx('硬度', 'Mohs')}</dt><dd className="num truncate text-[13px]">{s.optics.mohs}</dd></div>
          </motion.dl>
          <motion.div {...fade(6)} className="mt-3 text-[13px] text-ink-3">{pick(lang, p.nameZh, p.nameEn)}</motion.div>
          <motion.div {...fade(7)} className="mt-7 flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={() => open(s.id)}>{tx('阅览标本档案', 'Read the dossier')}<Icon name="arrowRight" size={16} /></button>
            <Link className="btn" to="/catalogue">{tx('进入典藏', 'Browse catalogue')}</Link>
          </motion.div>
        </div>
      </section>

      {/* Entry points */}
      <section className="mt-14 grid gap-3 sm:grid-cols-3 lg:mt-20">
        <EntryTile to="/study?tab=review" icon="book" eyebrow={tx('研习', 'Study')} title={due ? tx(`今日待复习 ${due} 题`, `${due} cards due today`) : tx('盲测与错题本', 'Blind tests & review')} note={tx('镜下与手标本盲测 · 间隔复习', 'Microscope & hand-specimen quizzes')} />
        <EntryTile to="/packs" icon="pack" eyebrow={tx('补给', 'Supply')} title={tx(`补给券 ${tickets} 张`, `${tickets} tickets in hand`)} note={tx('撕开立体铝箔卡包', 'Tear open a foil booster')} />
        <EntryTile to="/atlas" icon="atlas" eyebrow={tx('图志', 'Atlas')} title={tx(`已探索 ${visited.length} / ${PROVINCES.length} 成矿带`, `${visited.length} / ${PROVINCES.length} provinces explored`)} note={tx('全球六大构造成矿体制', 'Six tectonic metallogenic regimes')} />
      </section>

      {/* Deep time */}
      <DeepTime />

      {/* Recent acquisitions */}
      <section className="mt-16 lg:mt-24">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <div className="eyebrow mb-2">{tx('最近收录', 'Recent acquisitions')}</div>
            <h2 className="h-display text-[28px] sm:text-[34px]">{tx('我的陈列柜', 'Your cabinet')} <span className="num align-middle text-[15px] text-ink-3">{collected} / {SPECIMENS.length}</span></h2>
          </div>
          <Link to="/catalogue?v=world" className="btn btn-sm btn-ghost">{tx('全部', 'All')}<Icon name="arrowRight" size={15} /></Link>
        </div>
        {recent.length ? (
          <div className="scroll-x -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="flex gap-5 pb-4">
              {recent.slice(0, 12).map((id) => { const sp = SPECIMEN_BY_ID.get(id); return sp ? <div key={id} className="w-[168px] shrink-0 sm:w-[200px]"><SpecimenCard s={sp} hd={false} onClick={() => open(id)} /></div> : null; })}
            </div>
          </div>
        ) : (
          <div className="panel flex flex-col items-center gap-4 p-10 text-center">
            <Icon name="pack" size={30} className="text-brass" />
            <p className="prose-soft max-w-[44ch]">{tx('陈列柜还空着。你有开馆赠送的补给券，去撕开第一包吧；也可以打开研习直查先学习。', 'Your cabinet is empty. Use your welcome tickets to open a first pack — or switch on Study Mode to learn straight away.')}</p>
            <div className="flex gap-2"><Link to="/packs" className="btn btn-primary">{tx('撕开第一包', 'Open first pack')}</Link>{!study && <Link to="/catalogue" className="btn">{tx('先逛典藏', 'Browse first')}</Link>}</div>
          </div>
        )}
      </section>

      {/* Volumes */}
      <section className="mt-16 border-t border-line pt-10 lg:mt-24">
        <div className="eyebrow mb-6">{tx('分卷', 'Volumes')}</div>
        <div className="grid gap-8 md:grid-cols-3">
          {VOLUMES.map((v, i) => (
            <Link key={v.id} to={`/catalogue?v=${v.id}`} className="group block">
              <div className="num text-[12px] text-ink-3">VOL. {['I', 'II', 'III'][i]} · {v.count}</div>
              <div className="mt-2 font-display text-[24px] leading-tight transition-colors group-hover:text-brass">{tx(v.zh, v.en)}</div>
              <div className="mt-2 text-[13px] text-ink-3">{tx(v.noteZh, v.noteEn)}</div>
              <div className="mt-4 h-px w-full bg-[var(--hairline)]"><div className="h-px w-0 bg-[var(--brass)] transition-all duration-500 group-hover:w-full" /></div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function EntryTile({ to, icon, eyebrow, title, note }: { to: string; icon: string; eyebrow: string; title: string; note: string }) {
  return (
    <Link to={to} className="panel group flex items-start gap-4 p-5 transition-colors hover:border-[var(--hairline-2)]">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line text-brass"><Icon name={icon} size={20} /></span>
      <span className="min-w-0 flex-1">
        <span className="eyebrow block">{eyebrow}</span>
        <span className="mt-1 block font-display text-[18px] leading-snug">{title}</span>
        <span className="mt-1 block text-[12.5px] text-ink-3">{note}</span>
      </span>
      <Icon name="arrowRight" size={16} className="mt-1 text-ink-3 transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

/** 4.6 Ga deep-time ribbon (sqrt scale) plotting every specimen. */
function DeepTime() {
  const tx = useTx();
  const lang = useLang();
  const owned = useGame((g) => g.owned);
  const study = useSettings((x) => x.studyMode);
  const open = useOpenDossier();
  const nav = useNavigate();
  const [hover, setHover] = useState<string | null>(null);
  const X = (ma: number) => 100 - Math.sqrt(Math.min(4600, Math.max(0, ma)) / 4600) * 100;
  const eons = [[4600, '冥古宙', 'Hadean'], [4000, '太古宙', 'Archean'], [2500, '元古宙', 'Proterozoic'], [538.8, '显生宙', 'Phanerozoic']] as const;
  const hs = hover ? SPECIMEN_BY_ID.get(hover) : null;
  return (
    <section className="mt-16 lg:mt-24">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow mb-2">Deep time</div>
          <h2 className="h-display text-[28px] sm:text-[34px]">{tx('46 亿年时间轴', '4.6 billion years')}</h2>
        </div>
        <div className="min-h-[40px] text-right text-[13px]">
          {hs ? (<><div className="font-display text-[15px]">{(study || owned[hs.id]) ? pick(lang, hs.nameZh, hs.nameEn) : tx('未收录标本', 'Uncatalogued')}</div><div className="num text-ink-3">{formatAgeRange(hs.ageMa)}</div></>) : <span className="text-ink-3">{tx('悬停或轻触标记点', 'Hover or tap a marker')}</span>}
        </div>
      </div>
      <div className="scroll-x scroll-fade-x -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="relative h-[132px] min-w-[680px] select-none sm:h-[120px] sm:min-w-0">
          {eons.map(([ma, zh, en], i) => (
            <div key={en} className="absolute top-0 h-full border-l border-line pl-2" style={{ left: `${X(ma)}%`, width: `${X(i < 3 ? eons[i + 1][0] : 0) - X(ma)}%` }}>
              <span className="eyebrow">{tx(zh, en)}</span>
            </div>
          ))}
          <div className="absolute inset-x-0 top-[70px] h-px bg-[var(--hairline-2)] sm:top-[66px]" />
          {SPECIMENS.map((sp, i) => {
            const on = !!owned[sp.id];
            return (
              <button key={sp.id} className="absolute -translate-x-1/2 p-2.5 sm:p-1.5" style={{ left: `${X(midAge(sp))}%`, top: 36 + (i % 5) * 10 }}
                onMouseEnter={() => setHover(sp.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(sp.id)}
                onClick={() => (hover === sp.id || matchMedia('(hover:hover)').matches ? open(sp.id) : setHover(sp.id))} aria-label={`${sp.nameZh} ${formatAge(midAge(sp))}`}>
                <span className="block h-[8px] w-[8px] rounded-full transition-transform sm:h-[7px] sm:w-[7px]" style={{ background: on ? 'var(--brass)' : 'var(--ink-3)', opacity: on ? 1 : 0.45, transform: hover === sp.id ? 'scale(1.85)' : undefined }} />
              </button>
            );
          })}
          <div className="num absolute bottom-0 flex w-full justify-between text-[10.5px] text-ink-3"><span>4.6 Ga</span><span>2.5 Ga</span><span>1 Ga</span><span>250 Ma</span><span>{tx('现今', 'Now')}</span></div>
        </div>
      </div>
      <div className="mt-2 text-right text-[11px] text-ink-3 sm:hidden">{tx('← 左右滑动浏览完整 46 亿年 →', '← Swipe horizontally to explore 4.6 Ga →')}</div>
      <button className="sr-only" onClick={() => nav('/catalogue')}>catalogue</button>
    </section>
  );
}

export { Seal };
