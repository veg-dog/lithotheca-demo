/* Optical mineralogy maths — physically based Michel-Lévy interference colours.
   Transmission between crossed polars: I(λ) = sin²(2(θ−φ)) · sin²(πΓ/λ),
   integrated against CIE 1931 colour-matching functions (Wyman–Sloan–Shirley fit). */
import type { AnyEntry } from '@/data/types';
import { isSpecimen } from '@/data/types';

const g = (x: number, mu: number, s1: number, s2: number) => {
  const t = (x - mu) / (x < mu ? s1 : s2);
  return Math.exp(-0.5 * t * t);
};
export const cmfX = (l: number) => 1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2);
export const cmfY = (l: number) => 0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1);
export const cmfZ = (l: number) => 1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8);

const LAMBDAS: number[] = [];
for (let l = 380; l <= 750; l += 5) LAMBDAS.push(l);

function xyzToLinear(X: number, Y: number, Z: number): [number, number, number] {
  return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
}
const encode = (c: number) => {
  const v = Math.min(1, Math.max(0, c));
  return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
};

function integrate(T: (l: number) => number): [number, number, number] {
  let X = 0, Y = 0, Z = 0;
  for (const l of LAMBDAS) {
    const t = T(l);
    X += t * cmfX(l); Y += t * cmfY(l); Z += t * cmfZ(l);
  }
  return xyzToLinear(X, Y, Z);
}
const WHITE = integrate(() => 1);

/** Linear-light RGB (white-balanced so a full-pass filter is 1,1,1). */
export function interferenceLinear(gammaNm: number): [number, number, number] {
  const c = integrate((l) => Math.sin((Math.PI * gammaNm) / l) ** 2);
  return [c[0] / WHITE[0], c[1] / WHITE[1], c[2] / WHITE[2]];
}
/** sRGB 0–1 colour seen at 45° from extinction for retardation Γ (nm). */
export function interferenceColor(gammaNm: number): [number, number, number] {
  const c = interferenceLinear(gammaNm);
  return [encode(c[0]), encode(c[1]), encode(c[2])];
}
export const toCss = ([r, g, b]: [number, number, number], a = 1) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;

/** RGBA LUT from 0..maxNm used by the microscope shader. */
export function buildInterferenceLUT(maxNm = 6000, size = 1024): Uint8Array {
  const data = new Uint8Array(size * 4);
  for (let i = 0; i < size; i++) {
    const c = interferenceColor((i / (size - 1)) * maxNm);
    data[i * 4] = Math.round(c[0] * 255);
    data[i * 4 + 1] = Math.round(c[1] * 255);
    data[i * 4 + 2] = Math.round(c[2] * 255);
    data[i * 4 + 3] = 255;
  }
  return data;
}

/** Extinction factor between crossed polars for stage angle θ and grain vibration azimuth φ (degrees). */
export const extinction = (thetaDeg: number, phiDeg = 0) => Math.sin((2 * (thetaDeg - phiDeg) * Math.PI) / 180) ** 2;

export const THIN_SECTION_NM = 30000; // 30 µm standard thin section

/** Maximum retardation Γ (nm) for an entry, or null for opaque / unknown. */
export function retardationOf(e: AnyEntry): number | null {
  if (isSpecimen(e)) {
    if (e.optics.mode !== 'transmitted') return null;
    const pos = e.optics.interferencePos;
    return pos < 90 ? pos * 20 : 1800 + (pos - 90) * 400;
  }
  if (e.mode === 'transmitted' && e.delta != null) return e.delta * THIN_SECTION_NM;
  if (e.mode === 'transmitted' && e.kind === 'rock') return 900; // polymineralic default
  return null;
}

export function interferenceOrder(gammaNm: number): { zh: string; en: string } {
  if (gammaNm < 1) return { zh: '全消光', en: 'Isotropic' };
  if (gammaNm < 550) return { zh: 'I 级', en: '1st order' };
  if (gammaNm < 1100) return { zh: 'II 级', en: '2nd order' };
  if (gammaNm < 1650) return { zh: 'III 级', en: '3rd order' };
  if (gammaNm < 2300) return { zh: 'IV 级', en: '4th order' };
  return { zh: '高级白', en: 'High-order white' };
}

/** Anisotropy level 0–3 for any entry (drives RL-XPL colour shift). */
export function anisoLevelOf(e: AnyEntry): number {
  if (isSpecimen(e)) return e.optics.anisoLevel ?? 1;
  const a = e.anisotropism || '';
  if (/极强|极端/.test(a)) return 3;
  if (/强/.test(a)) return 2;
  if (/弱|明显/.test(a)) return 1;
  return 0;
}
export function hasInternalReflection(e: AnyEntry): boolean {
  if (isSpecimen(e)) return e.traits.includes('internalGlow') || (e.optics.mode === 'reflected' && /红|琥珀|黄/.test(e.optics.internalRefZh) && !/无/.test(e.optics.internalRefZh.slice(0, 2)));
  return /内反射/.test(e.key) && !/^无/.test(e.key);
}
