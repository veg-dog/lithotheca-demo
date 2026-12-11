import type { AnyEntry, Specimen } from '@/data/types';
import { isSpecimen } from '@/data/types';

export const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`;

/** 4404 Ma → “4.404 Ga”; 66 → “66 Ma”; 0.01 → “10 ka”. */
export function formatAge(ma: number): string {
  if (ma >= 1000) return `${(ma / 1000).toFixed(ma % 100 === 0 ? 1 : 3).replace(/0+$/, '').replace(/\.$/, '')} Ga`;
  if (ma >= 1) return `${+ma.toFixed(1)} Ma`;
  if (ma > 0) return `${Math.round(ma * 1000)} ka`;
  return 'Recent';
}
export function formatAgeRange([a, b]: [number, number]): string {
  if (a === b) return formatAge(a);
  const lo = Math.min(a, b), hi = Math.max(a, b);
  if (hi >= 1000 && lo >= 1000) return `${formatAge(lo).replace(' Ga', '')}–${formatAge(hi)}`;
  if (hi < 1000 && lo >= 1) return `${+lo.toFixed(1)}–${+hi.toFixed(1)} Ma`;
  return `${formatAge(lo)} – ${formatAge(hi)}`;
}
export const midAge = (s: Specimen) => (s.ageMa[0] + s.ageMa[1]) / 2;

export function eonOf(ma: number): { zh: string; en: string } {
  if (ma >= 4000) return { zh: '冥古宙', en: 'Hadean' };
  if (ma >= 2500) return { zh: '太古宙', en: 'Archean' };
  if (ma >= 538.8) return { zh: '元古宙', en: 'Proterozoic' };
  if (ma >= 251.9) return { zh: '古生代', en: 'Paleozoic' };
  if (ma >= 66) return { zh: '中生代', en: 'Mesozoic' };
  return { zh: '新生代', en: 'Cenozoic' };
}

const SUB: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', 'ₓ': 'x', '⁺': '+', '⁻': '-', '²': '2', '³': '3', '¹': '1' };
/** Normalise for search: lower-case, unicode sub/superscripts → ascii, strip diacritics. */
export function norm(s: string): string {
  return s
    .replace(/[₀-₉ₓ⁺⁻²³¹]/g, (c) => SUB[c] ?? c)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export const pick = (lang: 'zh' | 'en', zh?: string, en?: string) => (lang === 'zh' ? zh || en || '' : en || zh || '');

export const entryName = (e: AnyEntry, lang: 'zh' | 'en') => pick(lang, e.nameZh, e.nameEn);
export const entrySub = (e: AnyEntry, lang: 'zh' | 'en') => (lang === 'zh' ? e.nameEn : e.nameZh);
export const entryHardness = (e: AnyEntry) => (isSpecimen(e) ? e.optics.mohs : e.hardness || '');

/** Parse a Mohs string like “5.5–7.0” into [lo, hi]. */
export function parseMohs(s: string): [number, number] | null {
  const nums = (s.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter((n) => n <= 10);
  if (!nums.length) return null;
  return [Math.min(...nums), Math.max(...nums)];
}

export const pad3 = (n: number) => String(n).padStart(3, '0');

/** FNV-1a hex digest — used for anti-counterfeit serials on share cards. */
export function fnv(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0').toUpperCase();
}
