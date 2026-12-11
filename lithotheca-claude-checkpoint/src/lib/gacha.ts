import type { Rarity, RegimeId, Specimen } from '@/data/types';
import { PROVINCE_BY_ID, SPECIMENS } from '@/data';
import { eonOf, midAge } from './format';

export type Rates = Record<Rarity, number>;
export const BASE_RATES: Rates = { N: 0.4, R: 0.33, SR: 0.18, SSR: 0.07, UR: 0.02 };
export const PITY_LIMIT = 40; // SSR+ guaranteed on the 40th pull without one

export interface PackDef {
  id: string;
  cover: string;
  nameZh: string; nameEn: string;
  taglineZh: string; taglineEn: string;
  cost: number;
  rates: Rates;
  regime?: RegimeId;
  boost?: (s: Specimen, ctx: { birthId?: string | null }) => boolean;
}

const regimePack = (regime: RegimeId, nameZh: string, nameEn: string, taglineZh: string, taglineEn: string): PackDef => ({
  id: regime, cover: `packs/${regime}.webp`, nameZh, nameEn, taglineZh, taglineEn, cost: 1, rates: BASE_RATES, regime,
  boost: (s) => PROVINCE_BY_ID.get(s.province)?.regime === regime,
});

export const PACKS: PackDef[] = [
  { id: 'basic', cover: 'packs/basic.webp', nameZh: '典藏补给', nameEn: 'Curator’s Supply', taglineZh: '全库 79 种标本均衡投放', taglineEn: 'Balanced draw across all 79 specimens', cost: 1, rates: BASE_RATES },
  regimePack('craton', '克拉通基底', 'Craton Basement', '太古宙核心 · BIF 与岩浆矿床', 'Archean cores, BIF & magmatic ores'),
  regimePack('subduction', '俯冲岛弧', 'Subduction Arc', '斑岩铜 · 浅成低温金银', 'Porphyry copper & epithermal gold'),
  regimePack('collision', '碰撞造山', 'Collision Orogen', '超高压 · 伟晶岩 · 宝石', 'UHP rocks, pegmatites & gems'),
  regimePack('rift', '大陆裂谷', 'Continental Rift', 'LIP · IOCG · 层状杂岩', 'LIPs, IOCG & layered intrusions'),
  regimePack('basin', '沉积盆地', 'Sedimentary Basin', '层控 · 风化壳 · 化石', 'Stratabound, supergene & fossils'),
  regimePack('ocean', '深海洋脊', 'Abyssal Ridge', '热液喷口 · 结核 · 蛇纹岩', 'Vents, nodules & ophiolites'),
  { id: 'china', cover: 'packs/china.webp', nameZh: '中国地质', nameEn: 'Geology of China', taglineZh: '白云鄂博 · 大别山 · 金川等中国名矿', taglineEn: 'Bayan Obo, Dabie, Jinchuan & more', cost: 1, rates: BASE_RATES, boost: (s) => s.traits.includes('chinaGeo') },
  { id: 'soul', cover: 'packs/soul.webp', nameZh: '本命补给', nameEn: 'Kindred Supply', taglineZh: '偏向与你本命标本同一地质宙代', taglineEn: 'Weighted to your kindred specimen’s eon', cost: 2, rates: { N: 0.3, R: 0.35, SR: 0.23, SSR: 0.09, UR: 0.03 }, boost: (s, ctx) => {
    const b = ctx.birthId ? SPECIMENS.find((x) => x.id === ctx.birthId) : null;
    return !!b && eonOf(midAge(b)).en === eonOf(midAge(s)).en;
  } },
  { id: 'golden', cover: 'packs/golden.webp', nameZh: '黄金精选', nameEn: 'Gilded Reserve', taglineZh: '无 N 级 · SSR/UR 概率翻倍', taglineEn: 'No commons · doubled SSR/UR odds', cost: 3, rates: { N: 0, R: 0.45, SR: 0.36, SSR: 0.14, UR: 0.05 } },
];
export const PACK_BY_ID = new Map(PACKS.map((p) => [p.id, p]));

export const DUST_ON_DUPLICATE: Record<Rarity, number> = { N: 5, R: 15, SR: 40, SSR: 120, UR: 400 };
export const CRAFT_COST: Record<Rarity, number> = { N: 30, R: 80, SR: 220, SSR: 650, UR: 1800 };
export const DUST_PER_TICKET = 120;

/** Mulberry32 seeded PRNG (tests) — Math.random in production. */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BY_RARITY = new Map<Rarity, Specimen[]>();
for (const s of SPECIMENS) BY_RARITY.set(s.rarity, [...(BY_RARITY.get(s.rarity) || []), s]);

export function rollRarity(rates: Rates, rng: () => number): Rarity {
  const order: Rarity[] = ['UR', 'SSR', 'SR', 'R', 'N'];
  let r = rng();
  for (const k of order) {
    if (r < rates[k]) return k;
    r -= rates[k];
  }
  return rates.N > 0 ? 'N' : 'R';
}

export interface Pull { id: string; rarity: Rarity }

export function openPack(pack: PackDef, count: 1 | 10, pity: number, rng: () => number, ctx: { birthId?: string | null } = {}): { pulls: Pull[]; pity: number } {
  const pulls: Pull[] = [];
  let p = pity;
  for (let i = 0; i < count; i++) {
    let rarity = rollRarity(pack.rates, rng);
    if (p + 1 >= PITY_LIMIT && rarity !== 'SSR' && rarity !== 'UR') rarity = rng() < 0.25 ? 'UR' : 'SSR';
    if (count === 10 && i === 9 && !pulls.some((x) => x.rarity !== 'N' && x.rarity !== 'R') && (rarity === 'N' || rarity === 'R')) rarity = 'SR';
    p = rarity === 'SSR' || rarity === 'UR' ? 0 : p + 1;
    const pool = BY_RARITY.get(rarity) || SPECIMENS;
    const boosted = pack.boost ? pool.filter((s) => pack.boost!(s, ctx)) : [];
    const source = boosted.length && rng() < 0.65 ? boosted : pool;
    pulls.push({ id: source[Math.floor(rng() * source.length)].id, rarity });
  }
  return { pulls, pity: p };
}
