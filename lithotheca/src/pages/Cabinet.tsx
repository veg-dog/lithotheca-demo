import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { PROVINCES, RARITIES, SPECIMENS, SPECIMEN_BY_ID, STUDY } from '@/data';
import type { Rarity, Specimen } from '@/data/types';
import { Icon } from '@/components/Icon';
import { Gauge, Seal, SectionHead, Stat } from '@/components/ui';
import { SpecimenCard } from '@/components/SpecimenCard';
import { useThemeToggle } from '@/components/Shell';
import { CRAFT_COST, DUST_ON_DUPLICATE, DUST_PER_TICKET } from '@/lib/gacha';
import { asset, eonOf, fnv, formatAge, formatAgeRange, midAge, pad3, pick } from '@/lib/format';
import { requestGyroPermission, useLang, useTx } from '@/lib/hooks';
import { useOpenDossier } from '@/lib/nav';
import { useGame, useSettings, useUI } from '@/store';

export default function Cabinet() {
  const tx = useTx();
  return (
    <div className="mx-auto max-w-[1600px] px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10">
      <header className="mb-10">
        <div className="eyebrow mb-3">Cabinet · {tx('个人档案', 'Your cabinet')}</div>
        <h1 className="h-display text-[40px] sm:text-[56px]">{tx('档案', 'Cabinet')}</h1>
      </header>
      <Overview />
      <div className="mt-14 grid gap-14 xl:grid-cols-2 xl:gap-10">
        <Forge />
        <Kindred />
      </div>
      <Achievements />
      <div className="mt-14 grid gap-14 xl:grid-cols-[1.2fr_1fr] xl:gap-10">
        <ShareCard />
        <Settings />
      </div>
    </div>
  );
}

/* ---------------- Overview & wallet ---------------- */
function Overview() {
  const tx = useTx();
  const g = useGame();
  const notify = useUI((s) => s.notify);
  const collected = SPECIMENS.filter((s) => g.owned[s.id]).length;
  const dupes = Object.entries(g.owned).reduce((a, [id, n]) => a + (n > 1 ? (n - 1) * Math.round(DUST_ON_DUPLICATE[SPECIMEN_BY_ID.get(id)!.rarity] * 0.5) : 0), 0);
  const canDaily = g.lastDaily !== new Date().toISOString().slice(0, 10);
  const byR = RARITIES.map((r) => ({ r, total: SPECIMENS.filter((s) => s.rarity === r).length, got: SPECIMENS.filter((s) => s.rarity === r && g.owned[s.id]).length }));

  return (
    <section className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <div className="panel p-6 sm:p-8">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          <Stat label={tx('已收录', 'Catalogued')} value={collected} unit={`/ ${SPECIMENS.length}`} />
          <Stat label={tx('累计拆包', 'Pulls')} value={g.totalPulls} />
          <Stat label={tx('探索成矿带', 'Provinces')} value={g.visitedProvinces.length} unit={`/ ${PROVINCES.length}`} />
          <Stat label={tx('盲测正确率', 'Quiz accuracy')} value={g.quiz.answered ? Math.round((g.quiz.correct / g.quiz.answered) * 100) : 0} unit="%" />
        </div>
        <div className="mt-8 space-y-3">
          {byR.map(({ r, total, got }) => (
            <div key={r} className="grid grid-cols-[48px_1fr_56px] items-center gap-3">
              <Seal r={r} />
              <Gauge value={got} max={total} ticks={total > 15 ? 10 : total} />
              <span className="num text-right text-[12.5px] text-ink-2">{got}/{total}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="panel flex flex-col p-6 sm:p-8">
        <div className="eyebrow mb-4">{tx('库藏', 'Holdings')}</div>
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-line p-4"><Icon name="ticket" size={20} className="text-brass" /><div className="num mt-2 text-[26px] leading-none">{g.tickets}</div><div className="mt-1 text-[12px] text-ink-3">{tx('补给券', 'Tickets')}</div></div>
          <div className="rounded-xl border border-line p-4"><Icon name="dust" size={20} className="text-ink-2" /><div className="num mt-2 text-[26px] leading-none">{g.dust}</div><div className="mt-1 text-[12px] text-ink-3">{tx('晶尘', 'Crystal dust')}</div></div>
        </div>
        <div className="mt-5 grid gap-2">
          <button className="btn justify-between" disabled={!canDaily} onClick={() => g.claimDaily() && notify(tx('补给券 +5', '+5 tickets'))}>
            <span className="flex items-center gap-2"><Icon name="gift" size={17} />{tx('每日补给', 'Daily supply')}</span><span className="num text-ink-3">{canDaily ? '+5' : tx('明日再来', 'Tomorrow')}</span>
          </button>
          <button className="btn justify-between" disabled={g.dust < DUST_PER_TICKET} onClick={() => g.exchange() && notify(tx('兑换成功 · 补给券 +1', 'Exchanged · +1 ticket'))}>
            <span className="flex items-center gap-2"><Icon name="ticket" size={17} />{tx('晶尘兑换补给券', 'Dust → ticket')}</span><span className="num text-ink-3">{DUST_PER_TICKET} → 1</span>
          </button>
          <button className="btn justify-between" disabled={!dupes} onClick={() => { const n = g.recycleDuplicates(); if (n) notify(tx(`回收重复标本 · 晶尘 +${n}`, `Recycled duplicates · +${n} dust`)); }}>
            <span className="flex items-center gap-2"><Icon name="forge" size={17} />{tx('回收全部重复标本', 'Recycle duplicates')}</span><span className="num text-ink-3">+{dupes}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Crystal forge: targeted crafting ---------------- */
function Forge() {
  const tx = useTx();
  const lang = useLang();
  const owned = useGame((s) => s.owned);
  const dust = useGame((s) => s.dust);
  const craft = useGame((s) => s.craft);
  const notify = useUI((s) => s.notify);
  const open = useOpenDossier();
  const [r, setR] = useState<Rarity | 'all'>('all');
  const missing = SPECIMENS.filter((s) => !owned[s.id] && (r === 'all' || s.rarity === r));
  return (
    <section>
      <SectionHead eyebrow="Crystal forge" title={tx('结晶熔炉', 'Crystal forge')} sub={tx('以晶尘定向合成尚未收录的标本。重复标本回收与学习答题都能积累晶尘。', 'Spend dust to synthesise a specific missing specimen. Earn dust from duplicates and quizzes.')} />
      <div className="mb-4 flex flex-wrap gap-2">
        <button className="chip" aria-pressed={r === 'all'} onClick={() => setR('all')}>{tx('全部', 'All')}</button>
        {RARITIES.map((x) => <button key={x} className="chip px-2" aria-pressed={r === x} onClick={() => setR(x)}><Seal r={x} /></button>)}
      </div>
      <div className="max-h-[440px] overflow-y-auto rounded-2xl border border-line">
        {missing.map((s) => {
          const cost = CRAFT_COST[s.rarity];
          return (
            <div key={s.id} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0">
              <button onClick={() => open(s.id)} className="shrink-0"><img src={asset(s.images.thumb)} alt="" className="silhouette h-9 w-14 rounded object-cover" loading="lazy" /></button>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><span className="num text-[11px] text-ink-3">№ {pad3(s.no)}</span><Seal r={s.rarity} /></div>
                <div className="truncate text-[13px] text-ink-2">{pick(lang, s.modelZh, s.modelEn)}</div>
              </div>
              <button className="btn btn-sm" disabled={dust < cost} onClick={() => craft(s.id) && notify(tx('合成成功，已收入陈列柜', 'Synthesised and catalogued'))}>
                <Icon name="dust" size={14} /><span className="num">{cost}</span>
              </button>
            </div>
          );
        })}
        {!missing.length && <div className="p-10 text-center text-[13.5px] text-ink-3">{tx('此稀缺度已全部收录。', 'All catalogued in this tier.')}</div>}
      </div>
    </section>
  );
}

/* ---------------- Kindred specimen via the "Earth calendar" ---------------- */
function earthCalendar(dateStr: string): { ageMa: number; dayOfYear: number } {
  const d = new Date(dateStr + 'T12:00:00');
  const start = new Date(d.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((d.getTime() - start.getTime()) / 864e5) + 1;
  const f = Math.min(1, dayOfYear / 365);
  return { ageMa: 4600 * (1 - f), dayOfYear };
}
function nearestSpecimen(ageMa: number): Specimen {
  let best = SPECIMENS[0], bd = Infinity;
  for (const s of SPECIMENS) {
    const d = Math.abs(Math.log(midAge(s) + 1) - Math.log(ageMa + 1));
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

function Kindred() {
  const tx = useTx();
  const lang = useLang();
  const birth = useGame((s) => s.birth);
  const setBirth = useGame((s) => s.setBirth);
  const open = useOpenDossier();
  const [date, setDate] = useState(birth?.date || '');
  const res = useMemo(() => (date ? earthCalendar(date) : null), [date]);
  const s = res ? nearestSpecimen(res.ageMa) : birth ? SPECIMEN_BY_ID.get(birth.id) : null;
  const eon = res ? eonOf(res.ageMa) : null;
  return (
    <section>
      <SectionHead eyebrow="Kindred specimen" title={tx('本命标本测定', 'Kindred specimen')} sub={tx('把地球 46 亿年压缩进一年的「地球日历」：1 月 1 日是地球诞生，12 月 31 日午夜是今天。你的生日落在哪个地质时刻？', 'Compress 4.6 billion years into one calendar year — 1 January is Earth’s birth, midnight on 31 December is now. Where does your birthday fall?')} />
      <div className="grid items-start gap-6 sm:grid-cols-[1fr_200px]">
        <div>
          <label className="eyebrow mb-2 block" htmlFor="birth">{tx('你的生日', 'Your birthday')}</label>
          <input id="birth" type="date" className="input max-w-[240px]" value={date} onChange={(e) => setDate(e.target.value)} />
          {res && eon && (
            <motion.div key={date} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-5 space-y-2 text-[14px]">
              <p>{tx('地球日历第', 'Day')} <span className="num">{res.dayOfYear}</span> {tx('天 → 距今约', '→ about')} <span className="num text-brass">{formatAge(res.ageMa)}</span>{tx('，', ' ago, in the ')}<span>{pick(lang, eon.zh, eon.en)}</span>{tx('。', '.')}</p>
              {s && <p className="text-ink-2">{tx('与你最近的典藏标本：', 'Your nearest specimen in time: ')}<button className="font-display text-ink underline decoration-[var(--brass)] underline-offset-4" onClick={() => open(s.id)}>{pick(lang, s.nameZh, s.nameEn)}</button> <span className="num text-ink-3">({formatAgeRange(s.ageMa)})</span></p>}
              {s && <button className="btn btn-sm btn-primary mt-2" onClick={() => setBirth(date, s.id)} disabled={birth?.date === date}><Icon name="sparkle" size={15} />{birth?.date === date ? tx('已设为本命标本', 'Set as kindred') : tx('设为本命标本', 'Set as kindred')}</button>}
              <p className="text-[12px] text-ink-3">{tx('设定后，「本命补给」将偏向与它同一宙的标本。', 'The Kindred Supply pack will then favour specimens from the same eon.')}</p>
            </motion.div>
          )}
        </div>
        {s && <div className="mx-auto w-[200px]"><SpecimenCard s={s} hd={false} onClick={() => open(s.id)} /></div>}
      </div>
    </section>
  );
}

/* ---------------- Achievements ---------------- */
function Achievements() {
  const tx = useTx();
  const g = useGame();
  const collected = SPECIMENS.filter((s) => g.owned[s.id]).length;
  const has = (r: Rarity) => SPECIMENS.some((s) => s.rarity === r && g.owned[s.id]);
  const ugViewed = g.viewed.filter((id) => id.startsWith('ug_')).length;
  const list: { icon: string; zh: string; en: string; dZh: string; dEn: string; v: number; max: number }[] = [
    { icon: 'pack', zh: '初次开封', en: 'First seal broken', dZh: '拆开第一包', dEn: 'Open a first pack', v: Math.min(1, g.totalPulls), max: 1 },
    { icon: 'catalogue', zh: '小型陈列柜', en: 'Small cabinet', dZh: '收录 10 件标本', dEn: 'Catalogue 10', v: collected, max: 10 },
    { icon: 'catalogue', zh: '博物馆馆藏', en: 'Museum holdings', dZh: '收录 40 件标本', dEn: 'Catalogue 40', v: collected, max: 40 },
    { icon: 'crystal', zh: '世界典藏大满贯', en: 'Complete collection', dZh: '收录全部 79 件', dEn: 'Catalogue all 79', v: collected, max: SPECIMENS.length },
    { icon: 'sparkle', zh: '晶格全息', en: 'Lattice hologram', dZh: '获得一件 SSR', dEn: 'Own an SSR', v: has('SSR') ? 1 : 0, max: 1 },
    { icon: 'medal', zh: '孤品', en: 'Unique piece', dZh: '获得一件 UR', dEn: 'Own a UR', v: has('UR') ? 1 : 0, max: 1 },
    { icon: 'atlas', zh: '环球考察', en: 'Global survey', dZh: '探索全部 40 个成矿带', dEn: 'Visit all 40 provinces', v: g.visitedProvinces.length, max: PROVINCES.length },
    { icon: 'quiz', zh: '慧眼', en: 'Keen eye', dZh: '盲测答对 50 题', dEn: '50 correct answers', v: g.quiz.correct, max: 50 },
    { icon: 'polar', zh: '十连正交', en: 'Crossed ten', dZh: '盲测连对 10 题', dEn: '10-answer streak', v: g.quiz.best, max: 10 },
    { icon: 'book', zh: '本科研习者', en: 'Undergraduate scholar', dZh: '阅读 30 条本科研习卷', dEn: 'Read 30 study entries', v: ugViewed, max: 30 },
    { icon: 'forge', zh: '炼金术士', en: 'Alchemist', dZh: '在熔炉合成 3 件标本', dEn: 'Forge 3 specimens', v: g.crafted, max: 3 },
    { icon: 'share', zh: '布展人', en: 'Exhibitor', dZh: '生成一张防伪分享卡', dEn: 'Create a share card', v: Math.min(1, g.shared), max: 1 },
  ];
  const done = list.filter((a) => a.v >= a.max).length;
  return (
    <section className="mt-14">
      <SectionHead eyebrow="Achievements" title={tx('收藏成就', 'Achievements')} sub={tx(`已达成 ${done} / ${list.length}`, `${done} of ${list.length} earned`)} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {list.map((a) => {
          const ok = a.v >= a.max;
          return (
            <div key={a.en} className={`panel p-4 ${ok ? '' : 'opacity-70'}`}>
              <div className={`grid h-12 w-12 place-items-center rounded-full ${ok ? 'text-[var(--brass-ink)]' : 'text-ink-3'}`}
                style={ok ? { background: 'radial-gradient(circle at 35% 30%, var(--brass-2), var(--brass) 60%, color-mix(in oklab, var(--brass) 60%, black))', boxShadow: 'inset 0 1px 1px rgba(255,255,255,.35), inset 0 -2px 3px rgba(0,0,0,.3)' } : { border: '1px dashed var(--hairline-2)' }}>
                <Icon name={a.icon} size={20} />
              </div>
              <div className="mt-3 font-display text-[15px] leading-snug">{tx(a.zh, a.en)}</div>
              <div className="mt-0.5 text-[11.5px] text-ink-3">{tx(a.dZh, a.dEn)}</div>
              <div className="mt-3"><Gauge value={Math.min(a.v, a.max)} max={a.max} ticks={4} /></div>
              <div className="num mt-1 text-right text-[10.5px] text-ink-3">{Math.min(a.v, a.max)}/{a.max}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------- Anti-counterfeit share card ---------------- */
const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

async function renderShare(s: Specimen, acquired: number | undefined, lang: 'zh' | 'en'): Promise<string> {
  await (document as Document & { fonts?: FontFaceSet }).fonts?.ready;
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  x.fillStyle = '#0c0c0e'; x.fillRect(0, 0, W, H);
  const img = await loadImg(asset(s.images.hand));
  const ih = 608;
  x.drawImage(img, 0, 0, img.width, img.height, 60, 60, W - 120, ih);
  // micro-text guilloché border (anti-counterfeit)
  x.strokeStyle = 'rgba(184,151,90,.5)'; x.lineWidth = 1.5; x.strokeRect(30, 30, W - 60, H - 60);
  x.font = '400 11px "JetBrains Mono Variable", monospace'; x.fillStyle = 'rgba(184,151,90,.35)';
  const micro = `LITHOTHECA·${s.id.toUpperCase()}·`;
  for (let px = 40; px < W - 40; px += x.measureText(micro).width) { x.fillText(micro, px, 46); x.fillText(micro, px, H - 38); }
  x.fillStyle = 'rgba(217,187,128,.9)'; x.font = '600 22px "Inter Variable", sans-serif';
  if ('letterSpacing' in x) (x as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '8px';
  x.fillText(`PLATE № ${pad3(s.no)} · ${s.rarity}`, 60, ih + 130);
  if ('letterSpacing' in x) (x as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
  x.fillStyle = '#f1ece2'; x.font = '400 64px "Fraunces Variable", "Songti SC", serif';
  const name = lang === 'zh' ? s.nameZh : s.nameEn;
  wrap(x, name, 60, ih + 210, W - 120, 74, 2);
  x.fillStyle = 'rgba(236,231,221,.6)'; x.font = 'italic 400 30px "Fraunces Variable", serif';
  x.fillText(lang === 'zh' ? s.nameEn : s.nameZh, 60, ih + 380, W - 120);
  x.fillStyle = 'rgba(236,231,221,.75)'; x.font = '400 26px "JetBrains Mono Variable", monospace';
  x.fillText(s.formula.slice(0, 48), 60, ih + 450);
  x.fillText(`${formatAgeRange(s.ageMa)}  ·  H ${s.optics.mohs}`, 60, ih + 494);
  const serial = fnv(`${s.id}:${acquired || 0}`);
  x.fillStyle = 'rgba(236,231,221,.45)'; x.font = '400 20px "JetBrains Mono Variable", monospace';
  x.fillText(`SERIAL LT-${serial}  ·  ${acquired ? new Date(acquired).toISOString().slice(0, 10) : '—'}`, 60, H - 90);
  // hash-derived verification matrix
  const bits = parseInt(serial, 16);
  for (let i = 0; i < 25; i++) {
    const on = ((bits >>> i) & 1) === 1 || i % 6 === 0;
    x.fillStyle = on ? 'rgba(217,187,128,.85)' : 'rgba(217,187,128,.15)';
    x.fillRect(W - 60 - 130 + (i % 5) * 26, H - 220 + Math.floor(i / 5) * 26, 20, 20);
  }
  return c.toDataURL('image/png');
}
function wrap(x: CanvasRenderingContext2D, text: string, left: number, top: number, maxW: number, lh: number, maxLines: number) {
  const chars = [...text];
  let line = '', y = top, lines = 0;
  for (const ch of chars) {
    if (x.measureText(line + ch).width > maxW && line) { x.fillText(line, left, y); line = ch; y += lh; if (++lines >= maxLines - 1) break; }
    else line += ch;
  }
  x.fillText(line, left, y);
}

function ShareCard() {
  const tx = useTx();
  const lang = useLang();
  const owned = useGame((s) => s.owned);
  const acquiredAt = useGame((s) => s.acquiredAt);
  const recordShare = useGame((s) => s.recordShare);
  const list = SPECIMENS.filter((s) => owned[s.id]);
  const [id, setId] = useState<string>('');
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sel = SPECIMEN_BY_ID.get(id || list[0]?.id || '');
  const link = useRef<HTMLAnchorElement>(null);
  const make = async () => {
    if (!sel) return;
    setBusy(true);
    try { setUrl(await renderShare(sel, acquiredAt[sel.id], lang)); recordShare(); } finally { setBusy(false); }
  };
  return (
    <section>
      <SectionHead eyebrow="Share" title={tx('防伪分享卡', 'Authenticated share card')} sub={tx('为已收录标本生成带收藏序列号、微缩文字边框与哈希校验矩阵的展签图片。', 'Generate a plate image with a collection serial, micro-text border and hash verification matrix.')} />
      {list.length ? (
        <div className="grid gap-6 sm:grid-cols-[1fr_220px]">
          <div>
            <select className="input" value={sel?.id} onChange={(e) => { setId(e.target.value); setUrl(null); }} aria-label={tx('选择标本', 'Choose specimen')}>
              {list.map((s) => <option key={s.id} value={s.id}>№ {pad3(s.no)} · {pick(lang, s.nameZh, s.nameEn)}</option>)}
            </select>
            <div className="mt-3 flex gap-2">
              <button className="btn btn-primary" onClick={make} disabled={busy}><Icon name="share" size={17} />{busy ? tx('生成中…', 'Rendering…') : tx('生成分享卡', 'Render card')}</button>
              {url && <a ref={link} className="btn" href={url} download={`lithotheca-${sel?.id}.png`}><Icon name="download" size={17} />{tx('下载 PNG', 'Download PNG')}</a>}
            </div>
            {sel && <p className="num mt-4 text-[12px] text-ink-3">SERIAL LT-{fnv(`${sel.id}:${acquiredAt[sel.id] || 0}`)}</p>}
          </div>
          <div className="mx-auto w-[220px]">
            {url ? <img src={url} alt={tx('分享卡预览', 'Share card preview')} className="w-full rounded-lg border border-line" /> : sel && <SpecimenCard s={sel} hd={false} />}
          </div>
        </div>
      ) : (
        <p className="panel p-8 text-center text-[13.5px] text-ink-3">{tx('收录标本后即可生成分享卡。', 'Catalogue a specimen to create share cards.')}</p>
      )}
    </section>
  );
}

/* ---------------- Settings ---------------- */
function Settings() {
  const tx = useTx();
  const { theme, lang, setLang, studyMode, toggleStudy } = useSettings();
  const toggleTheme = useThemeToggle();
  const reset = useGame((s) => s.reset);
  const notify = useUI((s) => s.notify);
  const [confirm, setConfirm] = useState(false);
  const needsGyroPermission = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && typeof (window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission === 'function';
  const Row = ({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) => (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4 last:border-0">
      <div className="min-w-0"><div className="text-[14px]">{label}</div>{note && <div className="text-[12px] text-ink-3">{note}</div>}</div>{children}
    </div>
  );
  return (
    <section>
      <SectionHead eyebrow="Settings" title={tx('设置', 'Settings')} />
      <div className="panel px-5">
        <Row label={tx('主题', 'Theme')} note={tx('黑曜石展厅 / 精装专著', 'Obsidian hall / Folio')}>
          <div className="segmented">
            <button aria-pressed={theme === 'dark'} onClick={(e) => theme !== 'dark' && toggleTheme(e)}>{tx('深色', 'Dark')}</button>
            <button aria-pressed={theme === 'light'} onClick={(e) => theme !== 'light' && toggleTheme(e)}>{tx('浅色', 'Light')}</button>
          </div>
        </Row>
        <Row label={tx('语言', 'Language')}>
          <div className="segmented">
            <button aria-pressed={lang === 'zh'} onClick={() => setLang('zh')}>中文</button>
            <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
          </div>
        </Row>
        <Row label={tx('研习直查', 'Study Mode')} note={tx('无视收集进度，全部标本可直接学习', 'Study every specimen regardless of collection')}>
          <button role="switch" aria-checked={studyMode} onClick={toggleStudy} className="relative h-7 w-12 rounded-full transition-colors" style={{ background: studyMode ? 'var(--brass)' : 'var(--hairline-2)' }}>
            <span className="absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all" style={{ left: studyMode ? 26 : 4 }} />
          </button>
        </Row>
        {needsGyroPermission && (
          <Row label={tx('体感全息反光', 'Gyroscope foil tilt')} note={tx('允许 iOS 读取陀螺仪，晃动手机呈现全息流光', 'Allow iOS motion access so cards shimmer as you tilt')}>
            <button
              className="btn btn-sm"
              onClick={async () => {
                const ok = await requestGyroPermission();
                notify(ok ? tx('已开启体感全息反光', 'Motion foil tilt enabled') : tx('未授予体感权限', 'Motion permission denied'));
              }}
            >
              {tx('开启体感', 'Enable')}
            </button>
          </Row>
        )}
        <Row label={tx('数据', 'Data')} note={tx(`本地存储 · 研习卷 ${STUDY.length} 条`, `Stored locally · ${STUDY.length} study entries`)}>
          {confirm ? (
            <div className="flex gap-2">
              <button className="btn btn-sm" onClick={() => setConfirm(false)}>{tx('取消', 'Cancel')}</button>
              <button className="btn btn-sm" style={{ borderColor: 'var(--signal)', color: 'var(--signal)' }} onClick={() => { reset(); setConfirm(false); notify(tx('收藏进度已重置', 'Progress reset')); }}>{tx('确认重置', 'Confirm')}</button>
            </div>
          ) : <button className="btn btn-sm" onClick={() => setConfirm(true)}>{tx('重置进度', 'Reset')}</button>}
        </Row>
      </div>
    </section>
  );
}
