import type { AnyEntry } from '@/data/types';
import { isSpecimen } from '@/data/types';
import { anisoLevelOf, hasInternalReflection, retardationOf } from '@/lib/optics';

export type MicroMode = 'ppl' | 'xpl' | 'rl' | 'rlx';

export interface MicroParams {
  gamma: number;
  reflected: boolean;
  colors: [string, string, string, string];
  seed: number;
  scale: number;
  poly: number;
  relief: number;
  cleave: number;
  aniso: number;
  ir: number;
}

const seedOf = (id: string) => {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 37.0;
};

const TINTS: [RegExp, string][] = [[/绿|翠|橄榄|开心果/, '#a9c39a'], [/蓝|靛|紫/, '#9bb0cf'], [/红|粉|玫瑰/, '#d9a7a1'], [/褐|黑|暗/, '#9a8068'], [/黄|金/, '#ddcd94']];
const ORE_TINTS: [RegExp, string][] = [[/金黄|亮黄|深亮黄|奶油黄/, '#e2c968'], [/纯亮白|纯白|亮白|锡白|银白/, '#eceae4'], [/蓝/, '#8aa0c8'], [/粉|棕|玫瑰/, '#c9a28d'], [/灰/, '#a9acb1']];

function tintFrom(text: string, table: [RegExp, string][], fallback: string) {
  for (const [re, c] of table) if (re.test(text)) return c;
  return fallback;
}

export function microParams(e: AnyEntry): MicroParams {
  const reflected = isSpecimen(e) ? e.optics.mode === 'reflected' : e.mode === 'reflected';
  const gamma = retardationOf(e) ?? 0;
  const seed = seedOf(e.id);
  let colors: [string, string, string, string];
  let poly = 0, scale = 4.2, relief = 0.4, cleave = 0.6;

  if (isSpecimen(e)) {
    const mc = e.microColors.length >= 4 ? e.microColors : [...e.microColors, ...e.palette].slice(0, 4);
    colors = [mc[0], mc[1], mc[2], mc[3]] as [string, string, string, string];
    poly = e.kind === 'mineral' ? 0.0 : 1.0;
    if (e.optics.mode === 'transmitted') {
      if (e.optics.opticSign === 'Poly') poly = 1;
      relief = Math.min(1, (e.optics.reliefZh.match(/\+/g) || []).length / 4);
    }
    scale = e.kind === 'mineral' ? 3.2 : 6.0;
    cleave = e.kind === 'mineral' ? 1 : 0.4;
  } else if (e.mode === 'reflected') {
    const ore = tintFrom(e.reflectance || '', ORE_TINTS, '#cfcabe');
    colors = ['#2a2c31', ore, ore, '#8d8f93'];
    poly = 1;
    scale = 5.2;
  } else if (e.kind === 'rock') {
    const t = tintFrom(e.key + (e.assemblage || ''), TINTS, '#cfc6b4');
    colors = ['#ece8de', t, '#d8d2c4', '#bfb6a3'];
    poly = 1;
    scale = e.rockClass === 'sedimentary' ? 7.5 : 5.5;
    relief = 0.35;
  } else {
    const t = tintFrom(e.key + e.nameZh, TINTS, '#e6e1d4');
    colors = ['#ece8de', t, t, '#e2ddd0'];
    relief = Math.min(1, ((e.relief || '').match(/\+/g) || []).length / 4);
    scale = 3.2;
    cleave = 1;
  }
  return { gamma, reflected, colors, seed, scale, poly, relief, cleave, aniso: anisoLevelOf(e), ir: hasInternalReflection(e) ? 1 : 0 };
}
