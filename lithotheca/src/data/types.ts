export type Rarity = 'N' | 'R' | 'SR' | 'SSR' | 'UR';
export type Kind = 'ore' | 'rock' | 'mineral' | 'tectonic';
export type RegimeId = 'craton' | 'subduction' | 'collision' | 'rift' | 'basin' | 'ocean';
export type VolumeId = 'world' | 'ug-minerals' | 'ug-rocks';

export interface TransmittedOptics {
  mode: 'transmitted';
  mohs: string;
  reliefZh: string; reliefEn: string;
  interferenceZh: string; interferenceEn: string; interferencePos: number;
  extinctionZh: string; extinctionEn: string;
  opticSign: string;
  cleavageZh: string; cleavageEn: string;
  anisoLevel: number;
}
export interface ReflectedOptics {
  mode: 'reflected';
  mohs: string;
  reflectance: string; reflectanceEn: string;
  bireflectanceZh: string; bireflectanceEn: string;
  anisotropismZh: string; anisotropismEn: string;
  internalRefZh: string; internalRefEn: string;
  anisoLevel: number;
}
export type Optics = TransmittedOptics | ReflectedOptics;

export interface Specimen {
  id: string;
  no: number;
  volume: 'world';
  kind: Kind;
  rarity: Rarity;
  province: string;
  biome: string;
  palette: string[];
  microColors: string[];
  microTexture: string;
  nameZh: string; nameEn: string;
  modelZh: string; modelEn: string;
  formula: string;
  ageMa: [number, number];
  stats: number[];
  traits: string[];
  microNoteZh: string; microNoteEn: string;
  quoteZh: string; quoteEn: string;
  clueZh: string; clueEn: string;
  images: { hand: string; thumb: string; micro: string | null };
  optics: Optics;
  curatedOptics: boolean;
}

export interface StudyEntry {
  id: string;
  code: string;
  batch: string;
  nameZh: string; nameEn: string;
  volume: 'ug-minerals' | 'ug-rocks';
  kind: 'mineral' | 'ore' | 'rock';
  mode: 'transmitted' | 'reflected';
  formula?: string;
  hardness?: string;
  relief?: string;
  interference?: string;
  delta?: number | null;
  extinction?: string;
  sign?: string;
  reflectance?: string;
  bireflectance?: string;
  anisotropism?: string;
  rockClass?: 'igneous' | 'sedimentary' | 'metamorphic';
  subclass?: string;
  assemblage?: string;
  key: string;
}

export interface Province {
  id: string;
  regime: RegimeId;
  lon: number; lat: number;
  nameZh: string; nameEn: string;
  tectZh: string; tectEn: string;
  petroZh: string; petroEn: string;
  minerZh: string; minerEn: string;
  oreMicZh: string; oreMicEn: string;
  depZh: string; depEn: string;
}
export interface Regime { id: RegimeId; zh: string; en: string }
export interface Trait { id: string; zh: string; en: string; descZh: string; descEn: string }
export interface ConfusablePair { id: string; a: string; b: string; titleZh: string; titleEn: string; keyDiffZh: string; keyDiffEn: string }
export interface StudyRule { id: string; titleZh: string; ruleZh: string; refs: string[] }

export type AnyEntry = Specimen | StudyEntry;
export const isSpecimen = (e: AnyEntry): e is Specimen => e.volume === 'world';
