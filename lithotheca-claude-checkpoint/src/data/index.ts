import specimensJson from './generated/specimens.json';
import provincesJson from './generated/provinces.json';
import regimesJson from './generated/regimes.json';
import traitsJson from './generated/traits.json';
import pairsJson from './generated/pairs.json';
import studyJson from './generated/study.json';
import studyPairsJson from './generated/study-pairs.json';
import type { AnyEntry, ConfusablePair, Province, Rarity, Regime, RegimeId, Specimen, StudyEntry, StudyRule, Trait, VolumeId } from './types';

export const SPECIMENS = specimensJson as unknown as Specimen[];
export const PROVINCES = provincesJson as unknown as Province[];
export const REGIMES = regimesJson as unknown as Regime[];
export const TRAITS = traitsJson as unknown as Trait[];
export const PAIRS = pairsJson as unknown as ConfusablePair[];
export const STUDY = studyJson as unknown as StudyEntry[];
export const STUDY_RULES = studyPairsJson as unknown as StudyRule[];

export const SPECIMEN_BY_ID = new Map(SPECIMENS.map((s) => [s.id, s]));
export const STUDY_BY_ID = new Map(STUDY.map((s) => [s.id, s]));
export const STUDY_BY_CODE = new Map(STUDY.map((s) => [s.code, s]));
export const PROVINCE_BY_ID = new Map(PROVINCES.map((p) => [p.id, p]));
export const TRAIT_BY_ID = new Map(TRAITS.map((t) => [t.id, t]));
export const REGIME_BY_ID = new Map(REGIMES.map((r) => [r.id, r]));

export const getEntry = (id: string): AnyEntry | undefined => SPECIMEN_BY_ID.get(id) ?? STUDY_BY_ID.get(id);

export const RARITIES: Rarity[] = ['N', 'R', 'SR', 'SSR', 'UR'];
export const RARITY_RANK: Record<Rarity, number> = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4 };

/** Regime palette: desaturated mineral colours + distinct glyph shapes (colour-blind safe). */
export const REGIME_STYLE: Record<RegimeId, { color: string; glyph: 'square' | 'triangle' | 'diamond' | 'circle' | 'hexagon' | 'ring' }> = {
  craton: { color: '#b98a4b', glyph: 'square' },
  subduction: { color: '#b4593f', glyph: 'triangle' },
  collision: { color: '#8e7aa6', glyph: 'diamond' },
  rift: { color: '#5f8f73', glyph: 'circle' },
  basin: { color: '#6f8c86', glyph: 'hexagon' },
  ocean: { color: '#4f7392', glyph: 'ring' },
};

export const VOLUMES: { id: VolumeId; zh: string; en: string; noteZh: string; noteEn: string; count: number }[] = [
  { id: 'world', zh: '世界成矿典藏', en: 'World Metallogenic Collection', noteZh: '79 件世界级标本 · 收藏解锁', noteEn: '79 world-class specimens · collectible', count: SPECIMENS.length },
  { id: 'ug-minerals', zh: '本科造岩与矿石矿物篇', en: 'Undergraduate Minerals', noteZh: 'PPL/XPL 与 RL 光学参数 · 研习卷', noteEn: 'PPL/XPL & RL optics · study volume', count: STUDY.filter((s) => s.volume === 'ug-minerals').length },
  { id: 'ug-rocks', zh: '本科三大岩篇', en: 'Undergraduate Rocks', noteZh: '岩浆 · 沉积 · 变质 · 研习卷', noteEn: 'Igneous · Sedimentary · Metamorphic', count: STUDY.filter((s) => s.volume === 'ug-rocks').length },
];

export const specimensInProvince = (pid: string) => SPECIMENS.filter((s) => s.province === pid);

/** Deterministic “specimen of the day”. */
export function specimenOfDay(date = new Date()): Specimen {
  const key = date.getFullYear() * 1000 + Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 864e5);
  let h = 2166136261;
  for (const c of String(key)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return SPECIMENS[Math.abs(h) % SPECIMENS.length];
}
