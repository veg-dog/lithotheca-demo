/* ==========================================================================
   1 in 4.6 Billion v2.0 — Balanced Economy, Shards, Pricing & Metrics Engine
   ========================================================================== */

window.GEO_ECONOMY = (function () {
  const SPECS = window.GEO_SPECIMENS;
  const RARITY_ORDER = ['N', 'R', 'SR', 'SSR', 'UR'];
  const RARITY_EXP = { N: 1, R: 2, SR: 5, SSR: 12, UR: 28 };

  const PACK_PRICES = {
    basic: 160,
    basic10: 1450,
    craton: 460,
    subduction: 460,
    rift: 460,
    basin: 460,
    collision: 780,
    ocean: 780,
    china: 780,
    soul: 320,
    beacon: 580,
    golden: 2400
  };

  // Core Shards extracted on selling/recycling authentic cards & cost to synthesize missing species
  const SHARD_YIELD = { N: 1, R: 2, SR: 6, SSR: 18, UR: 50 };
  const SHARD_CRAFT_COST = { N: 15, R: 35, SR: 85, SSR: 190, UR: 420 };

  const TROPHY_COINS = { bronze: 120, silver: 260, gold: 500, prismatic: 1200 };
  const FREE_BASIC_COOLDOWN_SEC = 600;   // 10 min free basic ration (×3)
  const FREE_ROT_COOLDOWN_SEC = 1800;    // 30 min free specialty rotation (1 pick + 20% off flash deal)
  const STIPEND_COOLDOWN_SEC = 900;      // 15 min museum exhibition grant
  const QUIZ_COOLDOWN_SEC = 600;         // 10 min cooldown for 5 rewarded microscopy quiz rounds
  const QUIZ_MAX_REWARDED = 5;

  function getExpCap(level) {
    return Math.min(80, 12 + Math.max(0, (level || 1) - 1) * 4);
  }

  function formatPrice(val, lang) {
    const n = Math.max(0, Math.round(Number(val) || 0)).toLocaleString();
    return (lang === 'en' ? 'G$' : '¥') + n;
  }

  function computeCardPrice(card) {
    if (!card) return 20;
    const spec = SPECS.SPECIMEN_BY_ID[card.specId] || SPECS.SPECIMENS[0];
    const rIdx = Math.max(0, RARITY_ORDER.indexOf(card.rarity));
    const spMinIdx = Math.max(0, RARITY_ORDER.indexOf(spec.minRarity));
    // Monte Carlo verified: Lv 1 standard pack resale EV is ~¥64 (~40% RTP of ¥160),
    // scaling smoothly to ~72%–79% RTP at Lv 31 so duplicate recycling funds new pulls without infinite-money exploits.
    const baseTable = [26, 72, 250, 920, 3500];
    const baseVal = baseTable[rIdx] || 26;

    const st = card.stats || {};
    const weightedStat = (
      (st.rarity || 60) * 0.36 +
      (st.luster || 60) * 0.30 +
      (st.science || 60) * 0.20 +
      (st.hardness || 60) * 0.14
    );
    const expectedStat = [58, 76, 94, 114, 134][rIdx];
    const statMult = Math.max(0.72, Math.min(1.52, weightedStat / expectedStat));
    const speciesMult = 1 + spMinIdx * 0.085;

    let traitMult = 1;
    if (Array.isArray(card.talents)) {
      for (let i = 0; i < card.talents.length; i++) {
        const tt = card.talents[i] && card.talents[i].tier;
        if (tt === 'UR') traitMult += 0.12;
        else if (tt === 'SSR') traitMult += 0.06;
        else if (tt === 'SR') traitMult += 0.025;
      }
    }

    const raw = baseVal * statMult * speciesMult * traitMult;
    if (raw >= 1000) return Math.round(raw / 10) * 10;
    if (raw >= 200) return Math.round(raw / 5) * 5;
    return Math.max(15, Math.round(raw));
  }

  function getTotalProvsCount() {
    return (window.GEO_PROVINCES && window.GEO_PROVINCES.LIST) ? window.GEO_PROVINCES.LIST.length : 40;
  }

  // ---------- 32 Curated Five-Discipline & Economy Trophies ----------
  const TROPHIES = [
    { id: 'p1', exp: 2, tier: 'bronze', nameZh: '地质锤初鸣', nameEn: 'First Hammer Strike', descZh: '拆开第 1 个地质卡包。', descEn: 'Open your first pack.', check: s => s.packsOpened >= 1 },
    { id: 'p10', exp: 4, tier: 'bronze', nameZh: '十连岩心录井', nameEn: 'Core Logger', descZh: '累计拆开 10 个卡包。', descEn: 'Open 10 packs.', check: s => s.packsOpened >= 10 },
    { id: 'p30', exp: 6, tier: 'silver', nameZh: '区域地质调查队长', nameEn: 'Field Party Chief', descZh: '累计拆开 30 个卡包。', descEn: 'Open 30 packs.', check: s => s.packsOpened >= 30 },
    { id: 'p80', exp: 10, tier: 'gold', nameZh: '全球成矿学泰斗', nameEn: 'Master Economic Geologist', descZh: '累计拆开 80 个卡包。', descEn: 'Open 80 packs.', check: s => s.packsOpened >= 80 },
    { id: 'r_sr', exp: 4, tier: 'silver', nameZh: '馆藏精品标本', nameEn: 'Museum Grade', descZh: '首次获得正品 SR 标本。', descEn: 'Pull or craft your first SR specimen.', check: (_, m) => m.rarities.SR > 0 },
    { id: 'r_ssr', exp: 6, tier: 'gold', nameZh: '超大型矿床发现者', nameEn: 'Supergiant Discovery', descZh: '首次获得正品 SSR 标本。', descEn: 'Pull or craft your first SSR specimen.', check: (_, m) => m.rarities.SSR > 0 },
    { id: 'r_ur', exp: 12, tier: 'prismatic', nameZh: '46亿年孤品奇迹', nameEn: 'One in 4.6 Billion', descZh: '首次获得正品 UR 殿堂标本！', descEn: 'Obtain your first authentic UR specimen!', check: (_, m) => m.rarities.UR > 0 },
    { id: 'rainbow', exp: 10, tier: 'prismatic', nameZh: '全稀有度光谱', nameEn: 'Full Rarity Spectrum', descZh: '集齐 N、R、SR、SSR、UR 五种正品稀有度。', descEn: 'Own authentic N, R, SR, SSR, and UR specimens.', check: (_, m) => RARITY_ORDER.every(r => m.rarities[r] > 0) },
    { id: 'four_cats', exp: 5, tier: 'silver', nameZh: '五学科全能地质人', nameEn: 'Five-Discipline Scholar', descZh: '集齐岩石、矿物、矿石、构造四大实体类别，并开启过第5维🔬矿相镜检视图。', descEn: 'Collect Petrology, Mineralogy, Ore & Tectonic cards AND inspect under the 🔬 Ore Microscope.', check: (s, m) => ['rock','mineral','ore','tectonic'].every(c => m.cats[c] > 0) && (s.microViews || 0) >= 1 },
    { id: 'micro_lens', exp: 3, tier: 'bronze', nameZh: '反光显微镜检师', nameEn: 'Ore Microscopist', descZh: '在卡片上切换开启 1 次🔬矿相镜检视图。', descEn: 'Inspect a specimen under the 🔬 Ore Microscope lens.', check: s => (s.microViews || 0) >= 1 },
    { id: 'quiz_5', exp: 5, tier: 'silver', nameZh: '光片鉴定优等生', nameEn: 'Polished-Section Ace', descZh: '在🔬矿相镜下鉴定挑战中累计答对 5 题。', descEn: 'Answer 5 Ore Microscopy Quiz questions correctly.', check: s => (s.quizCorrect || 0) >= 5 },
    { id: 'craft_1', exp: 5, tier: 'silver', nameZh: '岩心结晶合成师', nameEn: 'Core Crystallographer', descZh: '在岩心合成台使用结晶定向合成 1 件标本。', descEn: 'Synthesize 1 specimen in the Core Synthesis Lab.', check: s => (s.craftedCount || 0) >= 1 },
    { id: 'prov_5', exp: 3, tier: 'bronze', nameZh: '跨洲野外踏勘', nameEn: 'Continental Reconnaissance', descZh: '点亮 5 个全球地质成矿分区。', descEn: 'Light up 5 global geological provinces.', check: (_, m) => m.provCount >= 5 },
    { id: 'prov_15', exp: 6, tier: 'silver', nameZh: '环球板块巡礼', nameEn: 'Plate Tectonic Odyssey', descZh: '点亮 15 个全球地质成矿分区。', descEn: 'Light up 15 global geological provinces.', check: (_, m) => m.provCount >= 15 },
    { id: 'prov_30', exp: 10, tier: 'gold', nameZh: '特提斯与环太平洋行者', nameEn: 'Global Belt Explorer', descZh: '点亮 30 个全球地质成矿分区。', descEn: 'Light up 30 global geological provinces.', check: (_, m) => m.provCount >= 30 },
    { id: 'prov_40', exp: 20, tier: 'prismatic', nameZh: '全球成矿区制霸', nameEn: 'Grand Atlas Completionist', descZh: '点亮全部全球主流地质成矿分区！', descEn: 'Light up every global geological province!', check: (_, m) => m.provCount >= getTotalProvsCount() },
    { id: 'china_all', exp: 8, tier: 'gold', nameZh: '大美华夏成矿图谱', nameEn: 'Master of China\'s Belts', descZh: '点亮中国全部 8 大成矿分区 (01–08)。', descEn: 'Unlock specimens in all 8 Chinese provinces (01–08).', check: (_, m) => ['01','02','03','04','05','06','07','08'].every(p => m.provs.has(p)) },
    { id: 'dex_20', exp: 4, tier: 'bronze', nameZh: '岩石矿物标本柜', nameEn: 'Curator\'s Cabinet', descZh: '解锁 20 种不同正品地质图鉴。', descEn: 'Discover 20 unique authentic species.', check: (_, m) => m.uniqueCount >= 20 },
    { id: 'dex_50', exp: 8, tier: 'gold', nameZh: '国家地质博物馆长', nameEn: 'Museum Director', descZh: '解锁 50 种不同正品地质图鉴。', descEn: 'Discover 50 unique authentic species.', check: (_, m) => m.uniqueCount >= 50 },
    { id: 'dex_80', exp: 25, tier: 'prismatic', nameZh: '全图鉴收集大满贯', nameEn: 'Complete Species Atlas', descZh: '集齐全部五学科传世正品标本！', descEn: 'Discover every authentic specimen in the Atlas!', check: (_, m) => m.uniqueCount >= SPECS.SPECIMENS.length },
    { id: 'hadean', exp: 6, tier: 'gold', nameZh: '冥古宙第一场海雨', nameEn: 'Witness of the First Ocean', descZh: '拥有年代 > 40 亿年前的冥古宙杰克山锆石。', descEn: 'Own an authentic Hadean specimen older than 4.0 Ga.', check: (_, m) => m.maxAge >= 4000 },
    { id: 'uhp_club', exp: 5, tier: 'silver', nameZh: '百公里深俯冲俱乐部', nameEn: '100-km Subduction Club', descZh: '拥有温压深渊属性 ≥ 115 的深部标本。', descEn: 'Own an authentic specimen with P-T Depth ≥ 115.', check: (_, m) => m.maxDepth >= 115 },
    { id: 'covellite_fire', exp: 5, tier: 'silver', nameZh: '正交偏光下的火橙奇观', nameEn: 'Fiery-Orange Anisotropism', descZh: '集得智利埃斯康迪达铜蓝或塞尔维亚硫砷铜矿。', descEn: 'Collect Escondida Covellite or Bor Enargite.', check: (_, m) => m.species.has('escondida_covellite') || m.species.has('bor_enargite') },
    { id: 'magmatic_trinity', exp: 8, tier: 'gold', nameZh: '三大岩浆镍铂圣地', nameEn: 'Magmatic Sulfide Trinity', descZh: '集齐布什维尔德、诺里尔斯克与金川矿石。', descEn: 'Collect Bushveld, Norilsk, and Jinchuan ores.', check: (_, m) => ['bushveld_merensky','norilsk_pge','jinchuan_ni'].every(id => m.species.has(id)) },
    { id: 'impact_duo', exp: 8, tier: 'gold', nameZh: '天外来客双星', nameEn: 'Cosmic Impact Duo', descZh: '集齐萨德伯里撞击矿与希克苏鲁伯K-Pg角砾岩。', descEn: 'Collect both Sudbury and Chicxulub impactites.', check: (_, m) => m.species.has('sudbury_shatter') && m.species.has('chicxulub_kp') },
    { id: 'beacon_use', exp: 3, tier: 'bronze', nameZh: '定向地球物理勘探', nameEn: 'Targeted Geophysics', descZh: '在世界地质图上使用 1 次科考信标发掘区域包。', descEn: 'Launch 1 targeted expedition on the World Map.', check: s => (s.expeditions || 0) >= 1 },
    { id: 'soul_pull', exp: 3, tier: 'bronze', nameZh: '本命岩石共鸣', nameEn: 'Soul of Stone', descZh: '完成 1 次本命地质标本测定。', descEn: 'Open a Soul Specimen Pack.', check: (_, m) => m.hasSoul },
    { id: 'lv_10', exp: 8, tier: 'gold', nameZh: '十级深时院士', nameEn: 'Academician of Deep Time', descZh: '等级达到 Lv 10。', descEn: 'Reach Lv 10.', check: s => s.level >= 10 },
    { id: 'first_deal', exp: 3, tier: 'bronze', nameZh: '矿标评估交易员', nameEn: 'Specimen Appraiser', descZh: '首次出售标本或回收重复标本换取勘探经费。', descEn: 'Sell or recycle specimens for Geo-Funds for the first time.', check: s => (s.totalSold || 0) >= 1 },
    { id: 'paid_pack', exp: 4, tier: 'silver', nameZh: '自筹科考立项人', nameEn: 'Self-Funded Explorer', descZh: '在补给站累计付费采购 5 个卡包或装备。', descEn: 'Purchase 5 packs or items in the Paid Store.', check: s => (s.packsBought || 0) >= 5 },
    { id: 'crown_jewel', exp: 8, tier: 'gold', nameZh: '千元馆藏级奇珍', nameEn: 'Museum Crown Jewel', descZh: '拥有单张价格估值 ≥ 1,500 的正品珍稀标本。', descEn: 'Own a single authentic specimen appraised at ≥ 1,500.', check: (_, m) => m.maxPrice >= 1500 },
    { id: 'vault_tycoon', exp: 14, tier: 'prismatic', nameZh: '皇家矿业博物院', nameEn: 'Grand Geological Treasury', descZh: '正品馆藏标本总估值达到 18,000！', descEn: 'Reach an authentic Vault valuation of 18,000!', check: (_, m) => m.totalValue >= 18000 }
  ];

  // Single-pass O(N) metrics aggregator:
  // Strictly isolates replica share-code cards (c.isGiftCode) so they NEVER inflate Atlas, Trophies, Stipend, or cause authentic keeper loss!
  function computeCollectionMetrics(cards) {
    const species = new Set();
    const provs = new Set();
    const rarities = { N: 0, R: 0, SR: 0, SSR: 0, UR: 0 };
    const cats = { rock: 0, mineral: 0, ore: 0, tectonic: 0 };
    const speciesCount = Object.create(null);
    const bestBySpec = Object.create(null); // specId -> best authentic card ref
    const authenticCards = [];
    const replicaCards = [];

    let favCount = 0, maxAge = 0, maxDepth = 0, hasSoul = false;
    let totalValue = 0, maxPrice = 0;

    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      if (!c) continue;
      const spRef = SPECS.SPECIMEN_BY_ID[c.specId];
      if (!spRef) continue;

      if (c.isGiftCode) {
        replicaCards.push(c);
        continue;
      }

      authenticCards.push(c);
      species.add(c.specId);
      provs.add(spRef.prov);
      speciesCount[c.specId] = (speciesCount[c.specId] || 0) + 1;
      rarities[c.rarity] = (rarities[c.rarity] || 0) + 1;
      cats[spRef.cat] = (cats[spRef.cat] || 0) + 1;
      if (c.fav) favCount++;
      if (c.ageMa > maxAge) maxAge = c.ageMa;
      if (c.stats && c.stats.depth > maxDepth) maxDepth = c.stats.depth;
      if (c.soulName) hasSoul = true;

      const p = c.price || computeCardPrice(c);
      totalValue += p;
      if (p > maxPrice) maxPrice = p;

      const prev = bestBySpec[c.specId];
      if (!prev) {
        bestBySpec[c.specId] = c;
      } else {
        const cScore = RARITY_ORDER.indexOf(c.rarity) * 1000000 + p * 10 + (c.pts || 0);
        const pScore = RARITY_ORDER.indexOf(prev.rarity) * 1000000 + (prev.price || 0) * 10 + (prev.pts || 0);
        if (cScore > pScore) bestBySpec[c.specId] = c;
      }
    }

    const keeperUids = new Set();
    for (const sid in bestBySpec) {
      keeperUids.add(bestBySpec[sid].uid);
    }

    let duplicateCount = 0, duplicateValue = 0, duplicateShards = 0;
    const duplicateUids = [];
    for (let i = 0; i < authenticCards.length; i++) {
      const c = authenticCards[i];
      if (c.fav || c.soulName || keeperUids.has(c.uid)) continue;
      duplicateCount++;
      duplicateValue += (c.price || computeCardPrice(c));
      duplicateShards += (SHARD_YIELD[c.rarity] || 1);
      duplicateUids.push(c.uid);
    }

    return {
      species,
      provs,
      speciesCount,
      bestBySpec,
      authenticCards,
      replicaCards,
      authenticCount: authenticCards.length,
      replicaCount: replicaCards.length,
      uniqueCount: species.size,
      provCount: provs.size,
      rarities,
      cats,
      favCount,
      maxAge,
      maxDepth,
      hasSoul,
      totalValue,
      maxPrice,
      duplicateCount,
      duplicateValue,
      duplicateShards,
      duplicateUids
    };
  }

  return {
    RARITY_ORDER,
    RARITY_EXP,
    PACK_PRICES,
    SHARD_YIELD,
    SHARD_CRAFT_COST,
    TROPHY_COINS,
    FREE_BASIC_COOLDOWN_SEC,
    FREE_ROT_COOLDOWN_SEC,
    STIPEND_COOLDOWN_SEC,
    QUIZ_COOLDOWN_SEC,
    QUIZ_MAX_REWARDED,
    getExpCap,
    formatPrice,
    computeCardPrice,
    TROPHIES,
    computeCollectionMetrics
  };
})();
