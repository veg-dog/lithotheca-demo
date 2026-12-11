/* ==========================================================================
   1 in 4.6 Billion v2.0 — Gacha, Pity, Soul Resonance, Synthesis & Signed Codes
   ========================================================================== */

window.GEO_GACHA = (function () {
  const SPECS = window.GEO_SPECIMENS;
  const ECON = window.GEO_ECONOMY;
  const RARITY_ORDER = ECON.RARITY_ORDER;

  const TOTAL_ARCHIVE = 4600000000;
  const PITY_SSR_LIMIT = 60;
  const PITY_UR_LIMIT = 220;

  const PACKS = {
    basic: {
      id: 'basic', count: 1, minFloor: 'N', filter: null,
      nameZh: '全球地壳标准包', nameEn: 'Global Crust Pack',
      descZh: '随机抽取全球成矿区任意 1 份岩石、矿物、矿石或构造标本。',
      descEn: '1 random specimen from across all global geological provinces.',
      color1: '#334155', color2: '#0f172a', accent: '#60a5fa', tagZh: '标准', tagEn: 'GLOBAL', icon: '🪨'
    },
    craton: {
      id: 'craton', count: 3, minFloor: 'N',
      filter: (s, P) => P[s.prov].regime === 'craton',
      nameZh: '古老克拉通与岩浆包', nameEn: 'Craton & Magmatic Pack',
      descZh: '3 张来自布什维尔德、诺里尔斯克、西澳、萨德伯里等克拉通岩浆/BIF标本。',
      descEn: '3 Craton, BIF, Kimberlite & Layered PGE-Ni specimens.',
      color1: '#b45309', color2: '#3b1806', accent: '#fde047', tagZh: '克拉通', tagEn: 'CRATON', icon: '🛡️'
    },
    subduction: {
      id: 'subduction', count: 3, minFloor: 'N',
      filter: (s, P) => P[s.prov].regime === 'subduction',
      nameZh: '环太平洋俯冲斑岩包', nameEn: 'Subduction Porphyry Pack',
      descZh: '3 张来自安第斯、宾汉姆、日本黑矿、格拉斯伯格等俯冲弧斑岩/浅成低温标本。',
      descEn: '3 Subduction Arc Porphyry Cu-Au, Epithermal & Kuroko VMS specimens.',
      color1: '#991b1b', color2: '#2e0b0b', accent: '#fca5a5', tagZh: '俯冲弧', tagEn: 'ARC', icon: '🌋'
    },
    collision: {
      id: 'collision', count: 3, minFloor: 'R',
      filter: (s, P) => P[s.prov].regime === 'collision',
      nameZh: '碰撞造山与超高压包', nameEn: 'Collision & UHP Gem Pack',
      descZh: '3 张来自喜马拉雅、大别山、南岭、抹谷、穆佐等超高压/伟晶岩/宝石标本 · 保底R+！',
      descEn: '3 Collision UHP Eclogite, W-Sn, Pegmatite & Gem specimens · R+!',
      color1: '#581c87', color2: '#1e1b4b', accent: '#d8b4fe', tagZh: '保底R+', tagEn: 'UHP R+', icon: '💎'
    },
    rift: {
      id: 'rift', count: 3, minFloor: 'N',
      filter: (s, P) => P[s.prov].regime === 'rift',
      nameZh: '大陆裂谷与IOCG包', nameEn: 'Rift, LIP & IOCG Pack',
      descZh: '3 张来自峨眉山、金川、东非裂谷、奥林匹克坝、伊比利亚等裂谷/LIP标本。',
      descEn: '3 Continental Rift, Mantle Plume LIP & Olympic Dam IOCG specimens.',
      color1: '#065f46', color2: '#022c22', accent: '#6ee7b7', tagZh: '裂谷LIP', tagEn: 'RIFT', icon: '⚡'
    },
    basin: {
      id: 'basin', count: 3, minFloor: 'N',
      filter: (s, P) => P[s.prov].regime === 'basin',
      nameZh: '沉积盆地与层控矿包', nameEn: 'Sedimentary Basin Pack',
      descZh: '3 张来自加丹加铜钴、波兰铜页岩、Red Dog、密西西比MVT等盆地层控标本。',
      descEn: '3 SEDEX, MVT, Kupferschiefer & Central African Copperbelt specimens.',
      color1: '#0f766e', color2: '#0f172a', accent: '#5eead4', tagZh: '盆地层控', tagEn: 'BASIN', icon: '🌊'
    },
    ocean: {
      id: 'ocean', count: 3, minFloor: 'R',
      filter: (s, P) => P[s.prov].regime === 'ocean',
      nameZh: '深海洋脊黑烟囱包', nameEn: 'Abyssal & Black Smoker Pack',
      descZh: '3 张来自大西洋中脊、马里亚纳海沟、冲绳海槽与CCZ锰结核的深海标本 · R+！',
      descEn: '3 Mid-Ocean Ridge Black Smoker, Trench & CCZ Nodule specimens · R+!',
      color1: '#0369a1', color2: '#082f49', accent: '#7dd3fc', tagZh: '深海R+', tagEn: 'ABYSS R+', icon: '🌊'
    },
    china: {
      id: 'china', count: 3, minFloor: 'R',
      filter: (s) => Number(s.prov) >= 1 && Number(s.prov) <= 8,
      nameZh: '华夏八大成矿带瑰宝包', nameEn: 'China Metallogenic Belt Pack',
      descZh: '3 张来自华北、秦岭大别、长江、南岭、峨眉山、青藏、金川、可可托海标本 · 保底R+！',
      descEn: '3 iconic specimens from China\'s 8 classic metallogenic provinces · R+!',
      color1: '#9f1239', color2: '#3b0724', accent: '#fde047', tagZh: '华夏R+', tagEn: 'CHINA R+', icon: '🏔️'
    },
    soul: {
      id: 'soul', count: 1, minFloor: 'R', filter: null, isSoul: true,
      nameZh: '本命地质标本测定包', nameEn: 'Soul Specimen Pack',
      descZh: '输入名字固定锁定专属本命地质物种 · 保底R+！',
      descEn: 'Enter your name to deterministically match your geological species · R+!',
      color1: '#115e59', color2: '#042f2e', accent: '#99f6e4', tagZh: '专属测定', tagEn: 'SOUL R+', icon: '🧭'
    },
    golden: {
      id: 'golden', count: 3, minFloor: 'SR', filter: null,
      nameZh: '黄金地球传奇矿床包', nameEn: 'Golden Earth Legends Pack',
      descZh: '3 张殿堂级地球标本 · 必出 SR 及以上，提升 SSR/UR 概率！',
      descEn: '3 legendary Earth specimens · Guaranteed SR+ with boosted SSR/UR!',
      color1: '#b45309', color2: '#451a03', accent: '#fef08a', tagZh: '必出SR+', tagEn: 'SR+ BOOST', icon: '👑'
    }
  };

  function getDropRates(level, minFloor) {
    const lv = Math.max(1, level || 1);
    const boost = Math.min(lv - 1, 30);
    let ur = 0.0010 + boost * 0.00010;
    let ssr = 0.0080 + boost * 0.00050;
    let sr = 0.0450 + boost * 0.00160;
    let r = 0.2000 + boost * 0.00300;
    let n = Math.max(0.40, 1 - (ur + ssr + sr + r));

    if (minFloor === 'UR') {
      return { N: 0, R: 0, SR: 0, SSR: 0, UR: 1 };
    }
    if (minFloor === 'SSR') {
      const pool = n + r + sr;
      ssr += pool * 0.92; ur += pool * 0.08;
      n = 0; r = 0; sr = 0;
    } else if (minFloor === 'SR') {
      const pool = n + r;
      sr += pool * 0.900; ssr += pool * 0.088; ur += pool * 0.012;
      n = 0; r = 0;
    } else if (minFloor === 'R') {
      r += n * 0.910; sr += n * 0.075; ssr += n * 0.013; ur += n * 0.002;
      n = 0;
    }

    const sum = n + r + sr + ssr + ur;
    return { N: n / sum, R: r / sum, SR: sr / sum, SSR: ssr / sum, UR: ur / sum };
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function statTier(val) {
    if (val >= 145) return 'UR';
    if (val >= 130) return 'SSR';
    if (val >= 116) return 'SR';
    if (val >= 102) return 'R';
    return null;
  }

  function formatAge(ageMa, lang) {
    if (ageMa >= 1000) return lang === 'zh' ? `${(ageMa / 100).toFixed(2)} 亿年前` : `${(ageMa / 1000).toFixed(2)} Ga`;
    if (ageMa >= 100) return lang === 'zh' ? `${(ageMa / 100).toFixed(2)} 亿年前` : `${Math.round(ageMa)} Ma`;
    if (ageMa >= 1) return lang === 'zh' ? `${ageMa.toFixed(1)} 百万年前` : `${ageMa.toFixed(1)} Ma`;
    const ka = Math.max(0.1, +(ageMa * 1000).toFixed(1));
    return lang === 'zh' ? `${(ka / 10).toFixed(2)} 万年前` : `${ka} ka`;
  }

  function formatSpecimenNo(num) {
    return String(num).padStart(10, '0').replace(/(\d)(?=(\d{3})+$)/g, '$1,');
  }

  function computeGlobalRank(value, maxScale) {
    const norm = Math.max(0.001, Math.min(0.999999, value / maxScale));
    const pct = Math.min(99.9999, Math.pow(norm, 0.55) * 100);
    let topFraction;
    if (value >= 145) topFraction = 0.000018 * Math.max(0.05, (165 - value) / 20);
    else if (value >= 130) topFraction = 0.00038 * Math.max(0.1, (148 - value) / 18);
    else if (value >= 116) topFraction = 0.0075 * Math.max(0.15, (132 - value) / 16);
    else if (value >= 102) topFraction = 0.055 * Math.max(0.15, (118 - value) / 16);
    else topFraction = Math.max(0.055, 1 - pct / 100);
    const rank = Math.max(1, Math.min(TOTAL_ARCHIVE, Math.round(TOTAL_ARCHIVE * topFraction)));
    const above = Math.max(0.01, Math.min(99.999, (1 - rank / TOTAL_ARCHIVE) * 100));
    return { rank, above: above >= 99.9 ? above.toFixed(3) : above.toFixed(2) };
  }

  let uidCounter = 0;
  function makeSafeUid(prefix) {
    return prefix + Date.now().toString(36) + (++uidCounter).toString(36);
  }

  function buildCardFromSpec(spec, rarity, rng, artSeed, soulName) {
    const rarityIdx = Math.max(0, RARITY_ORDER.indexOf(rarity));
    const [minAge, maxAge] = spec.ageMa;
    const ageMa = +(minAge + rng() * (maxAge - minAge)).toFixed(minAge < 1 ? 3 : 1);

    const rarityBonus = [0, 12, 24, 38, 52][rarityIdx];
    const keys = ['hardness', 'depth', 'age', 'luster', 'rarity', 'science'];
    const stats = {};
    let totalStat = 0;
    for (let i = 0; i < 6; i++) {
      const base = spec.base[i];
      const jitter = Math.round((rng() - 0.45) * 32);
      const spike = rng() < (0.03 + rarityIdx * 0.05) ? Math.round(14 + rng() * 22) : 0;
      const val = Math.max(10, Math.min(160, Math.round(base * 0.85 + rarityBonus + jitter + spike)));
      stats[keys[i]] = val;
      totalStat += val;
    }

    const traitIds = spec.traits ? spec.traits.slice() : [];
    const talents = traitIds.map(tid => {
      const tRoll = rng() + rarityIdx * 0.14;
      const tier = tRoll > 1.38 ? 'UR' : tRoll > 1.10 ? 'SSR' : tRoll > 0.82 ? 'SR' : 'R';
      return { id: tid, tier };
    });

    const pts = Math.round(totalStat / 3.7 + rarityIdx * 14 + talents.length * 4);
    const timelineBase = Math.max(0, Math.min(4599999999, Math.round((4600 - ageMa) * 1000000)));
    const specNo = Math.max(1, Math.min(TOTAL_ARCHIVE, timelineBase + Math.floor((rng() - 0.5) * 900000)));

    const cardObj = {
      uid: makeSafeUid('c'),
      specId: spec.id,
      prov: spec.prov,
      cat: spec.cat,
      rarity,
      pts,
      specNo,
      ageMa,
      stats,
      talents,
      seed: artSeed & 3,
      soulName: soulName ? soulName.trim() : null,
      fav: false,
      drawnAt: Date.now()
    };
    cardObj.price = ECON.computeCardPrice(cardObj);
    return cardObj;
  }

  function generateCard(packId, level, soulName, minFloorOverride) {
    const PROVS = window.GEO_PROVINCES ? window.GEO_PROVINCES.BY_ID : {};
    let pack = PACKS[packId];
    let customPool = null;

    if (!pack && packId && packId.startsWith('prov_')) {
      const pid = packId.slice(5);
      customPool = SPECS.SPECIMENS_BY_PROV[pid] || SPECS.SPECIMENS;
      pack = { id: packId, count: 2, minFloor: 'R', filter: null };
    }
    if (!pack) pack = PACKS.basic;

    const rng = Math.random;
    let pool = customPool || (pack.filter ? SPECS.SPECIMENS.filter(s => pack.filter(s, PROVS)) : SPECS.SPECIMENS);
    if (!pool.length) pool = SPECS.SPECIMENS;

    // Soul Specimen Mode: Deterministically lock onto the exact species from a non-UR-exploitable or full resonant pool!
    // Wait: to keep Soul Packs deterministic per name AND economically safe (so no name always prints a ¥5,000 UR!),
    // we pick the resonant species deterministically from the R/SR/SSR/N eligible pool (or if it lands on a high-minRarity species,
    // wait: if someone brute-forces a name that hashes to one of the 5 UR species and we boosted rarity to UR, that would recreate the UR farm!).
    // Solution: Soul resonance deterministically maps any name onto the 75 non-UR-locked iconic specimens (or full 80 only when a natural UR/pity roll occurs, otherwise deterministic among <=SSR species & rolled rarity >= R!).
    // Even cleaner: pick resonant species deterministically from the 75 N/R/SR/SSR species (or if natural roll is UR, allow UR!), AND keep the card's rarity strictly governed by getDropRates(level, effectiveFloor)!
    if (soulName && soulName.trim()) {
      const cleanSoul = soulName.trim().toLowerCase();
      const soulRng = mulberry32(hashString('GEO2_SOUL_SPEC_' + cleanSoul));
      const effectiveFloor = minFloorOverride || 'R';
      const rates = getDropRates(level, effectiveFloor);
      const roll = rng();
      let acc = 0, rarity = 'R';
      for (let i = 0; i < RARITY_ORDER.length; i++) {
        acc += rates[RARITY_ORDER[i]];
        if (roll <= acc) { rarity = RARITY_ORDER[i]; break; }
      }
      // Deterministic species for this name: choose from R/N-compatible signature pool (or all 80, displaying at rolled rarity!)
      // Notice: in GEO_DATA, any specimen CAN be rendered at any rarity (its border/stats scale by card.rarity while specId stays fixed!).
      // Picking directly from ALL 80 specimens deterministically by name while rolling card.rarity via getDropRates means:
      // 1) The same name 100% ALWAYS yields the exact same species!
      // 2) Rarity & resale EV strictly obey getDropRates (zero UR farming exploit)!
      const spec = pool[(soulRng() * pool.length) | 0];
      const artSeed = (soulRng() * 4) | 0;
      return buildCardFromSpec(spec, rarity, rng, artSeed, soulName);
    }

    const effectiveFloor = minFloorOverride || pack.minFloor;
    const rates = getDropRates(level, effectiveFloor);
    const roll = rng();
    let acc = 0, rarity = 'N';
    for (let i = 0; i < RARITY_ORDER.length; i++) {
      acc += rates[RARITY_ORDER[i]];
      if (roll <= acc) { rarity = RARITY_ORDER[i]; break; }
    }
    const rarityIdx = RARITY_ORDER.indexOf(rarity);

    let preferred = pool.filter(s => RARITY_ORDER.indexOf(s.minRarity) <= rarityIdx);
    if (rarityIdx >= 3) {
      const highs = preferred.filter(s => RARITY_ORDER.indexOf(s.minRarity) >= 2);
      if (highs.length && rng() < 0.74) preferred = highs;
    } else if (rarityIdx === 2) {
      const mids = preferred.filter(s => RARITY_ORDER.indexOf(s.minRarity) >= 1);
      if (mids.length && rng() < 0.66) preferred = mids;
    }
    if (!preferred.length) preferred = pool;

    const spec = preferred[(rng() * preferred.length) | 0];
    return buildCardFromSpec(spec, rarity, rng, (rng() * 4) | 0, null);
  }

  function craftSpecimenCard(specId, level) {
    const spec = SPECS.SPECIMEN_BY_ID[specId];
    if (!spec) return null;
    const rates = getDropRates(level, spec.minRarity);
    const roll = Math.random();
    let acc = 0, rarity = spec.minRarity;
    for (let i = 0; i < RARITY_ORDER.length; i++) {
      acc += rates[RARITY_ORDER[i]];
      if (roll <= acc) { rarity = RARITY_ORDER[i]; break; }
    }
    if (RARITY_ORDER.indexOf(rarity) < RARITY_ORDER.indexOf(spec.minRarity)) {
      rarity = spec.minRarity;
    }
    return buildCardFromSpec(spec, rarity, Math.random, (Math.random() * 4) | 0, null);
  }

  // ---------- Anti-Forgery Signed Share Codes ----------
  function computePayloadSignature(payload) {
    const h1 = hashString('GEO2_SIG_A::' + payload + '::4600Ma');
    const h2 = hashString('998244353::' + payload + '::' + h1.toString(16));
    return h1.toString(16).padStart(8, '0') + (h2 & 0xffff).toString(16).padStart(4, '0');
  }

  function encodeCardCode(card) {
    const payload = [
      card.specId, card.rarity, card.specNo, card.ageMa,
      card.stats.hardness, card.stats.depth, card.stats.age,
      card.stats.luster, card.stats.rarity, card.stats.science, card.seed || 0
    ].join('|');
    const sig = computePayloadSignature(payload);
    const b64 = btoa(unescape(encodeURIComponent(payload)));
    return `GEO2-${b64}.${sig}`;
  }

  function clampStat(v) {
    const n = Math.round(Number(v) || 60);
    return Math.max(10, Math.min(160, n));
  }

  function decodeCardCode(code) {
    try {
      if (typeof code !== 'string') return null;
      const trimmed = code.trim();
      if (!trimmed.startsWith('GEO2-')) return null;
      const body = trimmed.slice(5);
      const dotIdx = body.lastIndexOf('.');
      if (dotIdx <= 0) return null; // Reject unsigned legacy/forged codes
      const b64 = body.slice(0, dotIdx);
      const sig = body.slice(dotIdx + 1).toLowerCase();
      const payload = decodeURIComponent(escape(atob(b64)));
      if (computePayloadSignature(payload) !== sig) return null;

      const parts = payload.split('|');
      if (parts.length < 11) return null;
      const spec = SPECS.SPECIMEN_BY_ID[parts[0]];
      if (!spec) return null;
      if (!RARITY_ORDER.includes(parts[1])) return null;
      const rarity = parts[1];
      const rarityIdx = RARITY_ORDER.indexOf(rarity);

      const stats = {
        hardness: clampStat(parts[4]),
        depth: clampStat(parts[5]),
        age: clampStat(parts[6]),
        luster: clampStat(parts[7]),
        rarity: clampStat(parts[8]),
        science: clampStat(parts[9])
      };
      const totalStat = stats.hardness + stats.depth + stats.age + stats.luster + stats.rarity + stats.science;
      const talents = (spec.traits || []).map(id => ({ id, tier: rarity === 'N' ? 'R' : rarity }));
      const pts = Math.round(totalStat / 3.7 + rarityIdx * 14 + talents.length * 4);
      const [minA, maxA] = spec.ageMa;
      const rawAge = Number(parts[3]);
      const ageMa = Number.isFinite(rawAge) ? Math.max(minA, Math.min(maxA, rawAge)) : minA;

      const cardObj = {
        uid: makeSafeUid('g'),
        specId: spec.id,
        prov: spec.prov,
        cat: spec.cat,
        rarity,
        pts,
        specNo: Math.max(1, Math.min(TOTAL_ARCHIVE, Math.round(Number(parts[2]) || 1000000))),
        ageMa,
        stats,
        talents,
        seed: (Number(parts[10]) || 0) & 3,
        soulName: null,
        isGiftCode: true,
        codeSig: sig,
        fav: false,
        drawnAt: Date.now()
      };
      cardObj.price = ECON.computeCardPrice(cardObj);
      return cardObj;
    } catch (e) {
      return null;
    }
  }

  return {
    TOTAL_ARCHIVE,
    PITY_SSR_LIMIT,
    PITY_UR_LIMIT,
    PACKS,
    getDropRates,
    hashString,
    mulberry32,
    statTier,
    formatAge,
    formatSpecimenNo,
    computeGlobalRank,
    makeSafeUid,
    generateCard,
    craftSpecimenCard,
    encodeCardCode,
    decodeCardCode
  };
})();
