import { PROVINCES, PROVINCE_BY_ID, SPECIMENS, STUDY, TRAIT_BY_ID } from '@/data';
import { norm } from './format';

export type HitType = 'specimen' | 'study' | 'province';
export interface Hit { id: string; type: HitType; score: number; field: string; snippet: string }

interface Doc { id: string; type: HitType; fields: { key: string; zh: string; en: string; w: number; raw: string }[] }

const F = (key: string, zh: string, en: string, w: number, raw: string) => ({ key, zh, en, w, raw: raw || '', n: '' });

const DOCS: (Doc & { fields: (ReturnType<typeof F> & { n: string })[] })[] = [
  ...SPECIMENS.map((s) => {
    const o = s.optics as unknown as Record<string, string>;
    const p = PROVINCE_BY_ID.get(s.province);
    return {
      id: s.id,
      type: 'specimen' as const,
      fields: [
        F('name', '名称', 'Name', 10, `${s.nameZh} ${s.nameEn}`),
        F('formula', '化学式', 'Formula', 8, s.formula),
        F('locality', '产地', 'Locality', 6, p ? `${p.nameZh} ${p.nameEn}` : ''),
        F('model', '成因', 'Genesis', 5, `${s.modelZh} ${s.modelEn}`),
        F('optics', '光学', 'Optics', 4, Object.values(o).filter((v) => typeof v === 'string').join(' ')),
        F('micro', '镜下', 'Microscopy', 4, `${s.microNoteZh} ${s.microNoteEn}`),
        F('traits', '特征', 'Traits', 3, s.traits.map((t) => { const x = TRAIT_BY_ID.get(t); return x ? `${x.zh} ${x.en} ${x.descZh}` : t; }).join(' ')),
        F('setting', '构造', 'Setting', 2, p ? `${p.tectZh} ${p.petroZh} ${p.minerZh}` : ''),
      ],
    };
  }),
  ...STUDY.map((s) => ({
    id: s.id,
    type: 'study' as const,
    fields: [
      F('name', '名称', 'Name', 10, `${s.nameZh} ${s.nameEn} ${s.code}`),
      F('formula', '化学式', 'Formula', 8, s.formula || ''),
      F('optics', '光学', 'Optics', 4, [s.relief, s.interference, s.extinction, s.sign, s.reflectance, s.anisotropism, s.bireflectance].filter(Boolean).join(' ')),
      F('key', '鉴定', 'Diagnostics', 4, `${s.key} ${s.assemblage || ''} ${s.subclass || ''}`),
    ],
  })),
  ...PROVINCES.map((p) => ({
    id: p.id,
    type: 'province' as const,
    fields: [
      F('name', '成矿带', 'Province', 9, `${p.nameZh} ${p.nameEn}`),
      F('deposits', '矿床', 'Deposits', 5, `${p.depZh} ${p.depEn}`),
      F('setting', '构造', 'Setting', 3, `${p.tectZh} ${p.tectEn} ${p.petroZh}`),
    ],
  })),
].map((d) => ({ ...d, fields: d.fields.map((f) => ({ ...f, n: norm(f.raw) })) }));

function snippet(raw: string, q: string): string {
  const i = norm(raw).indexOf(q);
  if (i < 0) return raw.slice(0, 60);
  const a = Math.max(0, i - 16);
  return (a > 0 ? '…' : '') + raw.slice(a, i + q.length + 30) + (i + q.length + 30 < raw.length ? '…' : '');
}

/** Multi-token search across names, formulae, localities and optical vocabulary. */
export function search(query: string, opts: { types?: HitType[]; limit?: number } = {}): Hit[] {
  const tokens = norm(query).trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const hits: Hit[] = [];
  for (const d of DOCS) {
    if (opts.types && !opts.types.includes(d.type)) continue;
    let score = 0;
    let best: { f: (typeof d.fields)[number]; t: string } | null = null;
    let all = true;
    for (const t of tokens) {
      let tokScore = 0;
      for (const f of d.fields) {
        const idx = f.n.indexOf(t);
        if (idx >= 0) {
          const s = f.w * (idx === 0 ? 1.5 : 1);
          if (s > tokScore) tokScore = s;
          if (!best || f.w > best.f.w) best = { f, t };
        }
      }
      if (!tokScore) { all = false; break; }
      score += tokScore;
    }
    if (all && best) hits.push({ id: d.id, type: d.type, score, field: best.f.key, snippet: snippet(best.f.raw, best.t) });
  }
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, opts.limit ?? 60);
}

export const FIELD_LABEL: Record<string, [string, string]> = {
  name: ['名称', 'Name'], formula: ['化学式', 'Formula'], locality: ['产地', 'Locality'], model: ['成因', 'Genesis'], optics: ['光学', 'Optics'],
  micro: ['镜下', 'Microscopy'], traits: ['特征', 'Traits'], setting: ['构造', 'Setting'], key: ['鉴定', 'Diagnostics'], deposits: ['矿床', 'Deposits'],
};

export const SUGGESTIONS = ['内反射', '铜蓝', '超高压', '出溶', '聚片双晶', 'CuFeS2', '高级白', '斑岩', 'Ga'];
