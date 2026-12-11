import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Kind, Rarity, Specimen } from '@/data/types';
import { PROVINCES, PROVINCE_BY_ID, RARITIES, SPECIMENS, SPECIMEN_BY_ID, specimenOfDay } from '@/data';
import { CRAFT_COST, DUST_ON_DUPLICATE, DUST_PER_TICKET, PITY_LIMIT } from '@/lib/gacha';
import { asset, fnv, formatAgeRange, midAge, norm, pad3 } from '@/lib/format';
import { useLang, useTx } from '@/lib/hooks';
import { useGoTo, useOpenDossier } from '@/lib/nav';
import { useGame, useUI } from '@/store';
import { Icon } from '@/components/Icon';
import { LogoMark } from '@/components/Shell';
import { SpecimenCard, kindLabel } from '@/components/SpecimenCard';
import { Gauge, Seal, SectionHead, Stat } from '@/components/ui';

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */
const TOTAL = SPECIMENS.length; // 79
const PROVINCE_TOTAL = PROVINCES.length; // 40
const KINDS: Kind[] = ['mineral', 'ore', 'rock', 'tectonic'];

type TabId = 'overview' | 'forge' | 'kindred' | 'medals' | 'certificate';
const TABS: { id: TabId; icon: string; zh: string; en: string; subZh: string; subEn: string }[] = [
  { id: 'overview', icon: 'crystal', zh: '馆藏总览与日常补给', en: 'Overview & Supply Desk', subZh: '编目 · 稀缺 · 补给', subEn: 'Catalogue · Rarity · Supply' },
  { id: 'forge', icon: 'forge', zh: '结晶熔炉', en: 'Crystal Forge', subZh: '回收 · 定向合成', subEn: 'Recycle · Synthesize' },
  { id: 'kindred', icon: 'sparkle', zh: '本命地质标本测定', en: 'Kindred Stone Assay', subZh: '生辰 · 纪元', subEn: 'Birthday · Eon' },
  { id: 'medals', icon: 'medal', zh: '典藏勋章', en: 'Curator Medallions', subZh: '成就印记', subEn: 'Achievement Seals' },
  { id: 'certificate', icon: 'share', zh: '防伪典藏证书', en: 'Archival Certificate', subZh: '高清 · 防伪', subEn: 'HD · Anti-counterfeit' },
];



/* ------------------------------------------------------------------ */
/* Deterministic helpers                                               */
/* ------------------------------------------------------------------ */


/** Day-of-year (1..366) for a YYYY-MM-DD date. */
function dayOfYear(date: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return 166;
  const [y, mo, d] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  const doy = Math.round((Date.UTC(y, mo, d) - Date.UTC(y, 0, 0)) / 864e5);
  return Math.min(366, Math.max(1, doy));
}

/** Hash a date string into a stable integer (FNV-1a of its hex serial). */
const dateHash = (date: string) => parseInt(fnv(date), 16);

/** Map day-of-year onto Earth's 4,567 Ma timeline. */
const targetMaFor = (doy: number) => Math.round(((367 - doy) / 366) * 4540);

/** A tiny seeded stream so one date deterministically picks within the age neighbourhood. */
function dateStream(date: string) {
  let h = dateHash(date) ^ 0x9e3779b9;
  return () => {
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function ageMatches(date: string) {
  const targetMa = targetMaFor(dayOfYear(date));
  const nt = Math.log10(targetMa + 1);
  const ranked = SPECIMENS
    .map((s) => ({ s, d: Math.abs(Math.log10(midAge(s) + 1) - nt) }))
    .sort((a, b) => a.d - b.d || a.s.no - b.s.no);
  return { targetMa, top: ranked.slice(0, 8) as { s: Specimen; d: number }[] };
}

/** Deterministic pick: shuffle top-5 closest age matches, then take the first whose era matches. */
function kindredSpecimen(date: string): { s: Specimen; targetMa: number } {
  const { targetMa, top } = ageMatches(date);
  const stream = dateStream(date);
  const pool = top.slice(0, 5).map((x) => x.s);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(stream() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const era = brand(brand(targetMa));
  const eraPick = pool.find((s) => brand(brand(midAge(s))) === era);
  return { s: eraPick ?? pool[0], targetMa };
}

/* ------------------------------------------------------------------ */
/* Calendar-day → cosmic-calendar analogy                              */
/* ------------------------------------------------------------------ */
interface Cosmic {
  zh: string;
  en: string;
  labelZh: string;
  labelEn: string;
}
/** Brand bucket of a point on the 4,567 Ma timeline (0 Hadean … 5 Cenozoic). */
function brand(ma: number): number {
  if (ma >= 4000) return 0;
  if (ma >= 2500) return 1;
  if (ma >= 538.8) return 2;
  if (ma >= 251.9) return 3;
  if (ma >= 66) return 4;
  return 5;
}
const BRAND_AGE: [string, string][] = [
  ['始祖宙 · 地壳初凝', 'Eoarchean interval · first crust'],
  ['中太古代 · 板块初动', 'Mesoarchean interval · early tectonics'],
  ['古元古代 · 大气氧跃', 'Paleoproterozoic interval · Great Oxidation'],
  ['中元古代 · 罗迪尼亚聚合', 'Mesoproterozoic interval · Rodinia assembly'],
  ['新元古代 · 雪球地球', 'Neoproterozoic interval · Snowball Earth'],
  ['寒武纪 · 生命爆发', 'Cambrian interval · the explosion of life'],
  ['奥陶纪 · 海生繁盛', 'Ordovician interval · marine radiance'],
  ['志留纪 · 陆生初现', 'Silurian interval · first land plants'],
  ['泥盆纪 · 鱼类时代', 'Devonian interval · the age of fishes'],
  ['石炭纪 · 煤林时代', 'Carboniferous interval · coal forests'],
  ['二叠纪 · 盘古大陆', 'Permian interval · supercontinent Pangaea'],
  ['三叠纪 · 恐龙初现', 'Triassic interval · first dinosaurs'],
  ['侏罗纪 · 海侵漫溢', 'Jurassic interval · epicontinental seas'],
  ['白垩纪 · 末代巨兽', 'Cretaceous interval · last of the giants'],
  ['古近纪 · 山脉隆升', 'Paleogene interval · mountain uplift'],
  ['新近纪 · 草原创生', 'Neogene interval · grasslands spread'],
  ['第四纪 · 冰川回响', 'Quaternary interval · glacial echoes'],
];
const ERA_NAMES: [string, string][] = [
  ['始、中太古代', 'Eo–Mesoarchean'], ['新太古代', 'Neoarchean'],
  ['古元古代', 'Paleoproterozoic'], ['中元古代', 'Mesoproterozoic'], ['新元古代', 'Neoproterozoic'],
  ['古生代', 'Paleozoic'], ['中生代', 'Mesozoic'], ['新生代', 'Cenozoic'],
];
const PERIOD_NAMES: [string, string][] = [
  ['冥古宙 · 无纪', 'Hadean · pre-period'],
  ['太古宙 · 无纪', 'Archean · pre-period'],
  ['成铁纪 · 层侵纪', 'Siderian–Rhyacian'],
  ['造山纪 · 固结纪', 'Orosirian–Statherian'],
  ['盖层纪 · 延展纪', 'Calymmian–Ectasian'],
  ['狭带纪 · 拉伸纪', 'Stenian–Tonian'],
  ['成冰纪 · 埃迪卡拉纪', 'Cryogenian–Ediacaran'],
  ['寒武纪 · 奥陶纪', 'Cambrian–Ordovician'],
  ['志留纪 · 泥盆纪', 'Silurian–Devonian'],
  ['石炭纪 · 二叠纪', 'Carboniferous–Permian'],
  ['三叠纪 · 侏罗纪', 'Triassic–Jurassic'],
  ['白垩纪 · 古近纪', 'Cretaceous–Paleogene'],
  ['新近纪 · 第四纪', 'Neogene–Quaternary'],
];

/** Pick a stable index in [0, n) for a given date. */
const stableIndex = (date: string, salt: string, n: number) => Math.floor((dateHash(date + salt) / 4294967296) * n) % n;

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Express the birthday on Earth’s compressed one-year calendar (4,567 Ma → 366 days). */
function cosmicFor(date: string, targetMa: number): Cosmic {
  const doy = dayOfYear(date);
  const day = Math.max(1, Math.min(366, Math.ceil(doy - 1)));
  const hour = Math.floor(((day - 1) / 366) * 24);
  const minute = Math.floor((((day - 1) / 366) * 24 - hour) * 60);
  const stamp = `${pad2(hour)}:${pad2(minute)}`;
  const era = ERA_NAMES[stableIndex(date, 'era', ERA_NAMES.length)];
  const period = PERIOD_NAMES[stableIndex(date + era[1], 'period', PERIOD_NAMES.length)];
  const epoch = BRAND_AGE[stableIndex(date + period[1], 'epoch', BRAND_AGE.length)];
  const label = BRAND_AGE[brand(targetMa)];
  return {
    zh: `${era[0]} · ${period[0]}（${label[0]}）`,
    en: `${era[1]} · ${period[1]} (${label[1]})`,
    labelZh: `距今 ${targetMa} Ma · 地球年历第 ${day} 日 ${stamp} · ${epoch[0]}`,
    labelEn: `${targetMa} Ma ago · Earth-year day ${day}, ${stamp} · ${epoch[1]}`,
  };
}

/* ------------------------------------------------------------------ */
/* Canvas certificate renderer                                         */
/* ------------------------------------------------------------------ */
const W = 900;
const H = 1240;
const BRASS = '#b8975a';
const BRASS_DIM = 'rgba(184,151,90,.55)';
const PAPER = 'rgba(238,232,219,.92)';
const PAPER_DIM = 'rgba(238,232,219,.58)';

let loadedFonts = false;
async function ensureFonts() {
  if (loadedFonts || typeof document === 'undefined' || !document.fonts) return;
  loadedFonts = true;
  try {
    await Promise.all([
      document.fonts.load('400 40px "Noto Serif SC"'),
      document.fonts.load('600 40px "Noto Serif SC"'),
      document.fonts.load('400 20px "Inter"'),
    ]);
  } catch { /* fall back to system stacks */ }
}
const fontsReady = () => (typeof document !== 'undefined' && document.fonts ? document.fonts.ready.then(() => undefined) : Promise.resolve());

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Letter-spaced text (avoids the non-universal `ctx.letterSpacing`). */
function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, px: number) {
  const chars = Array.from(text);
  const widths = chars.map((c) => ctx.measureText(c).width + px);
  const total = widths.reduce((a, b) => a + b, 0) - px;
  const align = ctx.textAlign;
  const start = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  let cx = start;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cx, y);
    cx += widths[i];
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, maxLines = 3): string[] {
  const out: string[] = [];
  let line = '';
  for (const ch of text) {
    const t = line + ch;
    if (ctx.measureText(t).width > max && line) { out.push(line); line = ch; } else line = t;
    if (out.length >= maxLines) break;
  }
  if (line && out.length < maxLines) out.push(line);
  if (out.length === maxLines && line) {
    let l = line;
    while (l && ctx.measureText(l + '…').width > max) l = l.slice(0, -1);
    out[maxLines - 1] = l + '…';
  }
  return out;
}

function drawVignette(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const g = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.36, x + w / 2, y + h / 2, Math.max(w, h) * 0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function drawSealMatrix(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, seed: string) {
  const N = 11;
  const cell = size / N;
  const hex = seed.padEnd(16, '0');
  const bits: number[] = [];
  for (let i = 0; i < 64; i++) bits.push(parseInt(hex[i % hex.length] || '0', 16) >> (3 - (i % 4)) & 1);
  // 11×11 data grid
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (bits[y * N + x]) {
        ctx.fillStyle = BRASS;
        ctx.fillRect(cx + x * cell + cell * 0.12, cy + y * cell + cell * 0.12, cell * 0.76, cell * 0.76);
      }
    }
  }
  // symmetric finder corners
  ctx.fillStyle = BRASS;
  ctx.fillRect(cx, cy, cell * 2.4, cell * 2.4);
  ctx.fillRect(cx + size - cell * 2.4, cy, cell * 2.4, cell * 2.4);
  ctx.fillRect(cx, cy + size - cell * 2.4, cell * 2.4, cell * 2.4);
  ctx.fillRect(cx + size - cell * 2.4, cy + size - cell * 2.4, cell * 2.4, cell * 2.4);
  ctx.fillStyle = '#0c0c0e';
  ctx.fillRect(cx + cell * 0.8, cy + cell * 0.8, cell * 0.8, cell * 0.8);
  ctx.fillRect(cx + size - cell * 1.6, cy + cell * 0.8, cell * 0.8, cell * 0.8);
  ctx.fillRect(cx + cell * 0.8, cy + size - cell * 1.6, cell * 0.8, cell * 0.8);
  ctx.fillRect(cx + size - cell * 1.6, cy + size - cell * 1.6, cell * 0.8, cell * 0.8);
  ctx.strokeStyle = BRASS_DIM;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - 4, cy - 4, size + 8, size + 8);
}

interface CertInput {
  s: Specimen;
  lang: 'zh' | 'en';
  uniqueOwned: number;
  acquiredAt: number | undefined;
  img: HTMLImageElement | null;
  serial: string;
  matrixSeed: string;
}

async function renderCertificate(canvas: HTMLCanvasElement, d: CertInput) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  await ensureFonts();
  await fontsReady();
  const serif = '"Noto Serif SC", "Songti SC", serif';
  const sans = '"Inter", system-ui, sans-serif';
  const { s, lang, serial, matrixSeed } = d;

  // background
  ctx.fillStyle = '#0c0c0e';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, H / 3, 40, W / 2, H / 3, 760);
  glow.addColorStop(0, 'rgba(184,151,90,.07)');
  glow.addColorStop(1, 'rgba(184,151,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // double hairline border
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(36.5, 36.5, W - 73, H - 73);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(46.5, 46.5, W - 93, H - 93);

  // corner registration marks
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = BRASS;
  const corners = [[36.5, 36.5, 1, 1], [W - 36.5, 36.5, -1, 1], [36.5, H - 36.5, 1, -1], [W - 36.5, H - 36.5, -1, -1]];
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x + sx * 28, y); ctx.lineTo(x + sx * 9, y); ctx.lineTo(x, y + sy * 9); ctx.lineTo(x, y + sy * 28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + sx * 16, y + sy * 16, 2.4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // header
  ctx.textAlign = 'center';
  ctx.fillStyle = BRASS;
  ctx.font = `600 12px ${sans}`;
  spaced(ctx, 'LITHOTHECA · ARCHIVAL SPECIMEN CERTIFICATE', W / 2, 92, 4);
  ctx.font = `400 10.5px ${sans}`;
  ctx.fillStyle = PAPER_DIM;
  ctx.fillText('岩石典藏馆 · 馆藏标本档案证书 · No counterfeit admitted', W / 2, 113);
  ctx.strokeStyle = BRASS_DIM;
  ctx.beginPath(); ctx.moveTo(300, 132); ctx.lineTo(600, 132); ctx.stroke();

  // plate no + rarity badge
  ctx.textAlign = 'left';
  ctx.font = `600 13px ${sans}`;
  ctx.fillStyle = BRASS;
  ctx.fillText(`PLATE № ${pad3(s.no)}`, 86, 176);
  ctx.font = `400 11px ${sans}`;
  ctx.fillStyle = PAPER_DIM;
  ctx.fillText(`${kindLabel(s.kind, 'en').toUpperCase()} · WORLD COLLECTION`, 86, 196);
  const badgeW = 58;
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(W - 86 - badgeW, 162, badgeW, 24);
  ctx.fillStyle = BRASS;
  ctx.textAlign = 'center';
  ctx.font = `600 13px ${sans}`;
  ctx.fillText(s.rarity, W - 86 - badgeW / 2, 179);

  // specimen window
  const fx = 86, fy = 220, fw = W - 172, fh = 470;
  ctx.save();
  ctx.beginPath();
  ctx.rect(fx, fy, fw, fh);
  ctx.clip();
  ctx.fillStyle = '#151517';
  ctx.fillRect(fx, fy, fw, fh);
  if (d.img && d.img.naturalWidth) {
    const scale = Math.max(fw / d.img.naturalWidth, fh / d.img.naturalHeight);
    const dw = d.img.naturalWidth * scale, dh = d.img.naturalHeight * scale;
    ctx.drawImage(d.img, fx + (fw - dw) / 2, fy + (fh - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = 'rgba(184,151,90,.12)';
    ctx.beginPath(); ctx.moveTo(W / 2, fy + fh / 2 - 70); ctx.lineTo(W / 2 + 60, fy + fh / 2); ctx.lineTo(W / 2, fy + fh / 2 + 80); ctx.lineTo(W / 2 - 60, fy + fh / 2); ctx.closePath(); ctx.fill();
  }
  drawVignette(ctx, fx, fy, fw, fh);
  ctx.restore();
  ctx.strokeStyle = BRASS_DIM;
  ctx.lineWidth = 1;
  ctx.strokeRect(fx + 0.5, fy + 0.5, fw - 1, fh - 1);
  // plate label on window
  ctx.fillStyle = 'rgba(12,12,14,.82)';
  ctx.fillRect(fx + 16, fy + fh - 44, 168, 28);
  ctx.fillStyle = BRASS;
  ctx.textAlign = 'left';
  ctx.font = `500 11px ${sans}`;
  ctx.fillText(`HAND SPECIMEN · ${formatAgeRange(s.ageMa)}`, fx + 28, fy + fh - 26);

  // names
  ctx.textAlign = 'center';
  ctx.fillStyle = PAPER;
  ctx.font = `600 38px ${serif}`;
  ctx.fillText(s.nameZh, W / 2, 756);
  ctx.fillStyle = 'rgba(238,232,219,.74)';
  ctx.font = `400 20px ${serif}`;
  ctx.fillText(s.nameEn, W / 2, 790);
  ctx.fillStyle = BRASS;
  ctx.font = `400 17px ${sans}`;
  ctx.fillText(s.formula, W / 2, 820);

  // data grid
  const prov = PROVINCE_BY_ID.get(s.province);
  const cols: [string, string][] = [
    ['GEOLOGIC AGE / 地质年代', formatAgeRange(s.ageMa)],
    ['PROVINCE / 成矿省', prov ? (lang === 'zh' ? prov.nameZh : prov.nameEn) : s.province],
    ['MODEL / 成因模型', lang === 'zh' ? s.modelZh : s.modelEn],
  ];
  const gw = (W - 172 - 2 * 24) / 3;
  cols.forEach(([k, v], i) => {
    const x = 86 + i * (gw + 24);
    ctx.textAlign = 'left';
    ctx.fillStyle = PAPER_DIM;
    ctx.font = `500 9.5px ${sans}`;
    spaced(ctx, k, x, 880, 1.4);
    ctx.fillStyle = PAPER;
    ctx.font = `${lang === 'zh' ? '400 15px' : '400 13px'} ${lang === 'zh' ? serif : sans}`;
    const lines = wrap(ctx, v || '—', gw, 2);
    lines.forEach((l, j) => ctx.fillText(l, x, 902 + j * 20));
    ctx.strokeStyle = 'rgba(184,151,90,.24)';
    ctx.beginPath(); ctx.moveTo(x, 940); ctx.lineTo(x + gw, 940); ctx.stroke();
  });

  // quote
  ctx.strokeStyle = BRASS;
  ctx.beginPath(); ctx.moveTo(W / 2, 972); ctx.lineTo(W / 2, 992); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(238,232,219,.8)';
  ctx.font = `italic 400 16px ${serif}`;
  const quote = wrap(ctx, lang === 'zh' ? `「${s.quoteZh}」` : `“${s.quoteEn}”`, W - 240, 2);
  quote.forEach((l, i) => ctx.fillText(l, W / 2, 1020 + i * 24));

  // footer: serial + seal matrix + count
  ctx.strokeStyle = 'rgba(184,151,90,.3)';
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(86, 1078); ctx.lineTo(W - 86, 1078); ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = BRASS;
  ctx.font = `600 12px ${sans}`;
  spaced(ctx, 'ANTI-COUNTERFEIT SERIAL', 86, 1110, 2);
  ctx.fillStyle = PAPER;
  ctx.font = `500 18px ${sans}`;
  ctx.fillText(serial, 86, 1136);
  ctx.fillStyle = PAPER_DIM;
  ctx.font = `400 11px ${sans}`;
  ctx.fillText(`ACC. ${d.acquiredAt ? new Date(d.acquiredAt).toISOString().slice(0, 10) : 'FIELD STUDY'} · LT·${fnv(s.id).slice(0, 6)}`, 86, 1160);
  ctx.fillText(`CABINET ${d.uniqueOwned}/${TOTAL}`, 86, 1178);

  drawSealMatrix(ctx, W / 2 - 52, 1104, 104, matrixSeed);

  ctx.textAlign = 'right';
  ctx.fillStyle = PAPER;
  ctx.font = `600 22px ${serif}`;
  ctx.fillText('Lithotheca', W - 86, 1128);
  ctx.fillStyle = PAPER_DIM;
  ctx.font = `400 10.5px ${sans}`;
  ctx.fillText('CURATOR OF RECORDS', W - 86, 1148);
  ctx.fillStyle = BRASS_DIM;
  ctx.font = `400 9.5px ${sans}`;
  ctx.fillText('4567 Ma · EARTH CHRONICLE', W - 86, 1178);
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function Cabinet() {
  const tx = useTx();
  const lang = useLang();
  const openDossier = useOpenDossier();
  const goTo = useGoTo();
  const notify = useUI((s) => s.notify);

  const game = useGame();
  const { owned, acquiredAt, dust, pity, visitedProvinces, quiz, birth, crafted, shared, lastDaily, tickets } = game;

  const [tab, setTab] = useState<TabId>('overview');
  const uniqueOwned = useMemo(() => Object.values(owned).filter((n) => n > 0).length, [owned]);
  const tally = useMemo(() => {
    const t: Record<Rarity, { owned: number; total: number }> = { N: { owned: 0, total: 0 }, R: { owned: 0, total: 0 }, SR: { owned: 0, total: 0 }, SSR: { owned: 0, total: 0 }, UR: { owned: 0, total: 0 } };
    for (const s of SPECIMENS) { t[s.rarity].total++; if (owned[s.id]) t[s.rarity].owned++; }
    return t;
  }, [owned]);
  const dupStats = useMemo(() => {
    let count = 0, yieldDust = 0;
    for (const [id, n] of Object.entries(owned)) {
      if (n > 1) {
        const r = SPECIMEN_BY_ID.get(id)?.rarity;
        if (!r) continue;
        count += n - 1;
        yieldDust += (n - 1) * Math.round(DUST_ON_DUPLICATE[r] * 0.5);
      }
    }
    return { count, yieldDust };
  }, [owned]);
  const today = new Date().toISOString().slice(0, 10);

  /* 1. Overview actions */
  const claim = () => {
    if (game.claimDaily()) notify(tx('日常补给已入账 · +5 补给券', 'Daily supply credited · +5 tickets'));
  };
  const doExchange = () => {
    if (game.exchange()) notify(tx('晶尘已兑付 · +1 补给券', 'Dust exchanged · +1 ticket'));
    else notify(tx(`晶尘不足 · 需 ${DUST_PER_TICKET} 晶尘`, `Not enough dust · ${DUST_PER_TICKET} required`));
  };

  /* 2. Forge */
  const [craftRar, setCraftRar] = useState<Rarity | 'all'>('all');
  const [craftKind, setCraftKind] = useState<Kind | 'all'>('all');
  const [craftQ, setCraftQ] = useState('');
  const [craftedFlash, setCraftedFlash] = useState<string | null>(null);
  const forgeList = useMemo(() => {
    const q = norm(craftQ.trim());
    return SPECIMENS.filter((s) => !owned[s.id])
      .filter((s) => craftRar === 'all' || s.rarity === craftRar)
      .filter((s) => craftKind === 'all' || s.kind === craftKind)
      .filter((s) => !q || norm(`${s.nameZh} ${s.nameEn} ${s.formula} ${pad3(s.no)}`).includes(q))
      .sort((a, b) => a.no - b.no);
  }, [owned, craftRar, craftKind, craftQ]);
  const doRecycle = () => {
    const gained = game.recycleDuplicates();
    if (gained > 0) notify(tx(`重复标本已熔解 · +${gained} 晶尘`, `Duplicates melted · +${gained} dust`));
    else notify(tx('暂无重复标本可分解', 'No duplicate specimens to recycle'));
  };

  /* 3. Kindred */
  const [dob, setDob] = useState(birth?.date || '2004-06-15');
  const kindred = useMemo(() => kindredSpecimen(dob), [dob]);
  const doDetermine = () => {
    game.setBirth(dob, kindred.s.id);
    notify(tx(`本命标本已测定 · ${kindred.s.nameZh}`, `Kindred stone determined · ${kindred.s.nameEn}`));
  };
  const savedKindred = birth ? SPECIMEN_BY_ID.get(birth.id) ?? null : null;

  /* 4. Medallions */
  const medals = useMemo(() => [
    { id: 'first', icon: 'crystal', zh: '初入典藏', en: 'First Acquisition', noteZh: '收入第一件馆藏标本', noteEn: 'Acquire your first specimen', cur: Math.min(uniqueOwned, 1), target: 1 },
    { id: 'half', icon: 'layers', zh: '半壁岩馆', en: 'Half the Halls', noteZh: '收藏 25 件不同标本', noteEn: 'Collect 25 unique specimens', cur: Math.min(uniqueOwned, 25), target: 25 },
    { id: 'all', icon: 'atlas', zh: '大满贯博物学家', en: 'Grand Curator', noteZh: '收齐 79 件世界级标本', noteEn: 'Complete all 79 world specimens', cur: uniqueOwned, target: TOTAL },
    { id: 'ur', icon: 'sparkle', zh: '孤品奇遇', en: 'Rara Avis', noteZh: '至少收藏 1 件 UR 标本', noteEn: 'Own at least 1 UR specimen', cur: Math.min(tally.UR.owned, 1), target: 1 },
    { id: 'atlas', icon: 'atlas', zh: '全球踏勘', en: 'Global Reconnaissance', noteZh: '在图志中探访 20 个成矿省', noteEn: 'Explore 20 provinces in the Atlas', cur: Math.min(visitedProvinces.length, 20), target: 20 },
    { id: 'quiz', icon: 'quiz', zh: '镜下慧眼', en: 'Eye at the Ocular', noteZh: '答题正确 20 次，或最佳连击 ≥ 8', noteEn: '20 correct answers or a best streak ≥ 8', cur: quiz.correct >= 20 || quiz.best >= 8 ? 1 : Math.min(quiz.correct, 20), target: quiz.correct >= 20 || quiz.best >= 8 ? 1 : 20 },
    { id: 'forge', icon: 'forge', zh: '结晶炼金', en: 'Alchemical Crystallist', noteZh: '在结晶熔炉中合成 1 件标本', noteEn: 'Synthesize 1 specimen in the Forge', cur: Math.min(crafted, 1), target: 1 },
    { id: 'share', icon: 'share', zh: '拓印传世', en: 'Handed to Posterity', noteZh: '导出一张典藏证书', noteEn: 'Export 1 archival certificate', cur: Math.min(shared, 1), target: 1 },
  ], [uniqueOwned, tally.UR.owned, visitedProvinces.length, quiz.correct, quiz.best, crafted, shared]);
  const unlockedMedals = medals.filter((m) => m.cur >= m.target).length;

  /* 5. Certificate */
  const ownedSpecs = useMemo(() => SPECIMENS.filter((s) => owned[s.id]), [owned]);
  const daySpec = useMemo(() => specimenOfDay(), []);
  const [certId, setCertId] = useState<string>('');
  const certS = SPECIMEN_BY_ID.get(certId)
    ?? (birth ? SPECIMEN_BY_ID.get(birth.id) : undefined)
    ?? ownedSpecs[0]
    ?? daySpec;
  const certSerial = useMemo(() => `LT-${fnv(certS.id + ':' + (acquiredAt[certS.id] || 'STUDY'))}`, [certS.id, acquiredAt]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [certBusy, setCertBusy] = useState(false);

  useEffect(() => {
    if (tab !== 'certificate') return;
    let cancelled = false;
    setCertBusy(true);
    (async () => {
      try {
        const img = await loadImage(asset(certS.images.hand));
        if (cancelled || !canvasRef.current) return;
        await renderCertificate(canvasRef.current, { s: certS, lang, uniqueOwned, acquiredAt: acquiredAt[certS.id], img, serial: certSerial, matrixSeed: fnv(certS.id + certSerial) });
      } finally {
        if (!cancelled) setCertBusy(false);
      }
    })();
    return () => { cancelled = true; };
  }, [tab, certS, lang, uniqueOwned, acquiredAt, certSerial]);

  const download = () => {
    const c = canvasRef.current;
    if (!c) return;
    c.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lithotheca-${certS.id}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      game.recordShare();
      notify(tx('典藏证书已拓印并归档', 'Certificate sealed and archived'));
    }, 'image/png');
  };

  /* Reset */
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => {
    if (!confirmReset) return;
    const t = setTimeout(() => setConfirmReset(false), 6000);
    return () => clearTimeout(t);
  }, [confirmReset]);
  const doReset = () => {
    if (!confirmReset) { setConfirmReset(true); return; }
    game.reset();
    setConfirmReset(false);
    setCertId('');
    setDob('2004-06-15');
    notify(tx('本地存档已重置', 'Local archive reset'));
  };

  const certOwned = !!owned[certS.id];

  return (
    <div className="mx-auto max-w-[1480px] px-4 pb-24 pt-8 sm:px-6 lg:px-10">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <div className="eyebrow mb-2">{tx('馆长档案 · 典藏登记簿', 'Curator’s Archive · Registrar’s Ledger')}</div>
          <h1 className="h-display text-[30px] sm:text-[38px]" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <LogoMark size={26} />
            {tx('典藏档案室', 'The Cabinet')}
          </h1>
          <p className="prose-soft mt-2 max-w-[62ch] text-[14px]">
            {tx('以宝石般的克制，记录你与岩石之间的每一次相遇 —— 编目、熔炼、测定与防伪归档。', 'A restrained ledger of every encounter with stone — catalogued, forged, assayed and sealed.')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip num" title={tx('补给券', 'Tickets')}><Icon name="ticket" size={14} /> {tickets}</span>
          <span className="chip num" title={tx('晶尘', 'Crystal dust')}><Icon name="dust" size={14} /> {dust}</span>
          <span className="chip num"><Icon name="medal" size={14} /> {unlockedMedals}/{medals.length}</span>
        </div>
      </header>

      <nav className="scroll-x -mx-4 mb-8 px-4 sm:mx-0 sm:px-0" aria-label={tx('档案分区', 'Cabinet sections')}>
        <div className="segmented flex min-w-max gap-1">
          {TABS.map((t) => (
            <button key={t.id} className="chip" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
              <Icon name={t.icon} size={15} />
              <span className="font-medium">{lang === 'zh' ? t.zh : t.en}</span>
              <span className="text-ink-3 text-[11px]">{lang === 'zh' ? t.subEn : t.subZh}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* ---------------- 1. Overview ---------------- */}
      {tab === 'overview' && (
        <section>
          <SectionHead eyebrow={tx('一 · 馆藏总览', 'I · Catalogue Overview')} title={tx('馆藏总览与日常补给', 'Overview & Supply Desk')}
            sub={tx('全部统计实时取自本地存档，无需联网核验。', 'Every figure is computed live from the local archive.')} />
          <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
            <div className="panel p-6">
              <div className="eyebrow mb-3">{tx('已编目品种', 'Catalogued specimens')}</div>
              <div className="flex items-baseline gap-2">
                <span className="num h-display text-[44px] leading-none">{uniqueOwned}</span>
                <span className="num text-[18px] text-ink-3">/ {TOTAL}</span>
                <span className="ml-auto text-[12.5px] text-ink-3">{Math.round((uniqueOwned / TOTAL) * 100)}%</span>
              </div>
              <div className="mt-4"><Gauge value={uniqueOwned} max={TOTAL} ticks={20} label={tx('编目进度', 'Catalogue progress')} /></div>
              <div className="mt-6 grid grid-cols-5 gap-3">
                {(['UR', 'SSR', 'SR', 'R', 'N'] as Rarity[]).map((r) => (
                  <div key={r} className="min-w-0">
                    <Seal r={r} />
                    <div className="num mt-2 text-[15px]">{tally[r].owned}<span className="text-ink-3">/{tally[r].total}</span></div>
                    <div className="mt-2"><Gauge value={tally[r].owned} max={tally[r].total} ticks={0} /></div>
                  </div>
                ))}
              </div>
            </div>
            <div className="panel grid grid-cols-2 gap-x-5 gap-y-6 p-6">
              <div>
                <Stat label={tx('成矿省勘察', 'Provinces explored')} value={visitedProvinces.length} unit={`/ ${PROVINCE_TOTAL}`} />
                <div className="mt-2"><Gauge value={visitedProvinces.length} max={PROVINCE_TOTAL} ticks={8} /></div>
              </div>
              <div>
                <Stat label={tx('盲测答题正确', 'Quiz correct')} value={quiz.correct} unit={`/ ${quiz.answered}`} />
                <div className="label-serif mt-2 text-[12px] text-ink-3">{tx('最佳连击', 'Best streak')} <span className="num">{quiz.best}</span></div>
              </div>
              <div>
                <Stat label={tx('保底计数', 'Pity counter')} value={pity} unit={`/ ${PITY_LIMIT}`} />
                <div className="mt-2"><Gauge value={pity} max={PITY_LIMIT} ticks={8} /></div>
              </div>
              <div>
                <Stat label={tx('合成 · 证书', 'Forged · Certificates')} value={crafted} unit={`· ${shared}`} />
                <div className="label-serif mt-2 text-[12px] text-ink-3">{tx('重复熔解次数', 'Recycle passes')} <span className="num">{game.recycled}</span></div>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="panel flex flex-col p-6">
              <div className="eyebrow mb-2">{tx('日常馆长补给', 'Daily curator supply')}</div>
              <h3 className="label-serif text-[19px]">{tx('每日补给券', 'Daily Supply Tickets')}</h3>
              <p className="prose-soft mt-2 text-[13.5px]">{tx('每日签收一次，获得 5 张补给券，用于拆包。', 'Claim once a day for 5 supply tickets, spent on packs.')}</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button className="btn btn-primary" onClick={claim} disabled={lastDaily === today}>
                  <Icon name="gift" size={16} />
                  {lastDaily === today ? tx('今日已领取', 'Claimed today') : tx('领取日常补给 · +5 补给券', 'Claim daily · +5 tickets')}
                </button>
                <span className="num text-[12px] text-ink-3">{lastDaily || '—'}</span>
              </div>
            </div>
            <div className="panel flex flex-col p-6">
              <div className="eyebrow mb-2">{tx('晶尘兑换', 'Crystal dust exchange')}</div>
              <h3 className="label-serif text-[19px]">{tx('晶尘兑补给券', 'Dust → Supply Ticket')}</h3>
              <p className="prose-soft mt-2 text-[13.5px]">{tx(`${DUST_PER_TICKET} 晶尘兑换 1 张补给券。`, `${DUST_PER_TICKET} dust converts into 1 supply ticket.`)}</p>
              <div className="mt-4"><Gauge value={dust % DUST_PER_TICKET} max={DUST_PER_TICKET} ticks={10} /></div>
              <div className="num mt-1 text-[11.5px] text-ink-3">{dust} / {DUST_PER_TICKET}</div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button className="btn btn-primary" onClick={doExchange} disabled={dust < DUST_PER_TICKET}>
                  <Icon name="dust" size={16} />{tx('兑换 +1 补给券', 'Exchange +1 ticket')}
                </button>
                <Link to="/packs" className="btn btn-ghost btn-sm"><Icon name="pack" size={15} />{tx('前往拆包', 'Go to Packs')}<Icon name="arrowRight" size={14} /></Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ---------------- 2. Forge ---------------- */}
      {tab === 'forge' && (
        <section>
          <SectionHead eyebrow={tx('二 · 结晶熔炉', 'II · Crystal Forge')} title={tx('回收与定向合成', 'Recycling & Targeted Synthesis')}
            sub={tx('熔解重复标本回收晶尘，再以晶尘定向结晶尚未收录的标本。', 'Melt duplicates for dust, then crystallise the specimens you lack.')} />
          <div className="panel mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 p-5">
            <div className="min-w-0">
              <div className="eyebrow mb-1">{tx('重复标本', 'Duplicate specimens')} · <span className="num">{dupStats.count}</span></div>
              <div className="num text-[22px] leading-none">+{dupStats.yieldDust} <span className="text-[12px] text-ink-3">{tx('晶尘', 'dust')}</span></div>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-3">
              <span className="chip num"><Icon name="dust" size={14} /> {dust}</span>
              <button className="btn btn-primary btn-sm" onClick={doRecycle} disabled={dupStats.count === 0}>
                <Icon name="forge" size={15} />{tx(`分解全部重复标本 (+${dupStats.yieldDust} 晶尘)`, `Melt all duplicates (+${dupStats.yieldDust} dust)`)}
              </button>
            </div>
          </div>

          <div className="panel mb-6 p-5">
            <div className="eyebrow mb-3">{tx('定向合成', 'Targeted synthesis')}</div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="scroll-x flex min-w-0 items-center gap-2">
                <button className="chip" aria-pressed={craftRar === 'all'} onClick={() => setCraftRar('all')}>{tx('全部等级', 'All tiers')}</button>
                {RARITIES.map((r) => (
                  <button key={r} className="chip px-2" aria-pressed={craftRar === r} onClick={() => setCraftRar(craftRar === r ? 'all' : r)} aria-label={r}><Seal r={r} /></button>
                ))}
                <span className="mx-1 h-5 w-px bg-[var(--hairline)]" />
                <button className="chip" aria-pressed={craftKind === 'all'} onClick={() => setCraftKind('all')}>{tx('全部类别', 'All kinds')}</button>
                {KINDS.map((k) => (
                  <button key={k} className="chip" aria-pressed={craftKind === k} onClick={() => setCraftKind(craftKind === k ? 'all' : k)}>{kindLabel(k, lang)}</button>
                ))}
              </div>
              <label className="ml-auto flex items-center gap-2">
                <Icon name="search" size={15} />
                <input className="input h-9 w-[200px] rounded-full px-3 text-[13px]" value={craftQ} onChange={(e) => setCraftQ(e.target.value)}
                  placeholder={tx('检索名称 · 化学式 · 编号', 'Name · formula · number')} aria-label={tx('检索标本', 'Search specimens')} />
              </label>
            </div>
          </div>

          {forgeList.length === 0 ? (
            <div className="panel p-8 text-center">
              <p className="prose-soft">{tx('该筛选条件下已无可合成标本 —— 或许你已经全部收藏。', 'Nothing left to synthesise under these filters — perhaps the collection is complete.')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {forgeList.map((s) => {
                const cost = CRAFT_COST[s.rarity];
                const can = dust >= cost;
                return (
                  <div key={s.id} className={`panel flex gap-3 p-3 ${craftedFlash === s.id ? 'ring-1' : ''}`} style={craftedFlash === s.id ? { outline: '1px solid var(--brass)', outlineOffset: 2 } : undefined}>
                    <img src={asset(s.images.thumb)} alt={s.nameZh} loading="lazy" decoding="async" draggable={false}
                      className="h-[84px] w-[64px] shrink-0 rounded-[6px] object-cover" style={{ boxShadow: 'inset 0 0 0 1px var(--hairline)' }} />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-2 text-[11px] text-ink-3">
                        <span className="num">№ {pad3(s.no)}</span><Seal r={s.rarity} />
                        <span className="ml-auto">{kindLabel(s.kind, lang)}</span>
                      </div>
                      <button className="block max-w-full truncate text-left font-medium text-ink hover:text-brass" onClick={() => openDossier(s.id)} title={tx('查看档案', 'Open dossier')}>
                        {lang === 'zh' ? s.nameZh : s.nameEn}
                      </button>
                      <div className="label-serif truncate text-[12px] text-ink-3">{lang === 'zh' ? s.nameEn : s.nameZh}</div>
                      <div className="num mt-1 truncate text-[11.5px] text-ink-2">{s.formula}</div>
                      <div className="mt-2 flex items-center gap-2">
                        <button className="btn btn-sm flex-1" disabled={!can}
                          title={can ? tx('消耗晶尘合成此标本', 'Spend dust to synthesise') : tx('晶尘不足', 'Not enough dust')}
                          onClick={() => {
                            if (game.craft(s.id)) {
                              setCraftedFlash(s.id);
                              notify(tx(`定向结晶成功 · ${s.nameZh}`, `Synthesis complete · ${s.nameEn}`));
                              setTimeout(() => setCraftedFlash(null), 1400);
                            }
                          }}>
                          <span className="num">{cost}</span>
                          <Icon name="dust" size={13} />
                          {tx('定向结晶', 'Synthesize')}
                        </button>
                        <button className="icon-btn" onClick={() => openDossier(s.id)} aria-label={tx('查看档案', 'Open dossier')}><Icon name="book" size={16} /></button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ---------------- 3. Kindred ---------------- */}
      {tab === 'kindred' && (() => {
        const probe = ageMatches(dob);
        const cosmic = cosmicFor(dob, kindred.targetMa);
        const p = kindred.s;
        const prov = PROVINCE_BY_ID.get(p.province);
        return (
          <section>
            <SectionHead eyebrow={tx('三 · 本命测定', 'III · Kindred Assay')} title={tx('本命地质标本测定', 'Kindred Geologic Specimen')}
              sub={tx('将地球 45.67 亿年视作一部年历：以你的诞辰为刻度，在年代谱系中测定与你共鸣的岩石。', 'Compress Earth’s 4,567 Ma into a calendar year; your birthday fixes a point on it, and the closest stone steps forward.')} />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="panel p-6">
                <div className="eyebrow mb-2">{tx('诞辰', 'Birth date')}</div>
                <label className="flex flex-wrap items-center gap-3">
                  <Icon name="hourglass" size={18} />
                  <input type="date" className="input" value={dob} max="9999-12-31" onChange={(e) => setDob(e.target.value || '2004-06-15')} aria-label={tx('出生日期', 'Date of birth')} />
                  <button className="btn btn-primary" onClick={doDetermine}>
                    <Icon name="sparkle" size={16} />{tx('测定本命标本', 'Determine Kindred Stone')}
                  </button>
                </label>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="eyebrow mb-1">{tx('距今年代刻度', 'Timeline position')}</div>
                    <div className="num text-[24px] leading-none">{probe.targetMa} <span className="text-[12px] text-ink-3">Ma</span></div>
                    <div className="label-serif mt-1 text-[12px] text-ink-3">{tx('地球年历第', 'Earth-year day')} <span className="num">{dayOfYear(dob)}</span> / 366</div>
                  </div>
                  <div>
                    <div className="eyebrow mb-1">{tx('年历类比', 'Cosmic-year analogy')}</div>
                    <div className="prose-soft text-[13px]">{tx('若将地球 46 亿年浓缩为一年历法，你的诞辰对应距今', 'Compress 4.6 Ga into one calendar year and your birthday falls on')}</div>
                    <div className="mt-1 font-medium text-ink">{lang === 'zh' ? cosmic.zh : cosmic.en}</div>
                    <div className="num mt-1 text-[11.5px] text-ink-3">{lang === 'zh' ? cosmic.labelZh : cosmic.labelEn}</div>
                  </div>
                </div>
                <div className="mt-6 border-t border-line pt-4">
                  <div className="eyebrow mb-2">{tx('测定依据 · 年代邻近谱', 'Assay basis · age neighbourhood')}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {probe.top.slice(0, 5).map((x) => (
                      <span key={x.s.id} className="chip num" title={`Δlog ${x.d.toFixed(3)}`}>
                        № {pad3(x.s.no)} {formatAgeRange(x.s.ageMa)}
                      </span>
                    ))}
                  </div>
                </div>
                {savedKindred && (
                  <div className="mt-5 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-3">
                    <Icon name="check" size={14} />
                    {tx('已登记的本命标本', 'Registered kindred stone')}
                    <span className="text-ink">{lang === 'zh' ? savedKindred.nameZh : savedKindred.nameEn}</span>
                    <span className="num">{birth?.date}</span>
                  </div>
                )}
              </div>

              <div className="mx-auto w-full max-w-[260px]"><SpecimenCard s={p} locked={false} /></div>
            </div>

            <div className="panel mt-6 grid gap-6 p-6 md:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <div className="eyebrow mb-2"><span className="num">№ {pad3(p.no)}</span> · <Seal r={p.rarity} className="align-middle" /></div>
                <h3 className="h-display text-[24px]">{lang === 'zh' ? p.nameZh : p.nameEn}</h3>
                <div className="label-serif text-[13px] text-ink-3">{lang === 'zh' ? p.nameEn : p.nameZh} · {p.formula}</div>
                <blockquote className="mt-4 border-l-2 pl-4 text-[14px] italic" style={{ borderColor: 'var(--brass)', color: 'var(--ink-2)' }}>
                  {lang === 'zh' ? `「${p.quoteZh}」` : `“${p.quoteEn}”`}
                </blockquote>
                <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3 text-[13px]">
                  <div><dt className="eyebrow mb-1">{tx('地质年代', 'Geologic age')}</dt><dd className="num">{formatAgeRange(p.ageMa)}</dd></div>
                  <div><dt className="eyebrow mb-1">{tx('成矿省', 'Province')}</dt><dd>{prov ? (lang === 'zh' ? prov.nameZh : prov.nameEn) : p.province}</dd></div>
                  <div><dt className="eyebrow mb-1">{tx('成因模型', 'Genesis')}</dt><dd className="prose-soft">{lang === 'zh' ? p.modelZh : p.modelEn}</dd></div>
                  <div><dt className="eyebrow mb-1">{tx('保存状态', 'Holdings')}</dt><dd>{owned[p.id] ? <span className="text-brass">{tx('已藏于陈列柜', 'In your cabinet')}</span> : tx('测定预览 · 未收藏', 'Assay preview · not owned')}</dd></div>
                </dl>
              </div>
              <div className="flex flex-col gap-2 md:items-end md:justify-end">
                <button className="btn btn-sm" onClick={() => openDossier(p.id)}><Icon name="book" size={15} />{tx('打开标本档案', 'Open dossier')}</button>
                <button className="btn btn-primary btn-sm" onClick={() => goTo('/packs?pack=soul')}><Icon name="pack" size={15} />{tx('本命补给', 'Kindred Supply')}</button>
              </div>
            </div>
          </section>
        );
      })()}

      {/* ---------------- 4. Medallions ---------------- */}
      {tab === 'medals' && (
        <section>
          <SectionHead eyebrow={tx('四 · 典藏勋章', 'IV · Curator Medallions')} title={tx('典藏勋章 · 成就印记', 'Medallions & Achievement Seals')}
            sub={tx('八枚低调的金属印记，记录馆长生涯中的里程碑 —— 全部由本地存档实时计算。', 'Eight restrained metal seals marking milestones — all computed live from your archive.')}
            action={<span className="chip num"><Icon name="medal" size={14} /> {unlockedMedals} / {medals.length}</span>} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {medals.map((m) => {
              const done = m.cur >= m.target;
              return (
                <div key={m.id} className="panel relative flex flex-col p-5"
                  style={done ? { borderColor: 'var(--brass)', boxShadow: 'inset 0 0 0 1px color-mix(in oklab, var(--brass) 55%, transparent), 0 10px 30px -24px var(--brass)' } : undefined}>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-full"
                      style={done
                        ? { border: '1px solid var(--brass)', color: 'var(--brass)', background: 'radial-gradient(circle at 32% 28%, color-mix(in oklab, var(--brass) 24%, transparent), transparent 70%)' }
                        : { border: '1px solid var(--hairline-2)', color: 'var(--ink-3)' }}>
                      <Icon name={m.icon} size={20} />
                    </span>
                    <span className="eyebrow" style={{ color: done ? 'var(--brass)' : undefined }}>{done ? tx('已典藏', 'Sealed') : tx('待典藏', 'Pending')}</span>
                  </div>
                  <div className="label-serif text-[17px] text-ink">{lang === 'zh' ? m.zh : m.en}</div>
                  <div className="label-serif mb-1 text-[12px] text-ink-3">{lang === 'zh' ? m.en : m.zh}</div>
                  <p className="prose-soft mb-4 text-[12.5px]">{lang === 'zh' ? m.noteZh : m.noteEn}</p>
                  <div className="mt-auto">
                    <div className="num mb-1 text-right text-[12px] text-ink-2">{m.cur} / {m.target}</div>
                    <Gauge value={m.cur} max={m.target} ticks={8} label={lang === 'zh' ? m.zh : m.en} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ---------------- 5. Certificate ---------------- */}
      {tab === 'certificate' && (
        <section>
          <SectionHead eyebrow={tx('五 · 防伪归档', 'V · Anti-counterfeit Archive')} title={tx('防伪典藏证书', 'Archival Specimen Certificate')}
            sub={tx('以 900 × 1240 高清画布绘制馆藏级证书，附确定性序列号与几何校验印记。', 'A museum-grade certificate rendered at 900 × 1240 px with a deterministic serial and geometric verification seal.')} />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="panel p-4 sm:p-6">
              <div className="relative mx-auto w-full" style={{ maxWidth: 460, aspectRatio: `${W} / ${H}` }}>
                <canvas ref={canvasRef} className="block h-auto w-full" style={{ aspectRatio: `${W} / ${H}`, background: '#0c0c0e', boxShadow: '0 18px 50px -30px rgba(0,0,0,.7)' }}
                  aria-label={tx('典藏证书预览', 'Certificate preview')} />
                {certBusy && <div className="skeleton absolute inset-0" />}
              </div>
            </div>
            <div className="flex flex-col gap-5">
              <div className="panel p-5">
                <div className="eyebrow mb-2">{tx('选择标本', 'Select specimen')}</div>
                <select className="input w-full text-[13px]" value={certS.id} onChange={(e) => setCertId(e.target.value)} aria-label={tx('选择证书标本', 'Choose certificate specimen')}>
                  {ownedSpecs.length === 0 && <option value={certS.id}>{tx(`当日标本 · ${certS.nameZh}`, `Specimen of the day · ${certS.nameEn}`)}</option>}
                  {ownedSpecs.length > 0 && (
                    <optgroup label={tx('已收藏', 'Owned')}>
                      {ownedSpecs.map((s) => <option key={s.id} value={s.id}>№ {pad3(s.no)} · {lang === 'zh' ? s.nameZh : s.nameEn} · {s.rarity}</option>)}
                    </optgroup>
                  )}
                  {savedKindred && !owned[savedKindred.id] && (
                    <optgroup label={tx('本命标本', 'Kindred stone')}>
                      <option value={savedKindred.id}>№ {pad3(savedKindred.no)} · {lang === 'zh' ? savedKindred.nameZh : savedKindred.nameEn} · {savedKindred.rarity}</option>
                    </optgroup>
                  )}
                  {!owned[daySpec.id] && daySpec.id !== savedKindred?.id && (
                    <optgroup label={tx('当日标本', 'Specimen of the day')}>
                      <option value={daySpec.id}>№ {pad3(daySpec.no)} · {lang === 'zh' ? daySpec.nameZh : daySpec.nameEn} · {daySpec.rarity}</option>
                    </optgroup>
                  )}
                </select>
                <dl className="mt-4 space-y-2 text-[12.5px]">
                  <div className="flex justify-between gap-3"><dt className="text-ink-3">{tx('序列号', 'Serial')}</dt><dd className="num text-ink">{certSerial}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-ink-3">{tx('统计口径', 'Cabinet')}</dt><dd className="num text-ink">{uniqueOwned}/{TOTAL}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-ink-3">{tx('收藏状态', 'Holdings')}</dt><dd className={certOwned ? 'text-brass' : 'text-ink-2'}>{certOwned ? tx('已收藏', 'Owned') : tx('未收藏 · 研习记录', 'Not owned · study record')}</dd></div>
                </dl>
                <div className="mt-4 flex flex-col gap-2">
                  <button className="btn btn-primary" onClick={download} disabled={certBusy}><Icon name="download" size={16} />{tx('下载 PNG 证书', 'Download Certificate')}</button>
                  <button className="btn btn-sm" onClick={() => openDossier(certS.id)}><Icon name="book" size={15} />{tx('查看标本档案', 'Open dossier')}</button>
                </div>
                <p className="prose-soft mt-3 text-[11.5px]">{tx('证书内嵌确定性序列号与 11 × 11 几何校验印记，修改任一字符即无法复现。', 'The certificate embeds a deterministic serial and an 11 × 11 geometric verification seal.')}</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ---------------- Reset ---------------- */}
      <footer className="mt-14 border-t border-line pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11.5px] text-ink-3">{tx('本档案仅保存在此浏览器本地。', 'This archive lives only in this browser.')}</p>
          <button className="btn btn-ghost btn-sm" onClick={doReset} aria-label={tx('重置本地存档', 'Reset local archive')}
            style={confirmReset ? { color: 'var(--signal)', borderColor: 'color-mix(in oklab, var(--signal) 50%, transparent)' } : { color: 'var(--ink-3)' }}>
            <Icon name="reset" size={14} />
            {confirmReset ? tx('再次点击以确认重置全部进度', 'Click again to erase all progress') : tx('重置本地存档', 'Reset Local Archive')}
          </button>
        </div>
      </footer>
    </div>
  );
}

