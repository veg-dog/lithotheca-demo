/* ==========================================================================
   1 in 4.6 Billion v2.0 — Automated Unit, Economy & Security Test Suite
   Run with: node geo-cards/test.js
   ========================================================================== */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const http = require('http');
const { createGeoServer } = require('./server');

const ROOT = __dirname;

// 1. Syntax check all JS files
const jsFiles = ['provinces.js', 'i18n.js', 'specimens.js', 'economy.js', 'gacha.js', 'data.js', 'art.js', 'optics.js', 'pack3d.js', 'app.js', 'server.js'];
for (const f of jsFiles) {
  const code = fs.readFileSync(path.join(ROOT, f), 'utf8');
  new vm.Script(code, { filename: f });
}
console.log(`[PASS] Syntax verified across ${jsFiles.length} JS modules.`);

// 2. Boot data & engine in a lightweight mock DOM sandbox
function makeMockEl() {
  return {
    textContent: '',
    innerHTML: '',
    value: '',
    disabled: false,
    style: { setProperty() {} },
    isConnected: true,
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute() {},
    getAttribute() { return ''; },
    addEventListener() {},
    querySelector() { return makeMockEl(); },
    querySelectorAll() { return []; },
    focus() {}
  };
}

const elCache = new Map();
const mockDoc = {
  documentElement: { lang: 'zh-CN' },
  body: makeMockEl(),
  activeElement: null,
  getElementById(id) {
    if (!elCache.has(id)) elCache.set(id, makeMockEl());
    return elCache.get(id);
  },
  querySelector() { return null; },
  querySelectorAll() { return []; },
  createElement() {
    const el = makeMockEl();
    el.getContext = () => ({
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData() {}
    });
    el.toDataURL = () => 'data:image/png;base64,AA==';
    return el;
  },
  addEventListener() {}
};

const storageMap = new Map();
const sandbox = {
  window: null,
  document: mockDoc,
  localStorage: {
    getItem: k => storageMap.get(k) || null,
    setItem: (k, v) => storageMap.set(k, String(v))
  },
  navigator: { clipboard: { writeText: () => Promise.resolve() } },
  matchMedia: () => ({ matches: false }),
  requestAnimationFrame: fn => setTimeout(fn, 0),
  setTimeout,
  clearTimeout,
  setInterval: () => 0,
  clearInterval,
  btoa: s => Buffer.from(s, 'binary').toString('base64'),
  atob: s => Buffer.from(s, 'base64').toString('binary'),
  encodeURIComponent,
  decodeURIComponent,
  escape,
  unescape,
  Math,
  Date,
  Set,
  Map,
  Uint32Array,
  Uint8ClampedArray,
  Object,
  Array,
  Number,
  String,
  Boolean,
  RegExp,
  JSON,
  console
};
sandbox.window = sandbox;
sandbox.window.addEventListener = () => {};

vm.createContext(sandbox);
for (const f of ['provinces.js', 'i18n.js', 'specimens.js', 'economy.js', 'gacha.js', 'data.js', 'art.js', 'optics.js', 'app.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
}

const DATA = sandbox.window.GEO_DATA;
const PROVS = sandbox.window.GEO_PROVINCES;
const ART = sandbox.window.GEO_ART;
const OPTICS = sandbox.window.GEO_OPTICS;
const { normalizeState } = sandbox.window.GEO_ENGINE_HOOKS;

// 3. Specimens, Provinces & I18N Parity
assert.strictEqual(PROVS.LIST.length, 40, 'Expected 40 geological provinces');
assert.strictEqual(DATA.SPECIMENS.length, 79, 'Expected 79 curated specimens');
const zhKeys = Object.keys(DATA.I18N.zh).sort();
const enKeys = Object.keys(DATA.I18N.en).sort();
assert.deepStrictEqual(zhKeys, enKeys, 'I18N zh and en dictionaries must have identical keys');
console.log(`[PASS] ${DATA.SPECIMENS.length} specimens, 40 provinces, and ${zhKeys.length} bilingual I18N keys verified.`);

// 4. Drop-rate sum & floor invariants
for (const lv of [1, 5, 15, 31, 50]) {
  for (const floor of ['N', 'R', 'SR', 'SSR', 'UR']) {
    const r = DATA.getDropRates(lv, floor);
    const sum = r.N + r.R + r.SR + r.SSR + r.UR;
    assert(Math.abs(sum - 1) < 1e-9, `Drop rates at Lv ${lv} floor ${floor} must sum to 1 (got ${sum})`);
    if (floor === 'R') assert.strictEqual(r.N, 0);
    if (floor === 'SR') assert.strictEqual(r.N + r.R, 0);
    if (floor === 'SSR') assert.strictEqual(r.N + r.R + r.SR, 0);
    if (floor === 'UR') assert.strictEqual(r.UR, 1);
  }
}
console.log('[PASS] Drop-rate probability normalization & floor guarantees verified.');

// 5. Signed Share-Code Anti-Forgery (P0 #1)
const realCard = DATA.generateCard('basic', 5, null);
const validCode = DATA.encodeCardCode(realCard);
const decodedReplica = DATA.decodeCardCode(validCode);
assert(decodedReplica && decodedReplica.isGiftCode === true, 'Valid signed share code must decode as replica');
assert(decodedReplica.codeSig && decodedReplica.codeSig.length === 12, 'Decoded replica must carry signature');

// Tamper payload (change rarity to UR) while keeping signature
const dotPos = validCode.lastIndexOf('.');
const sigPart = validCode.slice(dotPos + 1);
const forgedPayload = ['mogok_painite', 'UR', 1, 25, 160, 160, 160, 160, 160, 160, 0].join('|');
const forgedB64 = Buffer.from(forgedPayload, 'utf8').toString('base64');
assert.strictEqual(DATA.decodeCardCode(`GEO2-${forgedB64}.${sigPart}`), null, 'Tampered share code must be rejected');
assert.strictEqual(DATA.decodeCardCode(`GEO2-${forgedB64}`), null, 'Unsigned Base64 share code must be rejected');
console.log('[PASS] Share-code cryptographic/salted signature anti-forgery verified.');

// 6. Replica Isolation & Safe Duplicate Keeper Protection (P0 #1 & #2)
const authN = DATA.generateCard('basic', 1, null);
authN.specId = 'mogok_painite';
authN.rarity = 'N';
authN.price = DATA.computeCardPrice(authN);

const fakeURCard = Object.assign({}, authN, { uid: 'urtemp1', rarity: 'UR', pts: 290 });
const urShareCode = DATA.encodeCardCode(fakeURCard);
const importedURReplica = DATA.decodeCardCode(urShareCode);
assert.strictEqual(importedURReplica.rarity, 'UR');

const mixedMetrics = DATA.computeCollectionMetrics([importedURReplica, authN]);
assert.strictEqual(mixedMetrics.uniqueCount, 1, 'Only authentic card counts in uniqueCount');
assert.strictEqual(mixedMetrics.rarities.UR, 0, 'Replica UR must NOT count toward UR trophy metrics');
assert.strictEqual(mixedMetrics.rarities.N, 1, 'Authentic N card counts');
assert.strictEqual(mixedMetrics.replicaCount, 1, 'Replica tracked separately');
assert.strictEqual(mixedMetrics.bestBySpec['mogok_painite'].uid, authN.uid, 'Keeper must be authentic card, never replica!');
assert.strictEqual(mixedMetrics.duplicateCount, 0, 'Sole authentic card must NEVER be recycled as duplicate!');
console.log('[PASS] Replica metrics isolation & authentic keeper protection verified.');

// 7. XSS & Corrupt Save Normalization (P0 #4)
const maliciousSave = {
  lang: '<script>',
  theme: 'invalid-theme',
  milestoneClaimed: null,
  packs: null,
  coins: -500,
  cards: [
    {
      uid: '"><img src=x onerror=alert(1)>',
      specId: 'bayan_obo_ree',
      rarity: 'UR onclick=evil()',
      price: 999999999,
      stats: { hardness: 99999, depth: -50 }
    }
  ]
};
const cleanState = normalizeState(maliciousSave);
assert.strictEqual(cleanState.lang, 'zh');
assert.strictEqual(cleanState.theme, 'dark');
assert.strictEqual(normalizeState({ theme: 'light' }).theme, 'light');
assert.strictEqual(JSON.stringify(cleanState.milestoneClaimed), '{}');
assert.strictEqual(cleanState.coins, 0);
assert.strictEqual(cleanState.cards.length, 1);
assert(/^[a-z0-9_-]+$/i.test(cleanState.cards[0].uid), 'Sanitized UID must match strict alphanumeric regex');
assert.strictEqual(cleanState.cards[0].rarity, 'N', 'Invalid rarity must fall back to whitelist N');
assert.strictEqual(cleanState.cards[0].stats.hardness, 160);
assert.strictEqual(cleanState.cards[0].stats.depth, 10);
assert(cleanState.cards[0].price < 200, 'Injected save price must be recomputed from stats');
console.log('[PASS] Save normalization & XSS sanitization verified.');

// 8. Deterministic Soul Species (P1 #2) & Core Shard Crafting (P2 #1)
const soulSet = new Set();
for (let i = 0; i < 25; i++) {
  soulSet.add(DATA.generateCard('soul', 5, '李四光').specId);
}
assert.strictEqual(soulSet.size, 1, 'Soul Pack must deterministically lock onto 1 species per name');

const craftedUR = DATA.craftSpecimenCard('jack_hills_zircon', 1);
assert.strictEqual(craftedUR.specId, 'jack_hills_zircon');
assert.strictEqual(craftedUR.rarity, 'UR');
assert(!craftedUR.isGiftCode);
console.log('[PASS] Deterministic Soul species & Core Shard UR synthesis verified.');

// 9. Monte Carlo Pack RTP Sanity Check (5,000 pulls)
let sumBasicLv1 = 0, sumBasicLv31 = 0;
const TRIALS = 5000;
for (let i = 0; i < TRIALS; i++) {
  sumBasicLv1 += DATA.generateCard('basic', 1, null).price;
  sumBasicLv31 += DATA.generateCard('basic', 31, null).price;
}
const rtpLv1 = (sumBasicLv1 / TRIALS) / DATA.PACK_PRICES.basic;
const rtpLv31 = (sumBasicLv31 / TRIALS) / DATA.PACK_PRICES.basic;
assert(rtpLv1 > 0.30 && rtpLv1 < 0.55, `Lv 1 basic RTP out of range: ${rtpLv1}`);
assert(rtpLv31 > 0.55 && rtpLv31 < 0.88, `Lv 31 basic RTP out of range: ${rtpLv31}`);
console.log(`[PASS] Economy RTP verified (Lv1=${(rtpLv1 * 100).toFixed(1)}%, Lv31=${(rtpLv31 * 100).toFixed(1)}%).`);

// 10. HTTP Server Security & Directory/Encoding Hardening (P3 #1)
function httpGetStatus(port, reqPath) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: reqPath }, res => {
      res.resume();
      res.on('end', () => resolve(res.statusCode));
    }).on('error', reject);
  });
}

function httpGetMeta(port, reqPath) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: reqPath }, res => {
      res.resume();
      res.on('end', () => resolve({
        status: res.statusCode,
        contentType: res.headers['content-type'] || '',
        cacheControl: res.headers['cache-control'] || ''
      }));
    }).on('error', reject);
  });
}

(async () => {
  const srv = createGeoServer();
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  try {
    assert.strictEqual(await httpGetStatus(port, '/'), 200, 'Root index.html should return 200');
    assert.strictEqual(await httpGetStatus(port, '/%E0%A4%A'), 400, 'Malformed URI encoding should return 400');
    const travStatus = await httpGetStatus(port, '/../README.md');
    assert(travStatus === 403 || travStatus === 404, `Path traversal must be blocked (got ${travStatus})`);
    // Create a temporary sub-directory check or request non-file
    const subDir = path.join(ROOT, '__tmp_dir_test__');
    fs.mkdirSync(subDir, { recursive: true });
    try {
      assert.strictEqual(await httpGetStatus(port, '/__tmp_dir_test__'), 404, 'Directory request must return 404 without crashing');
    } finally {
      fs.rmdirSync(subDir);
    }
    console.log('[PASS] HTTP server traversal, malformed URI, and directory-read protection verified.');

    // 11. Nano Banana HD WebP Dual-Tier Asset Integrity (80/80 Full Atlas + 10/10 Booster Packs!), Cache Headers & Micro Fallback
    const handEntries = Object.entries(ART.HD_CARD_ART.hand);
    const thumbEntries = Object.entries(ART.HD_CARD_ART.thumb);
    const microEntries = Object.entries(ART.HD_CARD_ART.micro);
    const packEntries = Object.entries(ART.HD_CARD_ART.packs);
    assert.strictEqual(handEntries.length, DATA.SPECIMENS.length, 'Expected full HD hand specimens');
    assert.strictEqual(thumbEntries.length, DATA.SPECIMENS.length, 'Expected full HD thumbnail specimens');
    assert.strictEqual(packEntries.length, 10, 'Expected full 10/10 HD booster pack covers');
    assert.strictEqual(microEntries.length, DATA.SPECIMENS.length, 'Expected full HD micro specimens');
    for (const [specId, relUrl] of [...handEntries, ...thumbEntries, ...microEntries]) {
      assert(DATA.SPECIMEN_BY_ID[specId], `HD asset specId must exist: ${specId}`);
      const diskPath = path.join(ROOT, relUrl);
      assert(fs.existsSync(diskPath) && fs.statSync(diskPath).size > 2048, `HD asset missing or empty: ${relUrl}`);
    }
    for (const [pid, relUrl] of packEntries) {
      assert(DATA.PACKS[pid], `Pack cover id must exist in PACKS: ${pid}`);
      const diskPath = path.join(ROOT, relUrl);
      assert(fs.existsSync(diskPath) && fs.statSync(diskPath).size > 2048, `Pack cover missing or empty: ${relUrl}`);
    }
    for (const sampleUrl of [handEntries[0][1], thumbEntries[0][1], microEntries[0][1], packEntries[0][1]]) {
      const meta = await httpGetMeta(port, '/' + sampleUrl);
      assert.strictEqual(meta.status, 200, `Expected 200 for /${sampleUrl}`);
      assert(meta.contentType.includes('image/webp'), `Expected image/webp for /${sampleUrl} (got ${meta.contentType})`);
      assert(meta.cacheControl.includes('max-age=86400'), `Expected Cache-Control header for /${sampleUrl}`);
    }
    const threeMeta = await httpGetMeta(port, '/vendor/three.min.js');
    assert.strictEqual(threeMeta.status, 200, 'Expected 200 for /vendor/three.min.js');
    assert(threeMeta.contentType.includes('application/javascript'), 'Expected JS MIME for three.min.js');
    assert(threeMeta.cacheControl.includes('max-age=86400'), 'Expected Cache-Control header for vendored three.min.js');
    const pack3dMeta = await httpGetMeta(port, '/pack3d.js');
    assert.strictEqual(pack3dMeta.status, 200, 'Expected 200 for /pack3d.js');
    const hdSpec = DATA.SPECIMEN_BY_ID['jack_hills_zircon'];
    assert.strictEqual(ART.hasHdArt(hdSpec, false), true);
    assert.strictEqual(ART.renderCardArt(hdSpec, 'UR', 0, false, 'full'), 'assets/cards/hand/jack_hills_zircon.webp');
    assert.strictEqual(ART.renderCardArt(hdSpec, 'UR', 0, false, 'thumb'), 'assets/cards/thumb/jack_hills_zircon.webp');
    assert.strictEqual(ART.renderCardArt(hdSpec, 'UR', 0, true, 'full'), 'assets/cards/micro/jack_hills_zircon.webp');
    assert.strictEqual(ART.getPackArtUrl('china'), 'assets/packs/china.webp');
    const fallbackMicroSpec = Object.assign({}, DATA.SPECIMEN_BY_ID['epr_pillow_vent'], { id: 'synthetic_non_hd_test' });
    assert.strictEqual(ART.hasHdArt(DATA.SPECIMEN_BY_ID['epr_pillow_vent'], true), true, 'All micro specimens should now be HD WebP');
    assert.strictEqual(ART.hasHdArt(fallbackMicroSpec, true), false);
    assert(ART.renderCardArt(fallbackMicroSpec, 'N', 0, true).startsWith('data:image/png;base64,'), 'Non-HD micro views must fall back cleanly to procedural pixel microscopy');
    console.log(`[PASS] ${handEntries.length}/${DATA.SPECIMENS.length} HD hand WebPs + ${thumbEntries.length}/${DATA.SPECIMENS.length} thumb WebPs + ${packEntries.length}/10 pack WebPs + ${microEntries.length}/${DATA.SPECIMENS.length} micro WebPs verified with Cache-Control.`);

    // 12. Optical Engine, Zero-Spoiler Blind Clues, Stage Rotation & Confusable Pairs
    for (const sp of DATA.SPECIMENS) {
      const opt = OPTICS.getSpecimenOptics(sp);
      assert(opt && (opt.mode === 'transmitted' || opt.mode === 'reflected'), `Valid optical mode required for ${sp.id}`);
      assert(typeof opt.mohs === 'string' && opt.mohs.length > 0, `Real Mohs hardness required for ${sp.id}`);
      const fx45 = OPTICS.computeStageOpticalFilter(sp, 45);
      assert(typeof fx45.filter === 'string' && fx45.filter.includes('brightness'), `Stage filter math failed for ${sp.id}`);
    }
    const covClueZh = OPTICS.getBlindClue(DATA.SPECIMEN_BY_ID['escondida_covellite'], 'zh');
    const covClueEn = OPTICS.getBlindClue(DATA.SPECIMEN_BY_ID['escondida_covellite'], 'en');
    assert(!covClueZh.includes('铜蓝'), 'Chinese blind clue must scrub mineral name');
    assert(!/covellite/i.test(covClueEn), 'English blind clue must scrub mineral name');
    for (const p of OPTICS.CONFUSABLE_PAIRS) {
      assert(DATA.SPECIMEN_BY_ID[p.a] && DATA.SPECIMEN_BY_ID[p.b], `Confusable pair ${p.id} must reference valid specimens`);
    }
    const qClean = normalizeState({ quizMistakes: ['dabie_eclogite', 'fake_id', 'dabie_eclogite'], quizMastered: ['jinchuan_ni', 123] });
    assert.deepStrictEqual(Array.from(qClean.quizMistakes), ['dabie_eclogite']);
    assert.deepStrictEqual(Array.from(qClean.quizMastered), ['jinchuan_ni']);
    console.log(`[PASS] Optical constants (${DATA.SPECIMENS.length}/${DATA.SPECIMENS.length}), zero-spoiler bilingual clues, ${OPTICS.CONFUSABLE_PAIRS.length} Confusable Pairs, and mistake-book sanitization verified.`);
    console.log('\n=== ALL 12 TEST SUITES PASSED! ===');
  } finally {
    srv.close();
  }
})().catch(err => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
