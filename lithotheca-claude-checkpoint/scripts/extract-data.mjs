// Extracts geology metadata from the legacy data modules (read-only) into typed JSON.
// Runs the three window.GEO_* IIFEs inside a Node vm sandbox — no UI code is touched.
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const out = path.resolve(here, '..', 'src', 'data', 'generated');
fs.mkdirSync(out, { recursive: true });

const ctx = { window: {}, console };
vm.createContext(ctx);
for (const f of ['specimens.js', 'provinces.js', 'optics.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
}
const { GEO_SPECIMENS: S, GEO_PROVINCES: P, GEO_OPTICS: O } = ctx.window;

const exists = (p) => fs.existsSync(path.join(root, 'assets', p));
const problems = [];

const specimens = S.SPECIMENS.map((s, i) => {
  const optics = O.getSpecimenOptics(s);
  const hand = `cards/hand/${s.id}.webp`;
  const thumb = `cards/thumb/${s.id}.webp`;
  const micro = `cards/micro/${s.id}.webp`;
  if (!exists(hand)) problems.push('missing hand ' + s.id);
  if (!exists(thumb)) problems.push('missing thumb ' + s.id);
  if (!P.BY_ID[s.prov]) problems.push('bad province ' + s.id + ' ' + s.prov);
  return {
    id: s.id,
    no: i + 1,
    volume: 'world',
    kind: s.cat,
    rarity: s.minRarity,
    province: s.prov,
    biome: s.biome,
    palette: s.palette,
    microColors: s.microColors,
    microTexture: s.micro,
    nameZh: s.nameZh,
    nameEn: s.nameEn,
    modelZh: s.modelZh,
    modelEn: s.modelEn,
    formula: s.formula,
    ageMa: s.ageMa,
    stats: s.base,
    traits: s.traits,
    microNoteZh: s.microNoteZh,
    microNoteEn: s.microNoteEn,
    quoteZh: s.quoteZh,
    quoteEn: s.quoteEn,
    clueZh: O.getBlindClue(s, 'zh'),
    clueEn: O.getBlindClue(s, 'en'),
    images: { hand, thumb, micro: exists(micro) ? micro : null },
    optics: JSON.parse(JSON.stringify(optics)),
    curatedOptics: !!O.OPTICS_OVERRIDES[s.id],
  };
});

const provinces = P.LIST.map((p) => ({ ...p }));
const regimes = Object.values(P.REGIMES).map((r) => ({ id: r.id, zh: r.zh, en: r.en }));
const traits = Object.entries(S.TALENTS).map(([id, t]) => ({ id, ...t }));
const pairs = O.CONFUSABLE_PAIRS.map((p) => ({ ...p }));

// ---------- Undergraduate study volumes parsed from the identification checklist ----------
const md = fs.readFileSync(path.join(root, 'docs', 'petrology-identification-checklist.md'), 'utf8');
const clean = (s) => s.replace(/\*\*/g, '').replace(/`/g, '').trim();
const study = [];
const studyPairs = [];
let tableKind = null;
let rockClass = null;
for (const line of md.split(/\r?\n/)) {
  if (/^## 1\. 岩浆岩/.test(line)) rockClass = 'igneous';
  if (/^## 2\. 沉积岩/.test(line)) rockClass = 'sedimentary';
  if (/^## 3\. 变质岩/.test(line)) rockClass = 'metamorphic';
  if (!line.startsWith('|')) continue;
  const cols = line.split('|').slice(1, -1).map((c) => c.trim());
  if (cols[0] === '批次') {
    tableKind = line.includes('RL-PPL') ? 'opaque' : line.includes('PPL 突起') ? 'transmitted' : 'rock';
    continue;
  }
  if (cols[0] === '组号') { tableKind = 'pairs'; continue; }
  if (tableKind === 'pairs' && /^P\d+/.test(cols[0])) {
    studyPairs.push({ id: cols[0], titleZh: clean(cols[1]), ruleZh: clean(cols[2]), refs: [...cols[1].matchAll(/\(([MR]\d+)\)/g)].map((m) => m[1]) });
    continue;
  }
  if (!/^[MR]\d+/.test(cols[1] || '')) continue;
  const batch = clean(cols[0]);
  const code = cols[1];
  const nm = cols[2];
  const bold = (nm.match(/\*\*(.+?)\*\*/) || [, nm])[1];
  const rest = nm.replace(/\*\*.+?\*\*/, '').replace(/^\s*\/\s*/, '').trim();
  const base = { id: 'ug_' + code.toLowerCase().replace(/[^a-z0-9]+/g, '_'), code, batch, nameZh: clean(bold), nameEn: clean(rest) };
  if (tableKind === 'transmitted') {
    const [formula, h] = clean(cols[3]).split(/\s·\s(?=H)/);
    const dm = cols[5].match(/\((\d?\.\d+)(?:\s*[–-]\s*(\d?\.\d+))?\)/);
    const delta = dm ? (dm[2] ? (parseFloat(dm[1]) + parseFloat(dm[2])) / 2 : parseFloat(dm[1])) : null;
    study.push({ ...base, volume: 'ug-minerals', kind: 'mineral', mode: 'transmitted', formula: formula || '', hardness: (h || '').replace('H=', ''), relief: clean(cols[4]), interference: clean(cols[5]), delta, extinction: clean(cols[6]), sign: clean(cols[7]), key: clean(cols[8]) });
  } else if (tableKind === 'opaque') {
    const [formula, h] = clean(cols[3]).split(/\s·\s(?=H)/);
    study.push({ ...base, volume: 'ug-minerals', kind: 'ore', mode: 'reflected', formula: formula || '', hardness: (h || '').replace('H=', ''), reflectance: clean(cols[4]), bireflectance: clean(cols[5]), anisotropism: clean(cols[6]), key: clean(cols[7]) });
  } else if (tableKind === 'rock') {
    study.push({ ...base, volume: 'ug-rocks', kind: 'rock', rockClass, mode: 'transmitted', subclass: clean(cols[3]), assemblage: clean(cols[4]), key: clean(cols[5]) });
  }
}
write('study.json', study);
write('study-pairs.json', studyPairs);
console.log(`[data] ${study.length} undergraduate study entries · ${studyPairs.length} diagnostic rules`);

function write(name, data) { fs.writeFileSync(path.join(out, name), JSON.stringify(data, null, 1)); }
write('specimens.json', specimens);
write('provinces.json', provinces);
write('regimes.json', regimes);
write('traits.json', traits);
write('pairs.json', pairs);

if (problems.length) {
  console.error('[data] integrity problems:\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log(`[data] ${specimens.length} specimens · ${provinces.length} provinces · ${pairs.length} pairs → src/data/generated`);
