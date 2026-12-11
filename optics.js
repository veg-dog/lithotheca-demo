/* ==========================================================================
   1 in 4.6 Billion v3.1 — Modular Optical Mineralogy & Study Engine
   - Real scientific constants (Mohs H, PPL/XPL & RL parameters) decoupled from game RNG
   - Michel-Lévy Interference Color Scale + Interactive 0°-360° Polarizing Stage math
   - Spoiler-free bilingual quiz clues + Curated Confusable Pairs comparison
   ========================================================================== */

window.GEO_OPTICS = (function () {
  // High-precision optical overrides for flagship specimens (transmitted PPL/XPL & reflected RL)
  const OPTICS_OVERRIDES = {
    jack_hills_zircon: {
      mode: 'transmitted', mohs: '7.5',
      reliefZh: '极高正突起 (++++)', reliefEn: 'Extreme Positive (++++)',
      interferenceZh: 'III–IV 级鲜艳 (δ≈0.055)', interferenceEn: '3rd–4th Order (δ≈0.055)', interferencePos: 76,
      extinctionZh: '平行消光 (0°)', extinctionEn: 'Parallel (0°)', opticSign: 'U(+)',
      cleavageZh: '不完全解理 · 振荡生长环带', cleavageEn: 'Imperfect · Oscillatory Zoning',
      anisoLevel: 2
    },
    iceland_spar: {
      mode: 'transmitted', mohs: '3.0',
      reliefZh: '极明显闪突起 (-↔+++)', reliefEn: 'Extreme Twinkling (-↔+++)',
      interferenceZh: '高级白 (δ=0.172)', interferenceEn: 'High-Order White (δ=0.172)', interferencePos: 95,
      extinctionZh: '对称消光', extinctionEn: 'Symmetrical', opticSign: 'U(-)',
      cleavageZh: '三组完全菱面体解理 · 聚片双晶', cleavageEn: '3 Rhombohedral · Polysynthetic Twins',
      anisoLevel: 3
    },
    mogok_painite: {
      mode: 'transmitted', mohs: '8.0–9.0',
      reliefZh: '极高正突起 (++++)', reliefEn: 'Extreme Positive (++++)',
      interferenceZh: 'II 级初 (δ≈0.028) · 强多色性', interferenceEn: 'Low 2nd Order · Strong Pleochroism', interferencePos: 42,
      extinctionZh: '平行消光 (0°)', extinctionEn: 'Parallel (0°)', opticSign: 'U(-)',
      cleavageZh: '弱裂理 · 血红荧光内辉', cleavageEn: 'Parting · Crimson Luminescence',
      anisoLevel: 2
    },
    dabie_eclogite: {
      mode: 'transmitted', mohs: '6.5–7.5',
      reliefZh: '高—极高正突起 (石榴石/绿辉石)', reliefEn: 'High–Extreme (Garnet/Omphacite)',
      interferenceZh: '石榴石全消光 + 绿辉石 II 级彩', interferenceEn: 'Garnet Isotropic + Omphacite 2nd Order', interferencePos: 52,
      extinctionZh: '绿辉石斜消光 (36°–45°)', extinctionEn: 'Omphacite Inclined (36°–45°)', opticSign: 'Iso + B(+)',
      cleavageZh: '石榴石含柯石英放射张裂纹', cleavageEn: 'Radial Expansion Cracks around Coesite',
      anisoLevel: 2
    },
    alpine_blueschist: {
      mode: 'transmitted', mohs: '6.0',
      reliefZh: '高正突起 (+++)', reliefEn: 'High Positive (+++)',
      interferenceZh: 'I 级末—II 级初 (δ≈0.018)', interferenceEn: 'Upper 1st–Low 2nd (δ≈0.018)', interferencePos: 34,
      extinctionZh: '极小斜消光 (4°–14°)', extinctionEn: 'Small Inclined (4°–14°)', opticSign: 'B(-)',
      cleavageZh: '两组 56°/124° 菱形解理 · 靛蓝多色性', cleavageEn: '56°/124° Cleavage · Indigo Pleochroism',
      anisoLevel: 2
    },
    merelani_tanzanite: {
      mode: 'transmitted', mohs: '6.5',
      reliefZh: '高正突起 (+++)', reliefEn: 'High Positive (+++)',
      interferenceZh: 'I 级黄—异常蓝 (δ≈0.008)', interferenceEn: '1st Order–Anomalous Blue', interferencePos: 22,
      extinctionZh: '平行消光 (0°)', extinctionEn: 'Parallel (0°)', opticSign: 'B(+)',
      cleavageZh: '一组完全解理 · 蓝紫红三色性', cleavageEn: '1 Perfect · Blue-Violet-Wine Trichroism',
      anisoLevel: 3
    },
    muzo_trapiche: {
      mode: 'transmitted', mohs: '7.5–8.0',
      reliefZh: '低—中正突起 (+)', reliefEn: 'Low–Moderate (+)',
      interferenceZh: 'I 级灰白 (δ≈0.006)', interferenceEn: '1st-Order Gray-White (δ≈0.006)', interferencePos: 15,
      extinctionZh: '平行消光 (0°)', extinctionEn: 'Parallel (0°)', opticSign: 'U(-)',
      cleavageZh: '六射碳质车轮包裹体', cleavageEn: '6-Spoke Carbonaceous Trapiche Wheel',
      anisoLevel: 1
    },
    koktokay_pegmatite: {
      mode: 'transmitted', mohs: '6.5–8.0',
      reliefZh: '锂辉石高正 / 绿柱石中正', reliefEn: 'Spodumene High / Beryl Mod.',
      interferenceZh: 'I 级末—II 级初 (δ≈0.015)', interferenceEn: 'Upper 1st–Low 2nd (δ≈0.015)', interferencePos: 32,
      extinctionZh: '锂辉石斜消光 (24°) / 绿柱石平行', extinctionEn: 'Spodumene 24° / Beryl Parallel', opticSign: 'B(+) / U(-)',
      cleavageZh: '辉石近正交解理 · 铌钽铁矿伴生', cleavageEn: 'Prismatic Cleavage · Nb-Ta Association',
      anisoLevel: 2
    },
    hpakan_jadeite: {
      mode: 'transmitted', mohs: '6.5–7.0',
      reliefZh: '高正突起 (+++)', reliefEn: 'High Positive (+++)',
      interferenceZh: 'I 级末—II 级初 (δ≈0.014)', interferenceEn: 'Upper 1st–Low 2nd (δ≈0.014)', interferencePos: 30,
      extinctionZh: '斜消光 (33°–40°)', extinctionEn: 'Inclined (33°–40°)', opticSign: 'B(+)',
      cleavageZh: '87°/93° 解理 · 显微纤维交织结构', cleavageEn: '87°/93° Cleavage · Fibroblastic Interlock',
      anisoLevel: 2
    },
    urals_demantoid: {
      mode: 'transmitted', mohs: '6.5–7.0',
      reliefZh: '极高正突起 (++++)', reliefEn: 'Extreme Positive (++++)',
      interferenceZh: '正交全消光 (偶见异常环带)', interferenceEn: 'Isotropic (Rare Anomalous Zoning)', interferencePos: 4,
      extinctionZh: '全消光', extinctionEn: 'Complete Extinction', opticSign: 'Iso',
      cleavageZh: '无解理 · 金色纤蛇纹石“马尾”包体', cleavageEn: 'None · Radiating Chrysotile Horsetails',
      anisoLevel: 0
    },
    chicxulub_kp: {
      mode: 'transmitted', mohs: '7.0',
      reliefZh: '低正突起 (冲击石英)', reliefEn: 'Low Positive (Shocked Quartz)',
      interferenceZh: 'I 级灰白—非晶熔融全消光', interferenceEn: '1st-Order Gray to Isotropic Melt', interferencePos: 16,
      extinctionZh: '强烈波状/网格消光', extinctionEn: 'Intense Undulatory Extinction', opticSign: 'U(+) / Iso',
      cleavageZh: '交叉面状变形页理 (PDFs)', cleavageEn: 'Intersecting Planar Deformation Features',
      anisoLevel: 1
    },
    escondida_covellite: {
      mode: 'reflected', mohs: '1.5–2.0',
      reflectance: 'R = 7–24% (靛蓝—蓝白)', reflectanceEn: 'R = 7–24% (Indigo–Blue-White)',
      bireflectanceZh: '极端双反射', bireflectanceEn: 'Extreme Bireflectance',
      anisotropismZh: '极强！炽烈火橙红色', anisotropismEn: 'Extreme! Blazing Fiery-Orange',
      internalRefZh: '无内反射', internalRefEn: 'None',
      anisoLevel: 3
    },
    jinchuan_ni: {
      mode: 'reflected', mohs: '3.5–4.0',
      reflectance: 'R = 38–46% (粉棕磁黄/乳黄镍黄)', reflectanceEn: 'R = 38–46% (Bronze Po / Cream Pn)',
      bireflectanceZh: '磁黄铁矿明显 / 镍黄无', bireflectanceEn: 'Pyrrhotite Distinct / Pentlandite None',
      anisotropismZh: '磁黄强非均质 / 镍黄均质', anisotropismEn: 'Po Strong / Pn Isotropic',
      internalRefZh: '无 · 火焰状镍黄铁矿出溶', internalRefEn: 'None · Flame Pentlandite Exsolution',
      anisoLevel: 2
    },
    bushveld_merensky: {
      mode: 'reflected', mohs: '4.0–5.5',
      reflectance: 'R = 12% 铬铁 / 55–70% 铂族', reflectanceEn: 'R = 12% Chromite / 55–70% PGE',
      bireflectanceZh: '硫铂矿微弱 / 铬铁矿无', bireflectanceEn: 'Cooperite Weak / Chromite None',
      anisotropismZh: '铬铁均质 + 磁黄强非均质', anisotropismEn: 'Chromite Iso + Pyrrhotite Strong',
      internalRefZh: '铬铁偶见暗红褐 · 堆晶结构', internalRefEn: 'Rare Dark-Red in Cr · Cumulate',
      anisoLevel: 2
    },
    wanshan_cinnabar: {
      mode: 'reflected', mohs: '2.0–2.5',
      reflectance: 'R = 25–29% (蓝灰色)', reflectanceEn: 'R = 25–29% (Bluish-Gray)',
      bireflectanceZh: '明显双反射', bireflectanceEn: 'Distinct Bireflectance',
      anisotropismZh: '强非均质 (被内反射掩盖)', anisotropismEn: 'Strong (Masked by Internal Glow)',
      internalRefZh: '通体耀眼鲜血红色内反射', internalRefEn: 'Blazing Blood-Red Internal Reflections',
      anisoLevel: 2
    },
    fresnillo_ruby_silver: {
      mode: 'reflected', mohs: '2.5',
      reflectance: 'R = 28–31% (蓝灰色)', reflectanceEn: 'R = 28–31% (Bluish-Gray)',
      bireflectanceZh: '明显双反射', bireflectanceEn: 'Distinct Bireflectance',
      anisotropismZh: '强非均质 (灰蓝—紫灰)', anisotropismEn: 'Strong (Blue-Gray–Violet)',
      internalRefZh: '宝石般深血红色内反射', internalRefEn: 'Ruby-Crimson Internal Reflections',
      anisoLevel: 2
    },
    viburnum_mvt: {
      mode: 'reflected', mohs: '2.5 / 3.5',
      reflectance: 'R = 43% 纯白方铅 / 17% 灰闪锌', reflectanceEn: 'R = 43% White Galena / 17% Gray Sphalerite',
      bireflectanceZh: '无 (均质体)', bireflectanceEn: 'None (Isotropic)',
      anisotropismZh: '均质体 (正交全暗)', anisotropismEn: 'Isotropic (Dark in XPL)',
      internalRefZh: '闪锌矿亮琥珀内反射 · 方铅三角孔', internalRefEn: 'Amber Sphalerite Glow · Triangular Pits',
      anisoLevel: 0
    },
    qinling_moly: {
      mode: 'reflected', mohs: '1.0–1.5',
      reflectance: 'R = 15–37% (亮白—深灰)', reflectanceEn: 'R = 15–37% (Bright White–Dark Gray)',
      bireflectanceZh: '极端双反射', bireflectanceEn: 'Extreme Bireflectance',
      anisotropismZh: '极强粉白—蓝灰非均质', anisotropismEn: 'Extreme Pink-White Anisotropism',
      internalRefZh: '无 · 柔韧弯曲叶片集合体', internalRefEn: 'None · Flexible Curved Blades',
      anisoLevel: 3
    },
    panzhihua_vti: {
      mode: 'reflected', mohs: '5.5–6.5',
      reflectance: 'R = 21% 磁铁 / 19% 钛铁', reflectanceEn: 'R = 21% Magnetite / 19% Ilmenite',
      bireflectanceZh: '钛铁矿明显 / 磁铁矿无', bireflectanceEn: 'Ilmenite Distinct / Magnetite None',
      anisotropismZh: '磁铁均质 + 钛铁叶片强非均质', anisotropismEn: 'Mt Isotropic + Ilmenite Strong',
      internalRefZh: '无 · (111) 格状固溶体出溶', internalRefEn: 'None · (111) Trellis Exsolution',
      anisoLevel: 2
    },
    jiaodong_gold: {
      mode: 'reflected', mohs: '2.5–3.0',
      reflectance: 'R > 75% (极亮金黄色)', reflectanceEn: 'R > 75% (Ultra-Bright Gold)',
      bireflectanceZh: '无 (均质体)', bireflectanceEn: 'None (Isotropic)',
      anisotropismZh: '均质 (极亮微绿调)', anisotropismEn: 'Isotropic (Bright Greenish Tint)',
      internalRefZh: '无 · 碎裂黄铁矿微裂隙明金', internalRefEn: 'None · Fracture-Fill Electrum in Pyrite',
      anisoLevel: 0
    },
    athabasca_pitchblende: {
      mode: 'reflected', mohs: '5.5',
      reflectance: 'R = 16% (均匀暗灰色)', reflectanceEn: 'R = 16% (Uniform Dark Gray)',
      bireflectanceZh: '无 (均质体)', bireflectanceEn: 'None (Isotropic)',
      anisotropismZh: '均质体', anisotropismEn: 'Isotropic',
      internalRefZh: '偶见深褐 · 葡萄状放射干缩纹', internalRefEn: 'Rare Brown · Botryoidal Shrinkage Cracks',
      anisoLevel: 0
    },
    nanling_wolframite: {
      mode: 'reflected', mohs: '4.5–5.5',
      reflectance: 'R = 16–18% (灰白带棕)', reflectanceEn: 'R = 16–18% (Brownish-Gray)',
      bireflectanceZh: '弱—明显双反射', bireflectanceEn: 'Weak–Distinct Bireflectance',
      anisotropismZh: '明显黄灰—暗灰斜消光', anisotropismEn: 'Distinct Inclined Anisotropism',
      internalRefZh: '深红褐色内反射 · 伴生毒砂', internalRefEn: 'Deep Red-Brown Glow · Arsenopyrite',
      anisoLevel: 2
    }
  };

  function getSpecimenOptics(spec) {
    if (!spec) return null;
    if (spec.optics) return spec.optics;
    if (OPTICS_OVERRIDES[spec.id]) return OPTICS_OVERRIDES[spec.id];

    const traits = spec.traits || [];
    const hasAniso = traits.includes('anisotropy');
    const hasGlow = traits.includes('internalGlow');
    const hasExsol = traits.includes('exsolution');
    const hasBiref = traits.includes('birefringence');

    // Derive scientifically grounded default optical record for remaining specimens
    if (spec.cat === 'ore') {
      const m = spec.micro || '';
      const mohs = m === 'gold_fracture' ? '2.5–3.5' : m === 'galena_pits' ? '2.5–4.0' : m === 'martite_111' || m === 'ilmenite_trellis' ? '5.5–6.5' : m === 'moly_flakes' ? '1.0–2.0' : '3.5–6.0';
      const refl = m === 'gold_fracture' ? 'R > 70% (极亮金/金属色)' : m === 'galena_pits' ? 'R ≈ 43% (亮白方铅)' : m === 'pitchblende_botry' ? 'R ≈ 16% (暗灰胶状)' : m === 'martite_111' ? 'R = 21–28% (灰白铁氧化物)' : 'R = 30–54% (金属硫化物)';
      const reflEn = m === 'gold_fracture' ? 'R > 70% (Ultra-High Metallic)' : m === 'galena_pits' ? 'R ≈ 43% (Bright White PbS)' : m === 'pitchblende_botry' ? 'R ≈ 16% (Dark Gray Colloform)' : m === 'martite_111' ? 'R = 21–28% (Iron Oxides)' : 'R = 30–54% (Metallic Sulfides)';
      return {
        mode: 'reflected',
        mohs,
        reflectance: refl,
        reflectanceEn: reflEn,
        bireflectanceZh: hasAniso ? '明显—极强双反射' : '无—微弱双反射',
        bireflectanceEn: hasAniso ? 'Distinct–Extreme' : 'None–Weak',
        anisotropismZh: hasAniso ? '强非均质偏光色' : hasExsol ? '主晶非均质 + 出溶相共生' : '均质—弱非均质',
        anisotropismEn: hasAniso ? 'Strong Anisotropism' : hasExsol ? 'Anisotropic Host + Exsolution' : 'Isotropic–Weak',
        internalRefZh: hasGlow ? '显著红褐/琥珀内反射' : hasExsol ? '无 · 典型固溶体出溶结构' : '无明显内反射',
        internalRefEn: hasGlow ? 'Vivid Red/Amber Internal Glow' : hasExsol ? 'None · Classic Exsolution' : 'None / Rare',
        anisoLevel: hasAniso ? 3 : hasExsol ? 2 : 1
      };
    }

    // Transparent mineral / rock / tectonic thin-section parameters
    const mohs = spec.cat === 'mineral' ? (spec.base && spec.base[0] >= 80 ? '7.0–8.5' : spec.base && spec.base[0] <= 35 ? '2.5–3.5' : '5.5–7.0') : '5.5–7.0';
    return {
      mode: 'transmitted',
      mohs,
      reliefZh: spec.base && spec.base[1] >= 80 ? '高正突起 (+++)' : '低—中正突起 (+/++)',
      reliefEn: spec.base && spec.base[1] >= 80 ? 'High Positive (+++)' : 'Low–Moderate (+/++)',
      interferenceZh: hasBiref ? 'II–III 级鲜艳干涉色' : 'I 级灰白—II 级彩',
      interferenceEn: hasBiref ? '2nd–3rd Order Vivid' : '1st–2nd Order',
      interferencePos: hasBiref ? 62 : 28,
      extinctionZh: hasBiref ? '平行/斜消光 · 强多色性' : '颗粒各自消光 (多矿物集合体)',
      extinctionEn: hasBiref ? 'Parallel/Inclined · Pleochroic' : 'Polymineralic Aggregate',
      opticSign: spec.cat === 'mineral' ? (hasBiref ? 'B(-)' : 'U(+)') : 'Poly',
      cleavageZh: spec.cat === 'rock' || spec.cat === 'tectonic' ? '特征岩石显微结构与次生蚀变' : '特征解理与晶体双晶',
      cleavageEn: spec.cat === 'rock' || spec.cat === 'tectonic' ? 'Diagnostic Rock Micro-Texture' : 'Diagnostic Cleavage & Twinning',
      anisoLevel: hasBiref ? 2 : 1
    };
  }

  // Strictly spoiler-free blind clue generator for Quiz v2 (scrubs ALL specimen/locality names!)
  function getBlindClue(spec, lang) {
    const raw = lang === 'zh' ? (spec.microNoteZh || '') : (spec.microNoteEn || '');
    const name = lang === 'zh' ? (spec.nameZh || '') : (spec.nameEn || '');
    let cleaned = raw;

    // Build stop-tokens from specimen name & common Chinese/English mineral-locality prefixes
    const zhTokens = [
      '磁铁矿', '氟碳铈矿', '黄铁矿', '银金矿', '柯石英', '金红石', '辉钼矿', '黄铜矿', '斑铜矿',
      '钙铁榴石', '黑钨矿', '高岭石', '埃洛石', '钛铁矿', '辰砂', '铬铁矿', '磁黄铁矿', '镍黄铁矿',
      '光卤石', '石盐', '铌钽铁矿', '闪锌矿', '方铅矿', '刚玉', '硅硼钙铝石', '硬玉', '翡翠',
      '铁铂矿', '翠榴石', '毒砂', '沥青铀矿', '铀石', '蛇纹石', '辉铜矿', '异性石', '铈铌钙钛矿',
      '硫砷铜矿', '蓝闪石', '锡石', '自然汞', '方解石', '冰洲石', '白铁矿', '硫铂矿', '晶质铀矿',
      '硫铜钴矿', '孔雀石', '钒黝帘石', '坦桑石', '三水铝石', '砷钴矿', '钴华', '三叶虫',
      '自然铜', '重晶石', '奇虾', '深红银矿', '祖母绿', '蔷薇辉石', '铜蓝', '镜铁矿', '烧绿石',
      '锆石', '橄榄石', '硅镁镍矿', '自然金', '水羟锰矿', '钡镁锰矿', '斜顽火辉石', '黝铜矿',
      '白云鄂博', '胶东', '大别山', '秦岭', '德兴', '铜陵', '大冶', '瑶岗仙', '赣南', '攀枝花',
      '万山', '驱龙', '罗布莎', '金川', '柴达木', '察尔汗', '可可托海', '塔里木', '北鹿', '菱刈',
      '抹谷', '帕敢', '诺里尔斯克', '西伯利亚', '乌拉尔', '穆龙套', '阿曼', '基律纳', '科拉',
      '阿尔卑斯', '里奥廷托', '阿尔马登', '康沃尔', '冰岛', '布什维尔德', '威特沃特斯兰德', '罗辛',
      '楚梅布', '加丹加', '伦盖伊', '萨德伯里', '雪茄湖', '伯吉斯', '卡林', '宾汉姆', '希克苏鲁伯',
      '穆佐', '埃斯康迪达', '阿塔卡马', '卡拉雅斯', '阿腊沙', '杰克山', '坎巴尔达', '奥林匹克坝',
      '布罗肯希尔', '格拉斯伯格', '陶波', '马里亚纳', '冲绳'
    ];

    if (lang === 'zh') {
      for (let i = 0; i < zhTokens.length; i++) {
        if (cleaned.includes(zhTokens[i])) {
          cleaned = cleaned.split(zhTokens[i]).join('【目标矿物】');
        }
      }
      cleaned = cleaned.replace(/(【目标矿物】)+/g, '【目标矿物】');
    } else {
      const words = name.split(/[\s–—\-(),/']+/).filter(w => w.length >= 4);
      const extraEn = [
        'pyrite', 'chalcopyrite', 'bornite', 'galena', 'sphalerite', 'covellite', 'molybdenite',
        'magnetite', 'hematite', 'ilmenite', 'chromite', 'pyrrhotite', 'pentlandite', 'cinnabar',
        'wolframite', 'cassiterite', 'rutile', 'garnet', 'coesite', 'zircon', 'calcite', 'dolomite',
        'uraninite', 'pitchblende', 'arsenopyrite', 'enargite', 'pyrargyrite', 'emerald', 'jadeite',
        'glaucophane', 'tanzanite', 'dioptase', 'carrollite', 'skutterudite', 'erythrite', 'gold',
        'electrum', 'platinum', 'copper', 'mercury', 'marcasite', 'barite', 'fluorite', 'olivine',
        'bastnäsite', 'spodumene', 'beryl', 'trilobite', 'anomalocaris', 'garnierite', 'rhodonite'
      ];
      const allEn = [...new Set([...words, ...extraEn])].sort((a, b) => b.length - a.length);
      for (let i = 0; i < allEn.length; i++) {
        const escRe = allEn[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        cleaned = cleaned.replace(new RegExp('\\b' + escRe + 's?\\b', 'gi'), '[target]');
      }
      cleaned = cleaned.replace(/(\[target\]\s*)+/g, '[target] ');
    }
    return cleaned.trim();
  }

  // Curated Confusable Specimen Pairs built directly on geo-cards specimens!
  const CONFUSABLE_PAIRS = [
    {
      id: 'covellite_vs_enargite',
      a: 'escondida_covellite', b: 'bor_enargite',
      titleZh: '强非均质铜矿双雄：铜蓝 vs 硫砷铜矿',
      titleEn: 'Vivid Anisotropic Copper Ores: Covellite vs Enargite',
      keyDiffZh: '铜蓝单偏光呈极深靛蓝色，正交下瞬间燃起炽烈**火橙红色**；硫砷铜矿单偏光呈粉紫灰色，正交下呈**绿—紫—橙红**多色变换，常赋存于高硫化多孔硅岩中。',
      keyDiffEn: 'Covellite is deep indigo in PPL and explodes into blazing fiery-orange in XPL; Enargite is pinkish-gray in PPL with green-violet-orange XPL colors inside vuggy silica.'
    },
    {
      id: 'cinnabar_vs_pyrargyrite',
      a: 'wanshan_cinnabar', b: 'fresnillo_ruby_silver',
      titleZh: '血红内反射双星：辰砂 vs 深红银矿',
      titleEn: 'Crimson Internal Glow: Cinnabar vs Pyrargyrite',
      keyDiffZh: '两者反光镜下均为蓝灰色且满布血红内反射；辰砂呈三方矛头双晶产于白云石晶洞（HgS，极重）；深红银矿产于热液银脉（Ag₃SbS₃），伴生辉银矿与方解石。',
      keyDiffEn: 'Both appear bluish-gray in RL-PPL with blazing blood-red internal reflections; Cinnabar (HgS) forms scarlet rhombohedral twins on dolomite, while Pyrargyrite (Ag₃SbS₃) occurs in silver veins with acanthite.'
    },
    {
      id: 'eclogite_vs_blueschist',
      a: 'dabie_eclogite', b: 'alpine_blueschist',
      titleZh: '俯冲带高压变质双璧：超高压榴辉岩 vs 蓝闪石片岩',
      titleEn: 'Subduction HP Pair: UHP Eclogite vs Blueschist',
      keyDiffZh: '蓝片岩形成于较浅冷俯冲带（30–60 km），以靛蓝**蓝闪石**（56°/124°解理）定向片理为特征；榴辉岩深达 >80–120 km，完全不含斜长石，由**翠绿绿辉石 + 血红石榴石**（含柯石英）组成。',
      keyDiffEn: 'Blueschist forms at 30–60 km cold subduction with foliated indigo glaucophane; Eclogite forms >80–120 km with plagioclase-free emerald omphacite + red garnet + coesite.'
    },
    {
      id: 'jinchuan_vs_bushveld',
      a: 'jinchuan_ni', b: 'bushveld_merensky',
      titleZh: '岩浆镍铂矿双巨头：金川海绵陨铁 vs 布什维尔德层状礁',
      titleEn: 'Magmatic Ni-PGE Giants: Jinchuan vs Bushveld',
      keyDiffZh: '金川为小型岩浆通道高浓度熔离，发育经典**海绵陨铁结构**（硫化物胶结圆化橄榄石）与火焰镍黄铁矿；布什维尔德为 400 km 巨型层状岩浆房底部的薄层**铬铁矿—铂族堆晶礁**。',
      keyDiffEn: 'Jinchuan is a magma conduit showing net-textured sideronitic sulfide cementing olivine; Bushveld is a giant stratiform chamber concentrating chromitite-PGE layers.'
    },
    {
      id: 'panzhihua_vs_kiruna',
      a: 'panzhihua_vti', b: 'kiruna_ioa',
      titleZh: '磁铁矿矿床双模式：攀枝花钒钛磁铁矿 vs 基律纳 IOA',
      titleEn: 'Magnetite Archetypes: Panzhihua V-Ti vs Kiruna IOA',
      keyDiffZh: '攀枝花为层状辉长岩岩浆分异，镜下标志为**钛铁矿沿磁铁矿 (111) 格状固溶体出溶**；基律纳为铁氧化物—磷灰石（IOA）型，磁铁矿与洁白六方**氟磷灰石**条带共生。',
      keyDiffEn: 'Panzhihua shows textbook trellis exsolution of anisotropic ilmenite along magnetite (111); Kiruna pairs flow-banded isotropic magnetite with hexagonal fluorapatite.'
    },
    {
      id: 'sudbury_vs_chicxulub',
      a: 'sudbury_shatter', b: 'chicxulub_kp',
      titleZh: '天体撞击地质双证：萨德伯里震裂锥 vs 希克苏鲁伯 K-Pg',
      titleEn: 'Cosmic Impact Pair: Sudbury vs Chicxulub K-Pg',
      keyDiffZh: '萨德伯里（18.5 亿年前）撞击熔融厚层地壳并熔离出世界级镍铜铂矿，标志构造为**马尾震裂锥**；希克苏鲁伯（6600 万年前）标志为全球**铱异常粘土线**与石英交叉**面状变形页理 (PDFs)**。',
      keyDiffEn: 'Sudbury (1.85 Ga) generated a thick impact-melt sheet with basal Ni-Cu-PGE and shatter cones; Chicxulub (66 Ma) left the global iridium layer and shocked-quartz PDFs.'
    },
    {
      id: 'viburnum_vs_riotinto',
      a: 'viburnum_mvt', b: 'rio_tinto_vms',
      titleZh: '低温热液与海底喷流对比：密西西比 MVT vs 里奥廷托 VMS',
      titleEn: 'MVT vs VMS Sulfides: Viburnum Trend vs Rio Tinto',
      keyDiffZh: 'MVT 产于碳酸盐岩溶洞，方铅矿布满**正三角黑解理孔**、闪锌矿呈亮琥珀内反射；VMS 产于海底火山喷口，极发育微球粒**草莓状黄铁矿**与同心皮壳胶状环带。',
      keyDiffEn: 'MVT fills dolomite cavities with coarse triangular-pit galena and amber sphalerite; VMS forms seafloor massive mounds rich in framboidal pyrite and colloform bands.'
    }
  ];

  // Build scientific optical parameter strip + Michel-Lévy Interference Scale
  function buildOpticsPanelHTML(spec, lang) {
    const opt = getSpecimenOptics(spec);
    if (!opt) return '';
    const isZh = lang === 'zh';

    if (opt.mode === 'reflected') {
      return `
        <div class="optics-panel mode-rl">
          <div class="optics-head">
            <span class="optics-mode-pill rl">🔬 ${isZh ? '反光矿相光学常数 (RL-PPL/XPL)' : 'Reflected-Light Optics (RL)'}</span>
            <span class="mohs-pill">Mohs H: ${opt.mohs}</span>
          </div>
          <div class="optics-grid">
            <div class="opt-item"><span class="opt-k">${isZh ? '反射率' : 'Reflectance'}</span><span class="opt-v">${isZh ? opt.reflectance : opt.reflectanceEn}</span></div>
            <div class="opt-item"><span class="opt-k">${isZh ? '双反射' : 'Bireflectance'}</span><span class="opt-v">${isZh ? opt.bireflectanceZh : opt.bireflectanceEn}</span></div>
            <div class="opt-item"><span class="opt-k">${isZh ? '非均质性' : 'Anisotropism'}</span><span class="opt-v">${isZh ? opt.anisotropismZh : opt.anisotropismEn}</span></div>
            <div class="opt-item"><span class="opt-k">${isZh ? '内反射/织构' : 'Internal Glow'}</span><span class="opt-v">${isZh ? opt.internalRefZh : opt.internalRefEn}</span></div>
          </div>
        </div>
      `;
    }

    const pos = Math.max(3, Math.min(97, opt.interferencePos || 25));
    return `
      <div class="optics-panel mode-tl">
        <div class="optics-head">
          <span class="optics-mode-pill tl">🌈 ${isZh ? '透射偏光光学常数 (PPL/XPL)' : 'Transmitted Polarized Optics'}</span>
          <div class="optics-head-badges">
            <span class="optic-sign-pill">${opt.opticSign}</span>
            <span class="mohs-pill">Mohs H: ${opt.mohs}</span>
          </div>
        </div>
        <div class="optics-grid">
          <div class="opt-item"><span class="opt-k">${isZh ? '突起等级' : 'Relief'}</span><span class="opt-v">${isZh ? opt.reliefZh : opt.reliefEn}</span></div>
          <div class="opt-item"><span class="opt-k">${isZh ? '消光特征' : 'Extinction'}</span><span class="opt-v">${isZh ? opt.extinctionZh : opt.extinctionEn}</span></div>
          <div class="opt-item full"><span class="opt-k">${isZh ? '最高干涉色' : 'Max Interference'}</span><span class="opt-v">${isZh ? opt.interferenceZh : opt.interferenceEn}</span></div>
        </div>
        <div class="michel-levy-wrap" title="${isZh ? '米歇尔-莱维干涉色色序标尺 (I级 → IV级/高级白)' : 'Michel-Lévy Interference Color Scale (1st → High-Order)'}">
          <div class="ml-labels"><span>Iso</span><span>I</span><span>II</span><span>III</span><span>IV+</span></div>
          <div class="ml-bar">
            <div class="ml-marker" style="left:${pos}%"></div>
          </div>
        </div>
      </div>
    `;
  }

  // Interactive 0°-360° Polarizing Stage Rotation filter math (physically-inspired crossed-polars visual!)
  function computeStageOpticalFilter(spec, deg) {
    const opt = getSpecimenOptics(spec);
    const rad = (deg * Math.PI) / 180;
    const level = opt ? (opt.anisoLevel || 0) : 1;
    if (level === 0) {
      // Isotropic: remains steady under stage rotation!
      return { filter: 'brightness(0.96) contrast(1.06)', extinctionPct: 0, note: 'Iso' };
    }
    // 4× extinction cycle every 90°: sin²(2θ)
    const wave = Math.sin(2 * rad);
    const extFactor = wave * wave; // 0 at 0/90/180/270, 1 at 45/135/225/315
    const minBright = level === 3 ? 0.56 : level === 2 ? 0.68 : 0.80;
    const maxBright = level === 3 ? 1.24 : level === 2 ? 1.14 : 1.06;
    const bright = minBright + extFactor * (maxBright - minBright);
    const hueShift = level === 3 ? Math.round(Math.sin(2 * rad) * 42) : level === 2 ? Math.round(Math.sin(2 * rad) * 18) : 0;
    const sat = 1 + extFactor * (level * 0.16);
    return {
      filter: `brightness(${bright.toFixed(2)}) saturate(${sat.toFixed(2)}) hue-rotate(${hueShift}deg)`,
      extinctionPct: Math.round((1 - extFactor) * 100),
      note: extFactor < 0.12 ? 'EXT' : 'MAX'
    };
  }

  return {
    OPTICS_OVERRIDES,
    CONFUSABLE_PAIRS,
    getSpecimenOptics,
    getBlindClue,
    buildOpticsPanelHTML,
    computeStageOpticalFilter
  };
})();
