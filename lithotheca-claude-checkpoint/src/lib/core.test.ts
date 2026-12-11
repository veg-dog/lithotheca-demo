import { describe, expect, it } from 'vitest';
import { interferenceColor, extinction, retardationOf, interferenceOrder } from './optics';
import { openPack, PACKS, mulberry32, PITY_LIMIT, rollRarity, BASE_RATES } from './gacha';
import { SPECIMENS, STUDY } from '@/data';

describe('Michel-Lévy interference colours', () => {
  it('is black at zero retardation', () => {
    const [r, g, b] = interferenceColor(0);
    expect(r + g + b).toBeLessThan(0.02);
  });
  it('first-order grey-white around 250 nm is near neutral and bright', () => {
    const [r, g, b] = interferenceColor(250);
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(0.18);
    expect(g).toBeGreaterThan(0.5);
  });
  it('first-order red ~550 nm is red/magenta dominant', () => {
    const [r, g] = interferenceColor(550);
    expect(r).toBeGreaterThan(g);
  });
  it('second-order blue ~650 nm is blue dominant', () => {
    const [r, , b] = interferenceColor(650);
    expect(b).toBeGreaterThan(r);
  });
  it('high-order white converges to grey', () => {
    const [r, g, b] = interferenceColor(6000);
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(0.08);
  });
  it('extinguishes four times per revolution', () => {
    const zeros = [0, 90, 180, 270].map((a) => extinction(a, 0));
    zeros.forEach((z) => expect(z).toBeLessThan(1e-9));
    expect(extinction(45, 0)).toBeCloseTo(1);
  });
  it('calcite (δ=0.172) is high-order white, quartz (δ=0.009) 1st order', () => {
    const calcite = STUDY.find((s) => s.code === 'M44')!;
    const quartz = STUDY.find((s) => s.code === 'M01')!;
    expect(interferenceOrder(retardationOf(calcite)!).en).toBe('High-order white');
    expect(interferenceOrder(retardationOf(quartz)!).en).toBe('1st order');
  });
});

describe('Booster maths', () => {
  it('rates sum to one for every pack', () => {
    for (const p of PACKS) expect(Object.values(p.rates).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  });
  it('every rarity tier has specimens', () => {
    for (const r of ['N', 'R', 'SR', 'SSR', 'UR']) expect(SPECIMENS.some((s) => s.rarity === r)).toBe(true);
  });
  it('respects hard pity', () => {
    const rng = mulberry32(7);
    let pity = 0;
    let maxGap = 0;
    for (let i = 0; i < 3000; i++) {
      const { pulls, pity: np } = openPack(PACKS[0], 1, pity, rng);
      pity = np;
      maxGap = Math.max(maxGap, pity);
      expect(['N', 'R', 'SR', 'SSR', 'UR']).toContain(pulls[0].rarity);
    }
    expect(maxGap).toBeLessThan(PITY_LIMIT);
  });
  it('ten-pull always contains SR or better', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 400; i++) {
      const { pulls } = openPack(PACKS[0], 10, 0, rng);
      expect(pulls.some((p) => ['SR', 'SSR', 'UR'].includes(p.rarity))).toBe(true);
    }
  });
  it('observed odds track configured rates', () => {
    const rng = mulberry32(1);
    const n = 40000;
    const c: Record<string, number> = {};
    for (let i = 0; i < n; i++) { const r = rollRarity(BASE_RATES, rng); c[r] = (c[r] || 0) + 1; }
    expect(c.N / n).toBeCloseTo(0.4, 1);
    expect(c.UR / n).toBeCloseTo(0.02, 1);
  });
  it('pulls always reference real specimens with matching rarity', () => {
    const rng = mulberry32(3);
    const ids = new Map(SPECIMENS.map((s) => [s.id, s.rarity]));
    for (const pack of PACKS) {
      const { pulls } = openPack(pack, 10, 0, rng, { birthId: SPECIMENS[0].id });
      pulls.forEach((p) => expect(ids.get(p.id)).toBe(p.rarity));
    }
  });
});
