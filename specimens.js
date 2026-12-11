/* ==========================================================================
   1 in 4.6 Billion v2.0 — 80 Curated Five-Discipline Specimens & Traits
   ========================================================================== */

window.GEO_SPECIMENS = (function () {
  // ---------- Mineralogical, Mineragraphic & Structural Traits ----------
  const TALENTS = {
    anisotropy: { zh: '强非均质偏光色', en: 'Vivid Anisotropism', descZh: '在正交偏光反光镜下旋转载物台，呈现火橙、翠绿或紫蓝等艳丽干涉色（如铜蓝、白铁矿、硫砷铜矿）。', descEn: 'Displays vivid fiery-orange, green, or violet polarization colors under crossed polars in ore microscopy.' },
    internalGlow: { zh: '宝石级内反射', en: 'Internal Reflections', descZh: '光线透入半透明金属矿物内部经解理反射，绽放深血红或亮琥珀光彩（如辰砂、深红银矿、金红石、闪锌矿）。', descEn: 'Light penetrates semi-transparent ore grains and reflects off internal cleavages in blood-red or amber hues.' },
    exsolution: { zh: '固溶体出溶结构', en: 'Exsolution Texture', descZh: '高温均一固溶体随冷却分离出火焰状镍黄铁矿、钛铁矿格状叶片或黄铜矿乳滴，是精准的地质温度计。', descEn: 'Cooling unmixes flame pentlandite, ilmenite trellis lamellae, or chalcopyrite blebs—recording cooling history.' },
    stockwork: { zh: '斑岩细脉浸染', en: 'Stockwork Veining', descZh: '岩浆房顶部流体超压爆裂围岩，织就密集的石英—硫化物三维网脉系统。', descEn: 'Magmatic-hydrothermal overpressure shatters wall-rock into a dense 3D web of mineralized quartz veinlets.' },
    uhpMemory: { zh: '超高压深俯冲记忆', en: 'UHP Subduction Memory', descZh: '曾随大陆地壳俯冲至地下 >100 km 超高压地幔深度（柯石英/金刚石稳定域）并奇迹折返地表。', descEn: 'Carried continental crust >100 km deep into the coesite/diamond stability field before exhuming intact.' },
    cumulate: { zh: '岩浆堆晶韵律', en: 'Magmatic Cumulate', descZh: '重矿物晶体在巨型岩浆房底部像雪花沉积般层层堆积，铸就布什维尔德与攀枝花式层状矿床。', descEn: 'Dense crystals settled rhythmically onto magma chamber floors to build giant stratiform Cr-PGE-V reefs.' },
    colloform: { zh: '草莓与胶状环带', en: 'Colloform & Framboidal', descZh: '低温热液或海底喷流快速沉淀形成的微球粒草莓状黄铁矿与同心皮壳纹层。', descEn: 'Rapid low-temperature or seafloor precipitation forming micro-raspberry pyrite and concentric crustiform bands.' },
    isotopeClock: { zh: 'U-Pb 同位素时钟', en: 'U-Pb Isotope Clock', descZh: '坚固晶格锁住铀铅衰变链或流体包裹体，精确标定冥古宙至显生宙的绝对年龄。', descEn: 'Locks uranium-lead decay series inside ultra-durable lattices to date Earth from 4.4 Ga to the present.' },
    supergene: { zh: '表生淋滤次生富集', en: 'Supergene Enrichment', descZh: '地表氧化淋滤将潜水面之上的金属向下搬运，在还原带交代形成高品位辉铜矿—铜蓝富集毯或红土壳。', descEn: 'Weathering leaches metals downward to re-precipitate rich chalcocite-covellite blankets or laterite profiles.' },
    shockWave: { zh: '超高速冲击变质', en: 'Hypervelocity Shock', descZh: '数百万大气压天体撞击波瞬间重塑石英面状变形页理(PDFs)、震裂锥与撞击熔融席。', descEn: 'Gigapascal cosmic shockwaves forge planar deformation features, shatter cones, and impact melt sheets.' },
    refractoryAu: { zh: '不可见晶格金', en: 'Invisible Lattice Gold', descZh: '金以 Au⁺ 固溶体或纳米微粒藏身于环带含砷黄铁矿增生边中，反光镜下隐形却储量惊人。', descEn: 'Gold hides as Au+ solid solution or nanoparticles inside arsenian pyrite rims—invisible optically yet prolific.' },
    birefringence: { zh: '双折射与多色性', en: 'Optical Dichroism', descZh: '晶体各向异性赋予冰洲石奇幻重影或坦桑石蓝—紫—红三色变换。', descEn: 'Crystal anisotropy splits light beams or shifts colors dramatically across crystallographic axes.' },
    criticalMetal: { zh: '战略关键金属', en: 'Strategic Critical Metal', descZh: '富含稀土(REE)、锂、钴、铌、铂族或铼等新能源与航空航天命脉元素。', descEn: 'Enriched in REE, Li, Co, Nb, PGE, or W—indispensable to clean energy and aerospace industries.' },
    chinaGeo: { zh: '华夏经典矿集区', en: 'China Classic Locality', descZh: '产自中国八大标志性成矿区带，在国际矿床学与大陆动力学研究中享誉全球。', descEn: 'Hails from China\'s world-renowned metallogenic belts and continental dynamics type localities.' }
  };

  // ---------- 80 Curated Five-Discipline Specimens (2 per Province 01..40) ----------
  function sp(id, prov, cat, minRarity, biome, sprite, palette, micro, microColors, nameZh, nameEn, modelZh, modelEn, formula, ageMa, base, traits, microNoteZh, microNoteEn, quoteZh, quoteEn) {
    return { id, prov, cat, minRarity, biome, sprite, palette, micro, microColors, nameZh, nameEn, modelZh, modelEn, formula, ageMa, base, traits, microNoteZh, microNoteEn, quoteZh, quoteEn };
  }

  const SPECIMENS = [
    // 01 North China Craton
    sp('bayan_obo_ree', '01', 'ore', 'SSR', 'desert_strata', 'skarn_greisen', ['#d97706','#fde047','#451a03','#a855f7'], 'martite_111', ['#1e293b','#94a3b8','#e2e8f0','#f59e0b'],
      '白云鄂博氟碳铈矿磁铁矿石', 'Bayan Obo Bastnäsite-Fe Ore', '碳酸岩热液型 REE-Nb-Fe', 'Carbonatite REE-Nb-Fe', 'Ce(CO₃)F + Fe₃O₄ + CaF₂', [1300, 1400], [68, 65, 82, 80, 98, 99], ['criticalMetal','chinaGeo','anisotropy'],
      '磁铁矿沿(111)假象赤铁矿化，条带状氟碳铈矿与紫萤石脉穿插交代', 'Martitized magnetite (111) intergrown with banded bastnäsite & fluorite',
      '别人以为我只是塞外铁山，直到镜下照出支撑现代工业的稀土星河。', 'They mined me for iron until the microscope revealed the world\'s largest rare-earth treasury.'),
    sp('jiaodong_gold', '01', 'ore', 'SR', 'mountain_orogeny', 'gold_vein', ['#eab308','#fef08a','#422006','#cbd5e1'], 'gold_fracture', ['#1e293b','#fde68a','#facc15','#ffffff'],
      '胶东焦家蚀变碎裂岩自然金', 'Jiaodong Cataclastic Native Gold', '克拉通破坏型巨型金矿', 'Decratonization Gold', 'Au-Ag + FeS₂ + Sericite-Quartz', [118, 124], [62, 74, 42, 92, 92, 96], ['chinaGeo','stockwork'],
      '黄铁绢英岩中碎裂状黄铁矿裂隙内充填极高反射率(R>75%)亮金黄银金矿', 'Bright high-R electrum & native gold filling micro-fractures in cataclastic pyrite',
      '古老华北克拉通在早白垩世轰然减薄，千吨黄金顺着拆离断层奔涌而上。', 'When the ancient craton thinned and fractured at 120 Ma, a thousand tons of gold rushed up the faults.'),

    // 02 Qinling-Dabie-Sulu
    sp('dabie_eclogite', '02', 'rock', 'SSR', 'deep_mantle', 'eclogite_uhp', ['#15803d','#4ade80','#052e16','#e11d48'], 'rutile_red', ['#14261c','#94a3b8','#f8fafc','#ef4444'],
      '大别山含柯石英超高压榴辉岩', 'Dabie Coesite UHP Eclogite', '陆壳深俯冲超高压变质岩', 'UHP Continental Eclogite', 'Omphacite + Garnet + Coesite + Rutile', [220, 240], [88, 100, 52, 88, 92, 100], ['uhpMemory','internalGlow','chinaGeo'],
      '石榴石内包裹柯石英放射张裂纹；金红石具强非均质及鲜红褐色内反射', 'Radial fractures around coesite in garnet; twinned rutile with deep-red internal glow',
      '我带着扬子陆壳俯冲到地下120公里，又活着折返人间证明大陆也能潜泳。', 'I dragged continental crust 120 km into the mantle and returned to rewrite plate tectonics.'),
    sp('qinling_moly', '02', 'ore', 'R', 'mountain_orogeny', 'porphyry_stockwork', ['#64748b','#cbd5e1','#1e293b','#38bdf8'], 'moly_flakes', ['#1e293b','#475569','#f8fafc','#93c5fd'],
      '东秦岭金堆城辉钼矿石英网脉', 'East Qinling Molybdenite Stockwork', '世界第一斑岩钼成矿带', 'Giant Porphyry Mo', 'MoS₂ + Quartz + Pyrite', [135, 148], [38, 66, 46, 78, 86, 85], ['anisotropy','stockwork','chinaGeo','criticalMetal'],
      '辉钼矿呈柔韧弯曲叶片集合体，具极强双反射(亮白—深灰)与粉白非均质色', 'Curved flexible molybdenite blades showing extreme white-to-gray bireflectance',
      '软到能在纸上写字，却能替特种合金扛住两千度烈焰。', 'Soft enough to mark paper, yet tough enough to armor steel against extreme heat.'),

    // 03 Middle-Lower Yangtze
    sp('dexing_porphyry', '03', 'ore', 'R', 'volcano_rift', 'porphyry_stockwork', ['#b45309','#facc15','#3b1806','#22c55e'], 'covellite_rim', ['#1e293b','#eab308','#a855f7','#3b82f6'],
      '德兴花岗闪长斑岩细脉铜矿石', 'Dexing Porphyry Cu-Mo-Au Ore', '陆内活化斑岩铜金系统', 'Porphyry Cu-Mo-Au', 'CuFeS₂ + Cu₅FeS₄ + MoS₂', [170, 172], [64, 68, 48, 76, 84, 88], ['stockwork','exsolution','chinaGeo'],
      '石英-钾长石细脉中亮铜黄黄铜矿与粉棕斑铜矿呈固溶体网格共生', 'Bright yellow chalcopyrite and pinkish bornite stockwork with exsolution intergrowths',
      '密集如蛛网的石英细脉，锁住了水热沸腾瞬间的万里铜光。', 'Spiderwebs of quartz veinlets froze a boiling hydrothermal plume of copper and gold.'),
    sp('daye_skarn', '03', 'rock', 'N', 'crystal_cavern', 'skarn_greisen', ['#991b1b','#22c55e','#3b0a0a','#fbbf24'], 'martite_111', ['#1c1917','#78716c','#eab308','#ef4444'],
      '铜陵—大冶石榴石透辉石矽卡岩', 'Tongling–Daye Cu-Fe Skarn', '接触交代矽卡岩型铜铁矿', 'Contact Metasomatic Skarn', 'Andradite + Diopside + Fe₃O₄ + CuFeS₂', [135, 145], [76, 60, 45, 74, 58, 78], ['chinaGeo'],
      '自形钙铁榴石与磁铁矿被晚期黄铜矿穿插溶蚀，呈典型港湾交代残余结构', 'Euhedral magnetite and andradite embayed by late-stage chalcopyrite replacement',
      '当滚烫闪长岩撞上冰凉灰岩，接触带上便开出了红石榴与金黄铜花。', 'Where hot magma kissed cold limestone, red garnet and golden chalcopyrite bloomed.'),

    // 04 Nanling Belt
    sp('nanling_wolframite', '04', 'mineral', 'SR', 'crystal_cavern', 'hex_prism', ['#1e293b','#34d399','#090d16','#a855f7'], 'rutile_red', ['#0f172a','#94a3b8','#cbd5e1','#b91c1c'],
      '瑶岗仙黑钨矿与双色萤石晶簇', 'Yaogangxian Wolframite & Fluorite', '南岭“五层楼”石英脉钨矿', 'Five-Story Quartz-Vein W', '(Fe,Mn)WO₄ + CaF₂ + Muscovite', [150, 160], [66, 62, 48, 96, 88, 90], ['anisotropy','internalGlow','criticalMetal','chinaGeo'],
      '黑钨矿粗大板柱晶具明显双反射、斜消光及深红褐内反射，伴生菱形毒砂', 'Tabular wolframite showing distinct bireflectance, inclined extinction & deep-red glow',
      '墨黑金属板晶配蓝紫荧光方糖——全球矿物收藏家一眼认出的中国名片。', 'Jet-black metallic blades beside glowing blue-purple fluorite cubes—South China\'s signature masterpiece.'),
    sp('gannan_hree', '04', 'ore', 'R', 'amber_forest', 'layered_sed', ['#d97706','#fde68a','#78350f','#38bdf8'], 'granoblastic_120', ['#292524','#a8a29e','#fde68a','#38bdf8'],
      '赣南花岗岩风化壳离子吸附重稀土', 'Gannan Ion-Adsorption HREE Clay', '风化壳淋积型战略重稀土', 'Weathering-Crust HREE', 'Kaolinite/Halloysite + [Dy,Tb,Y]³⁺', [0.5, 25], [24, 15, 18, 42, 92, 94], ['supergene','criticalMetal','chinaGeo'],
      '高岭石/埃洛石粘土片层表面以水合阳离子态吸附镝、铽等重稀土，镜下呈隐晶土状', 'Cryptocrystalline halloysite-kaolinite clay adsorbing exchangeable Dy³⁺ and Tb³⁺ ions',
      '看似一捧寻常红壤，却装着全世界最紧缺的镝与铽。', 'I look like humble red hillside clay, yet I hold the dysprosium and terbium the whole world craves.'),

    // 05 Emeishan LIP & SW China
    sp('panzhihua_vti', '05', 'ore', 'R', 'hadean_lava', 'magmatic_sulfide', ['#334155','#94a3b8','#0f172a','#f97316'], 'ilmenite_trellis', ['#0f172a','#64748b','#cbd5e1','#f59e0b'],
      '攀枝花层状辉长岩钒钛磁铁矿', 'Panzhihua Layered V-Ti Magnetite', '峨眉山大火成岩省岩浆分异矿', 'LIP Layered Mafic V-Ti-Fe', 'Fe₃O₄(V) + FeTiO₃ + Clinopyroxene', [258, 262], [78, 82, 62, 68, 84, 90], ['cumulate','exsolution','criticalMetal','chinaGeo'],
      '教科书级固溶体格状出溶：亮灰带粉棕的钛铁矿叶片严格沿磁铁矿(111)八面体解理交织', 'Textbook trellis exsolution of anisotropic ilmenite lamellae along magnetite (111) planes',
      '二叠纪地幔柱在攀西裂谷慢火熬炼，把铁、钒、钛整齐码成千层钢脊。', 'A Permian mantle plume slow-cooked iron, vanadium, and titanium into a stratiform fortress.'),
    sp('wanshan_cinnabar', '05', 'mineral', 'SR', 'crystal_cavern', 'octa_gem', ['#dc2626','#fca5a5','#450a0a','#fde047'], 'rutile_red', ['#18181b','#94a3b8','#e2e8f0','#ff1e42'],
      '黔东万山矛头双晶辰砂晶王', 'Wanshan Twinned Cinnabar Crystal', '右江—黔东低温热液汞金带', 'Low-T Hydrothermal Hg-Au', 'HgS + Dolomite + Quartz', [140, 210], [32, 34, 50, 96, 88, 84], ['internalGlow','chinaGeo'],
      '辰砂反光镜下呈蓝灰色中等反射率，正交偏光下被极其耀眼的通体鲜血红内反射完全照亮', 'Bluish-gray in PPL, completely flooded by blazing blood-red internal reflections in XPL',
      '白云石晶洞里一抹惊心动魄的中国红，丹青与炼丹术都因我而起。', 'A single drop of dragon-blood crimson on snow-white dolomite—born from gentle warm brines.'),

    // 06 Tibetan Plateau
    sp('qulong_adakite', '06', 'ore', 'R', 'mountain_orogeny', 'porphyry_stockwork', ['#0284c7','#7dd3fc','#1e3a5f','#facc15'], 'covellite_rim', ['#1e293b','#facc15','#ec4899','#38bdf8'],
      '西藏驱龙碰撞型埃达克斑岩铜钼矿', 'Qulong Collision Adakite Cu-Mo', '大陆碰撞造山型巨型斑岩矿', 'Continental Collision Porphyry', 'CuFeS₂ + MoS₂ + Adakitic Porphyry', [15, 17], [68, 78, 22, 78, 88, 95], ['stockwork','chinaGeo'],
      '钾硅酸盐化与硬石膏脉中发育黄铜矿-斑铜矿-辉钼矿组合，证明无洋壳俯冲亦能成大矿', 'Chalcopyrite-bornite-molybdenite with anhydrite proving giant porphyry genesis in collision zones',
      '海拔五千米的冈底斯云端，我打破了“只有大洋俯冲才产斑岩大铜矿”的旧教条。', 'Five kilometers high in Tibet, I proved colliding continents can forge giant porphyry copper too.'),
    sp('luobusa_chromite', '06', 'ore', 'SR', 'deep_mantle', 'komatiite_spinifex', ['#27272a','#4ade80','#09090b','#fb923c'], 'granoblastic_120', ['#18181b','#52525b','#a1a1aa','#f97316'],
      '雅鲁藏布罗布莎蛇绿岩豆荚铬铁矿', 'Luobusa Podiform Chromitite (UHP)', '特提斯洋幔蛇绿岩与深地幔包体', 'Ophiolitic Podiform Cr', 'FeCr₂O₄ + Olivine + Microdiamond/Moissanite', [120, 175], [84, 98, 48, 66, 88, 98], ['uhpMemory','criticalMetal','chinaGeo'],
      '铬铁矿呈深灰微棕均质自形/反豆荚颗粒，发育地幔剪切碎裂结构并罕见包裹金刚石与碳硅石', 'Isotropic brownish-gray chromite with mantle cataclastic cracks & ultra-deep microdiamond inclusions',
      '我是古特提斯洋底遗骨，体内竟藏着来自地幔过渡带的微米钻石信使。', 'A relic of vanished Tethys ocean mantle hiding enigmatic super-deep diamond messengers.'),

    // 07 Qilian-Qaidam-Jinchuan
    sp('jinchuan_ni', '07', 'ore', 'SSR', 'hadean_lava', 'magmatic_sulfide', ['#ca8a04','#fde047','#292524','#fb923c'], 'flame_exsolution', ['#1c1917','#d97706','#fef08a','#facc15'],
      '甘肃金川二辉橄榄岩海绵陨铁镍铜矿', 'Jinchuan Sideronitic Ni-Cu-PGE Ore', '世界第三大岩浆铜镍硫化物矿', 'Magmatic Conduit Ni-Cu-PGE', 'Fe₁₋ₓS + (Fe,Ni)₉S₈ + CuFeS₂ + PtAs₂', [825, 835], [72, 92, 78, 82, 96, 97], ['exsolution','cumulate','criticalMetal','chinaGeo'],
      '经典海绵陨铁结构：磁黄铁矿-镍黄铁矿-黄铜矿连生胶结圆化橄榄石，磁黄铁矿内满布火焰状镍黄铁矿', 'Classic sideronitic sulfide matrix enclosing rounded olivine with flame pentlandite exsolution',
      '小小一平方公里的超基性岩墙通道，竟浓缩了十亿吨级的镍铜铂宝藏。', 'A tiny ultramafic magma conduit packed with a world-class fortune of nickel, copper, and platinum.'),
    sp('qarhan_carnallite', '07', 'mineral', 'N', 'desert_strata', 'cube_twin', ['#f472b6','#fdf2f8','#831843','#38bdf8'], 'granoblastic_120', ['#1e293b','#fbcfe8','#f8fafc','#38bdf8'],
      '柴达木察尔汗盐湖万丈盐桥光卤石', 'Qarhan Salt Lake Carnallite & Li-Salt', '青藏高原封闭盆地现代钾锂蒸发矿', 'Playa Evaporite K-Li-Mg', 'KMgCl₃·6H₂O + NaCl + Li⁺ Brine', [0.01, 0.5], [22, 12, 10, 68, 55, 76], ['criticalMetal','chinaGeo'],
      '等轴石盐立方体与斜方光卤石镶嵌晶出，晶间包裹高镁锂比浓缩晶间卤水包裹体', 'Cubic halite and deliquescent carnallite trapping Li-enriched intercrystalline brine inclusions',
      '古海退去后的高原泪珠，既托起了万丈盐桥公路，也滋养着万亩良田与锂电。', 'Born from evaporated plateau tears—strong enough to pave highways and feed nations.'),

    // 08 Altay-Tianshan-Tarim
    sp('koktokay_pegmatite', '08', 'mineral', 'SSR', 'crystal_cavern', 'hex_prism', ['#ec4899','#67e8f9','#4c0519','#fde047'], 'rutile_red', ['#1e1b4b','#94a3b8','#e2e8f0','#ec4899'],
      '可可托海三号脉巨晶锂辉石与绿柱石', 'Koktokay No.3 Giant Spodumene-Beryl', '九带同心环状花岗伟晶岩圣殿', 'Zoned Rare-Metal Pegmatite', 'LiAlSi₂O₆ + Be₃Al₂Si₆O₁₈ + (Fe,Mn)(Ta,Nb)₂O₆', [210, 220], [82, 68, 52, 95, 96, 98], ['criticalMetal','chinaGeo'],
      '伴生铌钽铁矿呈灰白色板条晶、弱非均质性及暗红褐内反射，记录岩浆—热液极致分异', 'Tabular columbite-tantalite showing weak anisotropism & deep red-brown internal reflections',
      '一顶九层同心草帽脉，包揽了锂、铍、钽、铌、铯八十六种矿物的地质百科全书。', 'Nine concentric pegmatite zones holding 86 minerals—the crown jewel of rare-metal geology.'),
    sp('tarim_basalt', '08', 'rock', 'N', 'desert_strata', 'komatiite_spinifex', ['#44403c','#a8a29e','#1c1917','#f59e0b'], 'ilmenite_trellis', ['#1c1917','#57534e','#d6d3d1','#f59e0b'],
      '塔里木二叠纪溢流玄武岩与深钻岩心', 'Tarim LIP Basalt & Ultra-Deep Core', '克拉通叠合盆地大火成岩省与万米深层', 'Tarim LIP & 10km Deep Basin', 'Plagioclase + Augite + Ti-Magnetite', [285, 292], [74, 94, 62, 48, 48, 84], ['chinaGeo'],
      '间粒结构斜长石格架间充填辉石与骨架状钛磁铁矿，深部白云岩溶孔保存8000米超深油气', 'ophitic plagioclase-augite framework with skeletal titanomagnetite from ultra-deep boreholes',
      '大漠黄沙之下八千米，我替五亿年前的寒武纪古海洋守着滚烫的油气印记。', 'Eight kilometers beneath shifting desert dunes, I guard Cambrian reservoirs in pitch-black heat.'),

    // 09 Japan Island Arc
    sp('hokuroku_kuroko', '09', 'ore', 'R', 'hydrothermal_vent', 'black_smoker', ['#334155','#fbbf24','#0f172a','#38bdf8'], 'chalco_disease', ['#1e293b','#475569','#facc15','#f59e0b'],
      '日本北鹿盆地黑矿(Kuroko)块状硫化物', 'Hokuroku Kuroko Massive Sulfide', '岛弧弧后裂谷双峰火山VMS模式地', 'Kuroko-Type Bimodal VMS', 'ZnS + PbS + CuFeS₂ + BaSO₄', [12, 16], [56, 54, 20, 72, 82, 92], ['colloform','exsolution'],
      '闪锌矿内密布微米级黄铜矿乳滴(“黄铜矿病毒”)，伴生草莓状黄铁矿与黑三角孔方铅矿', 'Classic "chalcopyrite disease" blebs inside sphalerite alongside framboidal pyrite & galena',
      '一千五百万年前日本海张裂的海底黑烟，凝固成矿床学教科书里的“黑矿”标准像。', 'Miocene seafloor black smoke frozen into the global textbook archetype of Kuroko VMS.'),
    sp('hishikari_electrum', '09', 'ore', 'SSR', 'crystal_cavern', 'gold_vein', ['#facc15','#fef9c3','#422006','#2dd4bf'], 'gold_fracture', ['#0f172a','#e2e8f0','#fde047','#5eead4'],
      '鹿儿岛菱刈冰长石条带超高品位银金矿', 'Hishikari Bonanza Crustiform Electrum', '低硫化浅成低温热液沸腾金矿巅峰', 'Bonanza LS Epithermal Au-Ag', '(Au,Ag) + Ag₂Se + Adularia + Smectite-Quartz', [0.8, 1.2], [58, 38, 12, 98, 97, 94], ['colloform'],
      '对称胶状皮壳石英-冰长石脉中，亮乳黄色银金矿(R≈80%)与灰白硒银矿沿沸腾纹层密集富集', 'Crustiform-colloform quartz-adularia bands packed with bright electrum & naumannite grains',
      '一吨矿石能炼出四十克黄金——每一次热液沸腾，都在石英脉里描下一道金边。', 'Forty grams of gold per ton—every hydrothermal boiling pulse painted another golden ribbon.'),

    // 10 SE Asia & Myanmar
    sp('mogok_painite', '10', 'mineral', 'UR', 'crystal_cavern', 'octa_gem', ['#be123c','#fda4af','#4c0519','#fde047'], 'rutile_red', ['#1c0a14','#881337','#fda4af','#ff1e56'],
      '缅甸抹谷硅硼钙铝石与鸽血红宝石', 'Mogok Crimson Painite & Pigeon-Blood Ruby', '特提斯高级变质大理岩极稀宝石带', 'High-Grade Marble Gem Skarn', 'CaZrAl₉O₁₅(BO₃) + Al₂O₃:Cr³⁺', [18, 35], [90, 78, 28, 100, 100, 97], ['internalGlow','birefringence'],
      '大理岩伴生奶黄色强非均质磁黄铁矿与弯曲石墨鳞片；刚玉与硅硼钙铝石绽放炽烈红荧光', 'Marble-hosted pyrrhotite & graphite flakes indicating reducing metamorphism; intense crimson glow',
      '锆与硼在特提斯碰撞带千载难逢的一吻，让我曾连续数十年稳居地球最稀有矿物榜首。', 'Zirconium and boron almost never meet—making me for decades the rarest mineral crystal on Earth.'),
    sp('hpakan_jadeite', '10', 'rock', 'SSR', 'mountain_orogeny', 'eclogite_uhp', ['#059669','#6ee7b7','#022c22','#ecfdf5'], 'granoblastic_120', ['#052e16','#10b981','#a7f3d0','#ffffff'],
      '缅甸帕敢高压俯冲带帝王绿翡翠', 'Hpakan Imperial Green Jadeitite', '俯冲带高压低温流体交代硬玉岩', 'Subduction HP Fluid Jadeitite', 'Na(Al,Cr)Si₂O₆ · Fibroblastic Jadeite', [145, 160], [86, 88, 48, 99, 95, 90], ['uhpMemory','birefringence'],
      '显微变晶纤维交织结构赋予极强韧性，微量铬离子置换铝晶格呈现浓郁翠绿色', 'Interlocking fibroblastic jadeite micro-grains yielding extreme toughness & Cr-emerald color',
      '洋壳俯冲深渊挤出的一缕富钠流体，在蛇纹岩裂缝里凝成了东方千年的温润信仰。', 'Sodium-rich subduction fluids froze inside serpentinite fractures into unbreakable emerald jade.'),

    // 11 Siberian Craton
    sp('norilsk_pge', '11', 'ore', 'SSR', 'hadean_lava', 'magmatic_sulfide', ['#d97706','#fef08a','#451a03','#38bdf8'], 'flame_exsolution', ['#1c1917','#b45309','#fde047','#e2e8f0'],
      '诺里尔斯克分异岩床铂钯镍铜块状矿', 'Norilsk–Talnakh Massive Ni-Cu-PGE Ore', '超级地幔柱同化膏盐岩浆硫化物巨矿', 'LIP Conduit Ni-Cu-PGE', 'Fe₁₋ₓS + (Fe,Ni)₉S₈ + CuFeS₂ + PtAs₂/Pd', [251, 252], [70, 88, 60, 86, 99, 98], ['exsolution','cumulate','criticalMetal'],
      '粗粒磁黄铁矿双晶发育，晶界与裂隙满布火焰状镍黄铁矿出溶及高反射亮白砷铂矿自形晶', 'Twinned pyrrhotite with abundant flame pentlandite & euhedral high-R white sperrylite crystals',
      '当西伯利亚岩浆吞下蒸发膏盐层，地球上最富庶的钯与镍便在岩床底部倾盆如雨。', 'When flood-basalt magma swallowed evaporite sulfates, droplets of palladium and nickel rained down.'),
    sp('siberian_traps', '11', 'tectonic', 'SR', 'volcano_rift', 'komatiite_spinifex', ['#dc2626','#fb923c','#1f0a0a','#fde047'], 'ilmenite_trellis', ['#18181b','#52525b','#f97316','#fde047'],
      '西伯利亚暗色岩2.52亿年大灭绝熔岩', 'Siberian Traps P–T Extinction Basalt', '二叠—三叠纪之交超级大火成岩省', 'End-Permian Super-LIP', '4,000,000 km³ Tholeiitic Flood Basalt', [251.9, 252.3], [78, 95, 62, 74, 88, 100], ['exsolution'],
      '斑状拉斑玄武岩基质含骸晶状钛磁铁矿与自然铁微粒(吞噬煤层强还原环境铁证)', 'Skeletal titanomagnetite & rare native iron blebs formed by assimilating Tunguska coal seams',
      '我持续喷发了一百万年，烤热了古海洋，让百分之九十的古生代物种谢幕退场。', 'I poured lava for a million years,ignited coal basins, and reset ninety percent of life on Earth.'),

    // 12 Urals Orogen
    sp('urals_platinum', '12', 'ore', 'SR', 'mountain_orogeny', 'magmatic_sulfide', ['#94a3b8','#f8fafc','#1e293b','#eab308'], 'granoblastic_120', ['#18181b','#3f3f46','#f8fafc','#fde047'],
      '乌拉尔下塔吉尔铬铁矿—铁铂矿结核', 'Nizhny Tagil Chromite-Platinum Nugget', '阿拉斯加型同心环带超基性铂矿', 'Alaskan-Type Zoned Ultramafic PGE', 'Pt₃Fe + FeCr₂O₄ + Dunite', [410, 430], [76, 86, 68, 90, 92, 88], ['cumulate','criticalMetal'],
      '深灰均质铬铁矿堆晶颗粒之间，嵌布极高反射率(R≈70%)纯白均质铁铂矿他形连生体', 'Pure-white high-R isotropic isoferroplatinum cementing dark-gray cumulate chromite grains',
      '在人类认识铂族金属之初，乌拉尔山溪里的银白重砂曾被沙皇铸成独一无二的铂币。', 'Washed from concentrically zoned dunite cores, my heavy silver-white grains once minted imperial coins.'),
    sp('urals_demantoid', '12', 'mineral', 'R', 'amber_forest', 'octa_gem', ['#16a34a','#86efac','#052e16','#fef08a'], 'rutile_red', ['#052e16','#22c55e','#bbf7d0','#fde047'],
      '乌拉尔“马尾状包体”翠榴石与孔雀石', 'Urals Horsetail Demantoid & Malachite', '蛇纹岩裂隙钙铁榴石宝石与次生铜带', 'Serpentinite Gem Garnet', 'Ca₃Fe₂(SiO₄)₃:Cr + Chrysotile Horsetails', [280, 320], [74, 62, 62, 97, 82, 80], ['internalGlow'],
      '高色散(0.057，超越钻石!)钙铁榴石内部包裹放射状金黄色纤蛇纹石“马尾”纤维束', 'Diamond-exceeding dispersion andradite containing diagnostic radiating chrysotile "horsetail" fibers',
      '火彩比钻石更炽烈，腹中一束金色马尾丝便是乌拉尔山脉的防伪签名。', 'Brighter fire than diamond, signed inside with a golden spray of serpentinite horsetail threads.'),

    // 13 Central Asia
    sp('muruntau_gold', '13', 'ore', 'SSR', 'desert_strata', 'gold_vein', ['#ca8a04','#fef08a','#292524','#94a3b8'], 'gold_fracture', ['#1c1917','#e2e8f0','#facc15','#38bdf8'],
      '乌兹别克穆龙套巨型剪切带毒砂明金脉', 'Muruntau Giant Shear-Zone Gold Vein', '全球最大露天造山型黑色页岩金矿', 'Supergiant Orogenic Gold', 'Au + FeAsS + Scheelite + Carbonaceous Slate', [285, 290], [70, 78, 64, 90, 98, 96], ['anisotropy','stockwork'],
      '黑色含碳粉砂岩石英脉内，菱形强非均质毒砂与白钨矿共生，微裂隙满填亮金黄自然金', 'Rhombic strongly anisotropic arsenopyrite & scheelite cut by bright native gold veinlets',
      '克孜勒库姆荒漠深处四公里长的巨坑，装下了超过五千吨造山运动馈赠的纯金。', 'Carved into the Kyzylkum desert, my shear-zone stockworks hold over five thousand tons of gold.'),
    sp('kazakh_uranium', '13', 'ore', 'R', 'desert_strata', 'layered_sed', ['#475569','#fde047','#0f172a','#22c55e'], 'pitchblende_botry', ['#18181b','#52525b','#a1a1aa','#4ade80'],
      '哈萨克楚—萨雷苏卷状前锋砂岩铀矿', 'Chu–Sarysu Roll-Front Sandstone U', '层间氧化带新月形砂岩铀矿模式', 'Roll-Front Sandstone Uranium', 'UO₂ (Pitchblende) + USiO₄ + Pyrite', [5, 25], [44, 28, 22, 54, 88, 88], ['supergene','criticalMetal'],
      '含氧地下水前锋遇有机质还原，在石英砂粒表面沉淀低反射深灰胶状沥青铀矿与铀石薄膜', 'Crescent redox roll-front coating detrital quartz grains with colloform pitchblende & coffinite',
      '含氧潜流在砂岩层里画出一弯新月，不挖一座矿井也能用原地浸出唤醒核能。', 'A crescent redox front painted inside permeable sandstone—powering clean reactors via in-situ recovery.'),

    // 14 Zagros-Oman
    sp('semail_ophiolite', '14', 'tectonic', 'R', 'mountain_orogeny', 'komatiite_spinifex', ['#3f6212','#84cc16','#1a2e05','#38bdf8'], 'granoblastic_120', ['#1a2e05','#4d7c0f','#a3e635','#f97316'],
      '阿曼塞迈尔完整仰冲大洋岩石圈剖面', 'Oman Semail Obducted Ophiolite', '全球最完整露头古洋壳—莫霍面剖面', 'Obducted Oceanic Moho Suite', 'Harzburgite → Gabbro → Sheeted Dykes → Pillow Lava', [94, 96], [80, 90, 42, 70, 78, 99], ['uhpMemory','cumulate'],
      '无需钻穿海底，在沙漠峡谷即可一步跨过壳幔边界(古莫霍面)，镜下见蛇纹石网格交代橄榄石', 'Mesh-textured lizardite replacing mantle olivine right across an exposed subaerial paleo-Moho',
      '别人钻探莫霍面要穿过七公里深海，而在阿曼群山，你抬脚就能一步跨进古地幔。', 'Elsewhere the Moho hides kilometers beneath the sea; in Oman you can walk right across it.'),
    sp('sar_cheshmeh_cu', '14', 'ore', 'N', 'desert_strata', 'porphyry_stockwork', ['#9a3412','#fbbf24','#431407','#2dd4bf'], 'covellite_rim', ['#1c1917','#eab308','#60a5fa','#2dd4bf'],
      '伊朗萨尔切什梅特提斯弧斑岩铜钼矿', 'Sar Cheshmeh Tethyan Porphyry Cu-Mo', '扎格罗斯—乌尔米耶主碰撞期斑岩矿', 'Tethyan Arc Porphyry Cu-Mo', 'CuFeS₂ + Cu₂S + MoS₂ + Sericite', [11, 13], [60, 65, 18, 68, 72, 80], ['stockwork','supergene'],
      '强烈绢英岩化花岗闪长斑岩中发育黄铜矿-辉钼矿细脉及厚层表生辉铜矿次生富集毯', 'Intense phyllic alteration overprinting potassic core with thick supergene chalcocite blanket',
      '特提斯洋闭合前的炽热余晖，在波斯高原凝成绵延千里的斑岩铜珠链。', 'The closing Neo-Tethys strung a necklace of giant porphyry copper deposits across the Iranian plateau.'),

    // 15 Fennoscandian Shield
    sp('kiruna_ioa', '15', 'ore', 'R', 'snowball_ice', 'magmatic_sulfide', ['#334155','#e2e8f0','#0f172a','#34d399'], 'martite_111', ['#0f172a','#64748b','#f1f5f9','#34d399'],
      '瑞典基律纳磁铁矿—氟磷灰石矿石', 'Kiruna Magnetite–Apatite IOA Ore', '全球铁氧化物—磷灰石(IOA)模式产地', 'Kiruna-Type IOA Iron', 'Fe₃O₄ + Ca₅(PO₄)₃F + Actinolite', [1880, 1890], [76, 74, 88, 68, 86, 93], ['cumulate'],
      '致密均质磁铁矿与洁白六方柱状氟磷灰石呈流动条带与树枝状嵌晶共生结构', 'Flow-banded isotropic magnetite intergrown with hexagonal fluorapatite & actinolite needles',
      '北极圈内的百岁地下铁城——为了让路给我脚下延伸的巨厚铁矿体，整座城市都在搬家。', 'So vast is my inclined iron-apatite sheet above the Arctic Circle that the entire town moved aside for me.'),
    sp('kola_loparite', '15', 'mineral', 'SR', 'snowball_ice', 'octa_gem', ['#9f1239','#fb7185','#4c0519','#38bdf8'], 'rutile_red', ['#1e1b4b','#881337','#fda4af','#38bdf8'],
      '科拉半岛希比内霞石正长岩异性石与铌矿', 'Kola Khibiny Eudialyte & Loparite', '全球最大过碱性环状杂岩关键金属矿', 'Peralkaline Nepheline Syenite REE-Nb', 'Na₁₅Ca₆Fe₃Zr₃Si₂₆O₇₂ + (Ce,Na,Ca)(Ti,Nb)O₃', [360, 380], [68, 80, 65, 92, 90, 95], ['criticalMetal','internalGlow'],
      '铈铌钙钛矿呈特征穿插立方八面体双晶，灰白带紫调伴红褐内反射，与樱桃红异性石共生', 'Penetration-twinned loparite cubes with red-brown glow beside cherry-red eudialyte',
      '在12262米科拉超深钻身旁，我把锆、铌、稀土与磷灰石织进了极地碱性岩环。', 'Beside the 12-km Kola Superdeep Borehole, peralkaline rings packed Zr, Nb, and REE into crimson gems.'),

    // 16 Alpine-Carpathian-Balkan
    sp('bor_enargite', '16', 'ore', 'R', 'mountain_orogeny', 'porphyry_stockwork', ['#581c87','#c084fc','#1e1b4b','#f97316'], 'covellite_rim', ['#1e1b4b','#a855f7','#f97316','#38bdf8'],
      '塞尔维亚博尔—蒂莫克多孔硅岩硫砷铜矿', 'Bor–Timok Vuggy Silica Enargite', '特提斯弧高硫化浅成低温—斑岩铜金系统', 'High-Sulfidation Cu-Au', 'Cu₃AsS₄ + CuS + Au + Alunite', [84, 89], [64, 52, 38, 86, 86, 88], ['anisotropy','stockwork'],
      '强酸性流体淋滤残余多孔石英岩中，粉紫灰硫砷铜矿绽放艳丽绿—紫—橙红强非均质色', 'Vuggy residual silica filled by pinkish-gray enargite with vivid green-violet-orange anisotropism',
      'pH小于1的极端强酸火山蒸汽把岩石啃成蜂窝，再灌满高品位铜与黄金。', 'Ultra-acidic volcanic vapors dissolved host rock into swiss-cheese silica and packed it with copper and gold.'),
    sp('alpine_blueschist', '16', 'rock', 'N', 'mountain_orogeny', 'eclogite_uhp', ['#1d4ed8','#93c5fd','#172554','#f43f5e'], 'rutile_red', ['#172554','#60a5fa','#cbd5e1','#f43f5e'],
      '西阿尔卑斯推覆体石榴蓝闪石片岩', 'Western Alps Garnet Blueschist', '冷洋壳俯冲高压低温变质标志岩', 'HP-LT Subduction Blueschist', 'Glaucophane + Lawsonite + Garnet + Rutile', [38, 55], [74, 86, 32, 80, 56, 90], ['uhpMemory','birefringence'],
      '定向排列天蓝色蓝闪石柱晶包裹自形石榴石与金红石，标定俯冲带低热梯度冷俯冲轨迹', 'Foliated sky-blue glaucophane prisms wrapping garnet porphyroblasts & rutile trails',
      '只有寒冷大洋板片快速潜入地幔，才能保留住我这一抹深邃的高压靛蓝。', 'Only cold oceanic crust diving fast can preserve my unmistakable high-pressure indigo-blue sheen.'),

    // 17 Central Europe Variscan
    sp('lubin_kupferschiefer', '17', 'ore', 'R', 'paleo_ocean', 'layered_sed', ['#1e293b','#38bdf8','#090d16','#f59e0b'], 'chalco_disease', ['#0f172a','#60a5fa','#d97706','#fde047'],
      '波兰卢宾二叠纪黑色含铜页岩(Kupferschiefer)', 'Lubin Kupferschiefer Cu-Ag Shale', '欧洲最大沉积层控铜银矿模式产地', 'Kupferschiefer SSC Cu-Ag', 'Cu₂S + Cu₅FeS₄ + Ag + Organic Shale', [254, 258], [46, 36, 60, 70, 88, 94], ['colloform','supergene'],
      '红色氧化底砂岩(Rote Fäule)之上，微米级辉铜矿-斑铜矿逐粒完美交代黑色页岩内草莓状黄铁矿', 'Micron-scale chalcocite & bornite pseudomorphing framboidal pyrite above the Rote Fäule redox front',
      '薄薄半米厚的二叠纪黑泥，像一张天然滤网截留了横跨欧洲盆地的百亿吨铜银卤水。', 'Barely half a meter thick, my organic black mud filtered an entire basin\'s copper and silver brines.'),
    sp('erzgebirge_greisen', '17', 'rock', 'N', 'crystal_cavern', 'skarn_greisen', ['#78716c','#e7e5e4','#292524','#c084fc'], 'rutile_red', ['#1c1917','#78716c','#f5f5f4','#f59e0b'],
      '厄尔士山脉锡石—铁锂云母云英岩', 'Erzgebirge Zinnwaldite–Tin Greisen', '阿格里科拉《论金属》近代矿床学摇篮', 'Classic Li-Sn-W Greisen', 'Zinnwaldite + SnO₂ + Topaz + Quartz', [315, 325], [70, 58, 66, 74, 62, 92], ['internalGlow','criticalMetal'],
      '银紫灰色铁锂云母鳞片与黄石、膝状双晶锡石共生，代表花岗岩穹隆顶部富氟气成热液蚀变', 'Twinned cassiterite with bright amber internal reflections intergrown with topaz & Li-mica',
      '五百年前阿格里科拉在我的矿坑里写下《论金属》，现代矿床学与矿物学由此启航。', 'Five centuries ago Agricola walked my shafts and wrote De Re Metallica, founding modern economic geology.'),

    // 18 Iberian Pyrite Belt & Almaden
    sp('rio_tinto_vms', '18', 'ore', 'R', 'hydrothermal_vent', 'cube_twin', ['#b45309','#fde047','#451a03','#ef4444'], 'chalco_disease', ['#1c1917','#fde047','#eab308','#ef4444'],
      '西班牙里奥廷托胶状草莓黄铁矿VMS', 'Rio Tinto Colloform Pyrite VMS', '全球最大火山块状硫化物成矿省', 'Supergiant Bimodal-Siliciclastic VMS', 'FeS₂ + CuFeS₂ + ZnS + SnO₂', [345, 355], [66, 52, 68, 80, 85, 92], ['colloform'],
      '极发育微球粒草莓状黄铁矿及同心皮壳胶状环带，酸性矿山排水将整条红河染成火星地貌', 'Abundant framboidal pyrite spheres & concentric colloform bands; Mars-analog acid river',
      '二十五亿吨海底硫化物染红了廷托河，连NASA火星探测车都来我的河畔演练寻觅生命。', 'Billions of tons of sulfide turned the Rio Tinto blood-red—Earth\'s most famous Mars analog.'),
    sp('almaden_mercury', '18', 'ore', 'SR', 'volcano_rift', 'botryoidal_ore', ['#b91c1c','#fca5a5','#290909','#e2e8f0'], 'rutile_red', ['#18181b','#e2e8f0','#ffffff','#ef4444'],
      '西班牙阿尔马登滴珠自然汞与石英岩辰砂', 'Almadén Native Mercury & Cinnabar', '占人类历史三分之一产量的超级汞矿', 'Supergiant Stratabound Mercury', 'HgS + Liquid Native Hg⁰ + Orthoquartzite', [425, 435], [48, 38, 70, 94, 94, 92], ['internalGlow'],
      '志留纪石英岩粒间孔隙充满血红内反射辰砂，新鲜断口渗出镜面极高反射率液态银白自然汞珠', 'Blood-red cinnabar cementing quartzite pores with mirror-bright liquid native mercury droplets',
      '石头里竟能直接渗出流动的银色液珠——整个人类文明三分之一的水银都曾流自我的岩层。', 'Crack me open and silver liquid beads roll out—one third of all mercury in history came from here.'),

    // 19 UK Caledonides & Cornwall
    sp('cornwall_cassiterite', '19', 'ore', 'N', 'paleo_ocean', 'porphyry_stockwork', ['#475569','#eab308','#1e293b','#2dd4bf'], 'gold_fracture', ['#1e293b','#94a3b8','#eab308','#f8fafc'],
      '英国康沃尔海底矿道锡石—黄铜矿脉', 'Cornwall Subsea Tin–Copper Lode', '岩浆热液金属垂直分带经典模式地', 'Thermal-Zoned Granite Sn-Cu Vein', 'SnO₂ + CuFeS₂ + FeAsS + Tourmaline', [275, 290], [72, 56, 62, 72, 58, 88], ['internalGlow'],
      '电气石石英脉中浅部黄铜矿向深部过渡为自形双锥锡石与菱形毒砂，奠定经典热液温度分带模型', 'Shallow chalcopyrite transitioning downward into cassiterite-arsenopyrite-tourmaline lodes',
      '矿工顺着我的矿脉一路挖进大西洋海底，听着头顶海浪滚石声敲下了热液分带定律。', 'Miners followed my lodes beneath the roaring Atlantic floor and discovered hydrothermal zoning.'),
    sp('siccar_unconformity', '19', 'tectonic', 'R', 'paleo_ocean', 'layered_sed', ['#b45309','#cbd5e1','#451a03','#60a5fa'], 'granoblastic_120', ['#292524','#78716c','#d97706','#e2e8f0'],
      '苏格兰西卡角赫顿角度不整合岩板', 'Siccar Point Hutton\'s Unconformity', '发现“深时(Deep Time)”的现代地质学圣地', 'Birthplace of Deep Time', 'Vertical Silurian Greywacke / Gently Dipping Devonian Red Sandstone', [370, 435], [68, 44, 70, 66, 78, 100], ['isotopeClock'],
      '直立志留纪浊积硬砂岩顶面被缓倾泥盆纪老红砂岩截切，记录造山、剥蚀与再沉积的亿年轮回', 'Truncated vertical Silurian greywacke overlain by gently dipping Devonian Old Red Sandstone',
      '1788年赫顿凝视着我交错的岩层感叹：“既看不见开端的痕迹，也望不到终点的前景。”', 'Gazing upon my truncated strata in 1788, James Hutton realized Earth had "no vestige of a beginning."'),

    // 20 Iceland & Mid-Atlantic Ridge
    sp('iceland_spar', '20', 'mineral', 'N', 'snowball_ice', 'cube_twin', ['#e0f2fe','#ffffff','#64748b','#38bdf8'], 'granoblastic_120', ['#0f172a','#cbd5e1','#ffffff','#7dd3fc'],
      '冰岛赫尔古斯塔济玄武岩晶洞冰洲石', 'Helgustaðir Optical Iceland Spar', '双折射与尼科尔偏光棱镜光学之母', 'Optical Double-Refraction Calcite', 'Pure Optical CaCO₃ · Trigonal Rhombohedron', [5, 12], [34, 26, 16, 92, 56, 90], ['birefringence'],
      '完全透明菱面体方解石具极强双折射率(Δn=0.172)，正是制造第一台偏光显微镜尼科尔棱镜的原石', 'Extreme birefringence (0.172) that enabled Nicol prisms for the very first polarizing microscopes',
      '没有我把一束光劈成两束偏振光，地质学家就造不出偏光显微镜来看清万千矿物。', 'Without my crystal splitting light in two, petrologists would never have built the polarizing microscope.'),
    sp('tag_black_smoker', '20', 'ore', 'SR', 'hydrothermal_vent', 'black_smoker', ['#1e293b','#f59e0b','#020617','#38bdf8'], 'chalco_disease', ['#090d16','#eab308','#cbd5e1','#38bdf8'],
      '大西洋中脊TAG热液丘黑烟囱硫化物壁', 'Mid-Atlantic TAG Black Smoker Chimney', '3600米深海慢速扩张脊现代VMS矿丘', 'Modern Seafloor Massive Sulfide', 'CuFeS₂ + FeS₂ + FeS₂(Marcasite) + CaSO₄', [0.001, 0.05], [52, 76, 8, 84, 86, 96], ['colloform','anisotropy'],
      '360°C喷口内壁结满粗粒亮黄铜矿，外壁急冷沉淀胶状黄铁矿与强蓝黄非均质矛状白铁矿', '360°C orifice lined by coarse chalcopyrite grading outward into colloform pyrite & spear marcasite',
      '三千六百米漆黑海底喷涌着360度滚烫黑烟，古代VMS大矿床当年就是这样长大的。', 'Spewing 360°C black smoke in abyssal darkness—a living time machine showing how ancient VMS deposits grew.'),

    // 21 Kaapvaal Craton (South Africa)
    sp('bushveld_merensky', '21', 'ore', 'UR', 'deep_mantle', 'magmatic_sulfide', ['#3f3f46','#fde047','#09090b','#38bdf8'], 'flame_exsolution', ['#09090b','#52525b','#facc15','#ffffff'],
      '布什维尔德梅伦斯基矿层铬铁—铂族矿石', 'Bushveld Merensky Reef PGE-Cr Ore', '垄断全球75%铂储量的第一层状岩浆杂岩', 'Giant Layered Mafic-Ultramafic PGE', 'FeCr₂O₄ + PtS (Cooperite) + PtAs₂ + Pyrrhotite', [2054, 2056], [84, 90, 90, 92, 100, 100], ['cumulate','exsolution','criticalMetal'],
      '毫米级铬铁矿薄层之上，伟晶辉石苏长岩间闪烁着亮白硫铂矿、砷铂矿与火焰状镍黄铁矿', 'Chromitite stringers hosting high-R white cooperite, braggite & flame pentlandite blebs',
      '横跨四百公里的地下岩浆千层糕，全人类四分之三的铂金都安静躺在我薄薄一层礁脉里。', 'A 400-km subterranean magma layer-cake holding three quarters of all platinum on planet Earth.'),
    sp('witwatersrand_banket', '21', 'ore', 'SSR', 'desert_strata', 'gold_vein', ['#78716c','#facc15','#292524','#4ade80'], 'gold_fracture', ['#1c1917','#d6d3d1','#facc15','#4ade80'],
      '威特沃特斯兰德含金铀石英卵石砾岩', 'Witwatersrand Au-U Quartz-Pebble Banket', '贡献人类史40%黄金的太古宙古砾岩盆地', 'Archean Paleo-Placer Au-U', 'Au + Rounded FeS₂ + Detrital UO₂ + Pyrobitumen', [2850, 2970], [82, 58, 93, 86, 99, 99], ['isotopeClock','criticalMetal'],
      '河床搬运磨圆的碎屑状黄铁矿与晶质铀矿颗粒(无氧大气铁证!)与有机碳质层共同富集微细明金', 'Water-worn rounded detrital pyrite & uraninite pebbles proving an anoxic 2.9 Ga atmosphere, rich in gold',
      '磨圆的黄铁矿鹅卵石证明当年天空还没有氧气，而我脚下的古河床流淌着半部人类黄金史。', 'My water-rounded pyrite pebbles prove the Archean sky lacked oxygen—while yielding 40% of all gold ever mined.'),

    // 22 Zimbabwe & Namibia
    sp('rossing_alaskite', '22', 'ore', 'R', 'desert_strata', 'skarn_greisen', ['#e7e5e4','#facc15','#44403c','#22c55e'], 'pitchblende_botry', ['#1c1917','#78716c','#d6d3d1','#22c55e'],
      '纳米比亚罗辛烟晶白岗岩晶质铀矿', 'Rössing Smoky-Quartz Alaskite Uranium', '全球最大花岗岩浆型原生铀矿床', 'Anatectic Alaskite Uranium', 'UO₂ (Uraninite) + Betafite + Smoky Quartz', [505, 512], [72, 68, 74, 64, 86, 88], ['isotopeClock','criticalMetal'],
      '天然放射性将伴生石英熏成墨黑烟晶；镜下微细等轴晶质铀矿颗粒周围环绕清晰放射性显微裂纹晕', 'Radiation-darkened smoky quartz surrounding fine isometric uraninite grains with radial micro-cracks',
      '五亿年的微弱辐射把我身边的透明石英慢慢熏成了深邃墨烟色。', 'Five hundred million years of quiet alpha-decay smoked every quartz crystal around me jet-black.'),
    sp('tsumeb_dioptase', '22', 'mineral', 'SR', 'crystal_cavern', 'hex_prism', ['#047857','#34d399','#022c22','#f472b6'], 'covellite_rim', ['#18181b','#d8b4fe','#f472b6','#34d399'],
      '纳米比亚楚梅布翠铜矿与硫锗铜矿晶簇', 'Tsumeb Emerald Dioptase & Germanite', '孕育300余种矿物的“世界矿物学天堂”', 'Karst-Pipe Polymetallic Cu-Pb-Ge', 'CuSiO₃·H₂O + Cu₁₃Fe₂Ge₂S₁₆ + Cerussite', [530, 580], [54, 50, 75, 99, 92, 94], ['criticalMetal'],
      '深部原生矿石见罕见粉紫灰色均质硫锗铜矿(Germanite)与黝铜矿连生；氧化带晶洞盛产浓绿翠铜矿', 'Rare pinkish-violet isotropic germanite in hypogene ore capped by vivid emerald-green dioptase vugs',
      '一根垂直深入白云岩千米的岩溶矿筒，开出了三百多种令全球博物馆痴迷的奇珍异晶。', 'One deep dolostone karst pipe that blossomed into over three hundred extraordinary mineral species.'),

    // 23 Central African Copperbelt
    sp('katanga_carrollite', '23', 'ore', 'SR', 'desert_strata', 'octa_gem', ['#059669','#e2e8f0','#064e3b','#38bdf8'], 'granoblastic_120', ['#064e3b','#34d399','#f8fafc','#93c5fd'],
      '加丹加镜面八面体硫铜钴矿与丝绒孔雀石', 'Katanga Carrollite & Velvet Malachite', '供应全球70%钴的层控铜钴成矿省', 'Stratiform Sediment-Hosted Cu-Co', 'CuCo₂S₄ + Cu₂CO₃(OH)₂ + Dolomite', [730, 800], [60, 46, 78, 96, 95, 92], ['supergene','criticalMetal'],
      '硫铜钴矿反光镜下呈极高反射率奶油白色、高硬度、均质完整八面体自形晶，表生氧化披覆丝绒孔雀石', 'Creamy-white high-R isotropic euhedral carrollite octahedra draped in fibrous velvet malachite',
      '翠绿丝绒孔雀石上镶嵌着银白金属八面体——全球每一块动力电池都在寻找我的踪迹。', 'Silver-white cobalt octahedra nestled on emerald velvet malachite—powering the electric era.'),
    sp('kamoa_chalcocite', '23', 'ore', 'R', 'paleo_ocean', 'layered_sed', ['#334155','#60a5fa','#0f172a','#34d399'], 'chalco_disease', ['#0f172a','#93c5fd','#f472b6','#34d399'],
      '卡莫阿—卡库拉超高品位层控辉铜矿页岩', 'Kamoa–Kakula High-Grade Chalcocite', '新元古代冰碛岩顶面还原障超级富铜矿', 'Supergiant High-Grade SSC Copper', 'Cu₂S + Cu₅FeS₄ + Diamictite Siltstone', [710, 750], [50, 44, 77, 74, 92, 90], ['colloform'],
      '成岩期黄铁矿被富铜盆地卤水彻底交代为致密灰蓝白辉铜矿与紫蓝斑铜矿，垂向铜矿物分带极清晰', 'Clean vertical zonation from pyrite → chalcopyrite → bornite → massive bluish-white chalcocite',
      '雪球地球冰川泥砾之上的还原薄层，酿出了本世纪发现的最高品位超级层控铜矿。', 'Right above Neoproterozoic glacial diamictites sits the richest stratiform copper discovery of our century.'),

    // 24 East African Rift & Red Sea
    sp('lengai_carbonatite', '24', 'rock', 'SR', 'volcano_rift', 'komatiite_spinifex', ['#27272a','#f5f5f4','#09090b','#38bdf8'], 'granoblastic_120', ['#09090b','#52525b','#f8fafc','#38bdf8'],
      '伦盖伊火山现生500℃黑色钠碳酸岩熔岩', 'Ol Doinyo Lengai Natrocarbonatite Lava', '地球唯一正在喷发的低温碳酸岩活火山', 'Active Natrocarbonatite Volcano', 'Na₂Ca(CO₃)₂ (Nyerereite) + Gregoryite', [0.001, 0.01], [30, 68, 5, 86, 94, 98], ['criticalMetal'],
      '仅500–590°C喷出的漆黑稀薄碳酸盐熔岩，接触潮湿空气数小时即风化水化为纯白雪霜状碳酸盐', 'Jet-black ultra-fluid carbonate lava erupted at just 540°C that turns snow-white in humid air',
      '谁说岩浆一定是通红的硅酸盐？我在东非裂谷流淌着540℃的黑墨水，隔天就化作白霜。', 'Erupted jet-black at barely 540°C and Fluid as water, I turn snow-white overnight under the rift sky.'),
    sp('merelani_tanzanite', '24', 'mineral', 'SR', 'mountain_orogeny', 'hex_prism', ['#3730a3','#818cf8','#1e1b4b','#c084fc'], 'rutile_red', ['#1e1b4b','#6366f1','#c084fc','#f472b6'],
      '乞力马扎罗麓梅雷拉尼三色性坦桑石', 'Merelani Trichroic Blue-Violet Tanzanite', '唯一产地！含钒石墨片麻岩宝石矿床', 'Graphitic Gneiss V-Zoisite Gem', 'Ca₂Al₃(SiO₄)₃(OH):V³⁺ + Graphite', [580, 590], [68, 66, 76, 99, 94, 86], ['birefringence'],
      '伴生弯曲强双反射鳞片石墨与黄铁矿；钒黝帘石沿三个结晶轴分别呈现蓝宝石蓝、紫罗兰与酒红色', 'Hosted in graphitic gneiss; exhibits dramatic sapphire-blue, violet, and burgundy trichroism',
      '全世界只有乞力马扎罗山脚下几平方公里的褶皱带，能转动出我蓝紫交织的三色星光。', 'Found in just one tiny strip beneath Kilimanjaro—turning sapphire, violet, and wine-red as you tilt me.'),

    // 25 West Africa & Guinea
    sp('obuasi_gold', '25', 'ore', 'R', 'amber_forest', 'gold_vein', ['#44403c','#facc15','#1c1917','#a8a29e'], 'gold_fracture', ['#18181b','#cbd5e1','#facc15','#38bdf8'],
      '加纳奥布阿西石墨剪切带毒砂—明金石英脉', 'Obuasi Graphitic Shear Gold-Arsenopyrite', '西非比利米安绿岩带双模式世界级金矿', 'Birimian Orogenic Gold', 'Au + Acicular FeAsS + Carbonaceous Shear Quartz', [2090, 2110], [72, 74, 90, 84, 88, 88], ['anisotropy','refractoryAu'],
      '烟灰色糜棱石英脉兼具两期金：碳质带针状强非均质毒砂晶格金 + 石英裂隙粗粒亮黄可见明金', 'Dual mineralization: refractory gold in acicular arsenopyrite needles plus coarse visible gold in smoky quartz',
      '黄金海岸的名字正因我而来——针状毒砂藏暗金，烟灰石英闪明金。', 'I gave Ghana the name Gold Coast—hiding invisible gold in arsenopyrite needles and bright gold in quartz.'),
    sp('guinea_bauxite', '25', 'ore', 'N', 'amber_forest', 'botryoidal_ore', ['#b45309','#fca5a5','#451a03','#fde68a'], 'pitchblende_botry', ['#451a03','#b45309','#fed7aa','#facc15'],
      '几内亚热带风化壳豆鲕状红土铝土矿', 'Guinea Pisolitic Laterite Bauxite', '世界第一铝土矿储量国表生淋滤高原矿', 'Tropical Lateritic Bauxite', 'Al(OH)₃ (Gibbsite) + AlO(OH) + Fe₂O₃', [2, 35], [40, 10, 24, 52, 72, 78], ['supergene'],
      '典型红土豆鲕结构(Pisolitic)：赤铁矿-针铁矿与隐晶三水铝石组成毫米级同心胶状鲕粒', 'Concentric red-ochre pisolites of cryptocrystalline gibbsite, boehmite, and goethite-hematite',
      '千万年赤道暴雨冲走了硅与钠，把整片高原浓缩成银色飞机腾空所需的铝脊梁。', 'Millions of years of tropical monsoons leached away silica, leaving behind the aluminum wings of aviation.'),

    // 26 Morocco & Nubian Shield
    sp('bou_azzer_cobalt', '26', 'ore', 'R', 'desert_strata', 'cube_twin', ['#db2777','#f9a8d4','#500724','#e2e8f0'], 'granoblastic_120', ['#18181b','#e2e8f0','#ffffff','#f472b6'],
      '摩洛哥布阿泽尔砷钴矿与艳粉钴华晶簇', 'Bou Azzer Skutterudite & Pink Erythrite', '泛非蛇绿岩缝合带罕见富钴砷化物脉', 'Ophiolite-Hosted Co-Ni-As-Au Vein', '(Co,Ni)As₃ + Co₃(AsO₄)₂·8H₂O', [300, 340], [64, 58, 66, 94, 86, 88], ['criticalMetal','supergene'],
      '原生砷钴矿反光镜下呈极亮锡白色(R≈55%)均质自形立方-八面体环带晶，表生氧化绽放放射状桃红钴华', 'Tin-white high-R zoned cubic skutterudite crystals crowned by radiating magenta erythrite needles',
      '古蛇绿岩缝合线上的银白立方体，一旦呼吸到空气与雨水便开出桃红色的钴华之花。', 'Tin-white cobalt cubes along an ancient ophiolite suture that bloom bright magenta in desert air.'),

    // 27 Canadian Shield
    sp('sudbury_shatter', '27', 'tectonic', 'SSR', 'impact_crater', 'impact_shatter', ['#52525b','#fbbf24','#18181b','#f97316'], 'flame_exsolution', ['#18181b','#d97706','#fef08a','#fb923c'],
      '萨德伯里18.5亿年撞击震裂锥与镍铜铂矿', 'Sudbury Shatter Cone & Impact Ni-Cu-PGE', '全球唯一小行星撞击熔融地壳成矿巨盆', 'Astrobleme Impact Melt Cu-Ni-PGE', 'Fe₁₋ₓS + (Fe,Ni)₉S₈ + CuFeS₂ + Shatter Cones', [1848, 1852], [80, 88, 88, 86, 97, 100], ['shockWave','exsolution','criticalMetal'],
      '10–15 km彗星撞击融化数万立方公里地壳，硫化物熔离沉入坑底，发育火焰镍黄铁矿与120°退火三联点', 'Crustal impact melt sheet segregated basal Ni-Cu-PGE sulfides with flame exsolution & shatter cones',
      '十八亿年前一颗大彗星把加拿大地盾砸成岩浆海，顺手在坑底沉淀出世界级镍铂宝库。', 'A giant comet melted the crust 1.85 billion years ago and pooled a fortune of nickel and platinum at the crater floor.'),
    sp('athabasca_pitchblende', '27', 'ore', 'UR', 'desert_strata', 'botryoidal_ore', ['#27272a','#fde047','#09090b','#22c55e'], 'pitchblende_botry', ['#09090b','#52525b','#a1a1aa','#22c55e'],
      '阿萨巴斯卡雪茄湖20%超高品位葡萄状沥青铀矿', 'Cigar Lake Bonanza Botryoidal Pitchblende', '全球品位最高(高出均值百倍!)不整合面铀矿', 'Bonanza Unconformity Uranium', 'Massive UO₂ (15–20% U₃O₈) + Clay Halo + Ni-Co-As', [1450, 1590], [66, 56, 84, 88, 100, 99], ['colloform','isotopeClock','criticalMetal'],
      '深灰色葡萄状/肾状沥青铀矿同心球粒发育典型放射状干缩裂纹，伴生高反射红镍矿与辉砷钴矿', 'Dark-gray botryoidal pitchblende spherules with radial shrinkage cracks rimmed by nickeline',
      '品位高达百分之二十的天然核燃料团块——人类必须用冰冻帷幕与机器人才能靠近开采我。', 'Twenty percent pure uranium oxide at an ancient unconformity—so potent only robots mine my frozen orebody.'),

    // 28 Appalachians & Midcontinent MVT
    sp('viburnum_mvt', '28', 'ore', 'R', 'crystal_cavern', 'cube_twin', ['#64748b','#cbd5e1','#1e293b','#a855f7'], 'galena_pits', ['#0f172a','#e2e8f0','#f59e0b','#a855f7'],
      '密西西比河谷方铅矿—琥珀闪锌矿—紫萤石', 'Viburnum Trend MVT Galena-Sphalerite', '全球碳酸盐岩容矿MVT铅锌矿模式产地', 'Mississippi Valley-Type Pb-Zn-F', 'PbS + ZnS + CaF₂ + Saddle Dolomite', [270, 300], [48, 32, 64, 92, 82, 92], ['internalGlow','colloform'],
      '矿相学入门必看标本：方铅矿亮白均质表面布满完美正三角形黑解理孔，伴生亮琥珀内反射闪锌矿', 'Textbook bright-white isotropic galena with crisp black triangular cleavage pits & amber sphalerite',
      '阿巴拉契亚造山运动像挤压海绵一样，把成矿热卤水推过几百公里送进了我的白云岩溶洞。', 'Appalachian mountain-building squeezed warm brines hundreds of kilometers into my dolomite caverns.'),
    sp('keweenaw_copper', '28', 'mineral', 'R', 'volcano_rift', 'gold_vein', ['#c2410c','#fdba74','#431407','#2dd4bf'], 'gold_fracture', ['#1c1917','#3f3f46','#fb923c','#fed7aa'],
      '苏必利尔湖基威诺玄武岩树枝状自然铜', 'Keweenaw Dendritic Native Copper', '中元古代大陆裂谷玄武岩全球最大自然铜矿', 'Rift Basalt Native Copper', '99% Pure Metallic Cu⁰ + Epidote + Calcite', [1050, 1090], [42, 48, 80, 90, 82, 86], ['supergene'],
      '极高反射率(R≈80%橙红)纯金属铜呈优雅树枝状结晶，包裹于透明方解石或绿帘石化玄武岩气孔内', 'Ultra-high reflectance rose-pink metallic copper dendrites encased inside clear calcite amygdules',
      '不用冶炼的九九纯铜树枝——北美古印第安人七千年前就直接敲下我锻造铜器。', 'Ninety-nine percent pure metallic copper branches—hammered into tools seven thousand years before smelters.'),

    // 29 Northern Cordillera
    sp('red_dog_sedex', '29', 'ore', 'R', 'snowball_ice', 'layered_sed', ['#475569','#d97706','#0f172a','#e2e8f0'], 'chalco_disease', ['#0f172a','#78716c','#f59e0b','#f8fafc'],
      '阿拉斯加Red Dog纹层状喷流沉积闪锌矿', 'Red Dog Exhalative SEDEX Zn-Pb-Ag', '全球锌储量与品位双冠王海底喷流沉积矿', 'Supergiant SEDEX Zn-Pb-Ag', 'ZnS + PbS + BaSO₄ + Black Siliceous Shale', [335, 340], [54, 42, 68, 68, 92, 92], ['colloform'],
      '石炭纪深海裂谷缺氧泥盆中，热卤水海底喷流交代重晶石与放射虫软泥，形成韵律条带闪锌矿-草莓黄铁矿', 'Rhythmic seafloor exhalative bands of amber-brown sphalerite, galena, barite & framboidal pyrite',
      '北极苔原冻土之下，沉睡着三亿年前海底冷泉与热卤水织就的世界第一锌矿库。', 'Beneath Arctic permafrost lies the richest zinc-lead sea-floor exhalative treasure on Earth.'),
    sp('burgess_anomalocaris', '29', 'tectonic', 'SR', 'paleo_ocean', 'fossil_slab', ['#7c2d12','#fdba74','#291509','#38bdf8'], 'granoblastic_120', ['#1c1917','#57534e','#fdba74','#e2e8f0'],
      '落基山伯吉斯页岩寒武纪奇虾碳膜化石', 'Burgess Shale Cambrian Anomalocaris', '寒武纪生命大爆发软躯体特异埋藏圣地', 'Konservat-Lagerstätte Shale', 'Aluminosilicate + Carbonaceous Film · 508 Ma', [506, 510], [46, 30, 74, 84, 88, 100], ['colloform'],
      '海底细泥滑塌瞬间隔绝氧气，将无硬壳奇虾复眼、附肢与肠道压印为高反射银灰碳质—硅酸盐薄膜', 'Anoxic mudflow burial preserving soft-bodied compound eyes & appendages as silvery carbon-clay films',
      '五亿年前一场海底泥流瞬间封印了我，让人类看见地球初代霸主的完整模样。', 'One sudden Cambrian mudslide sealed my soft body intact—revealing Earth\'s very first apex predator.'),

    // 30 Western US Cordillera
    sp('carlin_jasperoid', '30', 'ore', 'SR', 'desert_strata', 'botryoidal_ore', ['#3f3f46','#facc15','#18181b','#ef4444'], 'carlin_rim', ['#18181b','#a1a1aa','#fde047','#ef4444'],
      '内华达卡林似碧玉岩不可见金黄铁矿', 'Carlin Trend Invisible-Gold Jasperoid', '颠覆全球找矿学的卡林型微细浸染金矿模式地', 'Carlin-Type Invisible Gold', 'Au⁺-Arsenian FeS₂ + Realgar + Jasperoid SiO₂', [36, 42], [74, 46, 30, 62, 94, 98], ['refractoryAu'],
      '去碳酸盐化硅质岩中，早期贫金黄铁矿核外包裹一圈微米级多孔富砷增生边，浓缩数千ppm晶格纳米金', 'Barren pyrite cores overgrown by porous arsenian pyrite rims carrying thousands of ppm invisible Au⁺',
      '淘金盘淘不出我，肉眼和普通显微镜也看不见我——直到化学分析惊醒了内华达的千吨黄金带。', 'Invisible to gold pans and optical lenses alike, my arsenian pyrite rims revolutionized modern gold exploration.'),
    sp('bingham_porphyry', '30', 'ore', 'R', 'mountain_orogeny', 'open_pit_mine', ['#b45309','#34d399','#292524','#fde047'], 'covellite_rim', ['#1c1917','#facc15','#db2777','#38bdf8'],
      '宾汉姆峡谷巨坑钾化斑岩铜金钼矿石', 'Bingham Canyon Porphyry Cu-Au-Mo Ore', '人类挖掘最大露天矿坑与斑岩蚀变分带经典', 'Classic Lowell-Guilbert Porphyry', 'Cu₅FeS₄ + CuFeS₂ + MoS₂ + Biotite-Orthoclase', [37, 39], [66, 68, 28, 80, 88, 95], ['stockwork','exsolution'],
      '核部钾硅酸盐化带中紫红斑铜矿与亮黄铜矿共生并包裹微米明金，外围依次环绕绢英岩与青磐岩带', 'Potassic core bornite-chalcopyrite-gold grading outward into classic Lowell-Guilbert alteration shells',
      '太空中宇航员肉眼可见的人造巨坑，正是斑岩铜矿同心蚀变理论诞生的摇篮。', 'My 1.2-kilometer-deep amphitheater is visible from orbit—and inspired the classic porphyry alteration model.'),

    // 31 Mexico & Yucatan
    sp('chicxulub_kp', '31', 'tectonic', 'UR', 'impact_crater', 'impact_shatter', ['#ea580c','#fde047','#1c0f24','#ffffff'], 'granoblastic_120', ['#18181b','#78716c','#fde047','#f97316'],
      '尤卡坦希克苏鲁伯K-Pg铱异常冲击角砾岩', 'Chicxulub K–Pg Iridium Impact Breccia', '6600万年前终结恐龙王朝的行星撞击界线', 'K–Pg Mass Extinction Impactite', 'Shocked Quartz (PDFs) + Impact Melt + Ir Layer', [66.0, 66.05], [82, 86, 40, 96, 100, 100], ['shockWave','isotopeClock'],
      '石英晶粒内部发育多组交叉面状变形页理(PDFs)，伴生冲击熔融玻璃球粒与富铱镍铁尖晶石微粒', 'Intersecting planar deformation features (PDFs) in shocked quartz with impact spherules & Ni-rich spinels',
      '十公里直径小行星以秒速二十公里撞进浅海，用一道薄薄的铱粘土线改写了哺乳动物的命运。', 'A 10-km asteroid at 20 km/s drew one thin iridium line around the globe and handed mammals the crown.'),
    sp('fresnillo_ruby_silver', '31', 'mineral', 'SR', 'crystal_cavern', 'hex_prism', ['#991b1b','#cbd5e1','#290909','#f43f5e'], 'rutile_red', ['#0f172a','#94a3b8','#e2e8f0','#e11d48'],
      '墨西哥弗雷斯尼约深红银矿(红宝石银)晶簇', 'Fresnillo Pyrargyrite (Ruby Silver) Vein', '全球第一产银国浅成低温热液银脉王冠', 'Intermediate-Sulfidation Ag-Au Vein', 'Ag₃SbS₃ (Pyrargyrite) + Ag₂S + Calcite', [28, 33], [36, 42, 26, 97, 92, 90], ['internalGlow','anisotropy'],
      '深红银矿反光镜下呈蓝灰色带明显双反射，正交偏光下绽放惊艳红宝石般深血红色内反射，共生辉银矿', 'Bluish-gray in PPL with blazing ruby-red internal reflections in XPL, intergrown with acanthite',
      '矿工提灯照进银脉晶洞的那一刻，漆黑银石忽然像红宝石一样通体透亮。', 'Hold a miner\'s lamp to my dark metallic prisms and they blaze crimson like royal rubies.'),

    // 32 Northern Andes
    sp('muzo_trapiche', '32', 'mineral', 'SSR', 'amber_forest', 'hex_prism', ['#059669','#4ade80','#022c22','#18181b'], 'granoblastic_120', ['#022c22','#10b981','#4ade80','#facc15'],
      '哥伦比亚穆佐黑色页岩六射达碧兹祖母绿', 'Muzo Black-Shale Trapiche Emerald', '非岩浆成因！沉积盆地热卤水TSR奇珍', 'Sedimentary-Brine TSR Emerald', 'Be₃Al₂Si₆O₁₈:Cr,V + Carbonaceous Spokes + FeS₂', [32, 38], [84, 52, 28, 100, 98, 95], ['birefringence','colloform'],
      '唯一不靠花岗岩浆的祖母绿：含盐热卤水淋滤黑色页岩铍铬，自形立方黄铁矿伴六射碳质车轮包裹体', 'Formed via thermochemical sulfate reduction in black shale; six-rayed carbon spokes & cubic pyrite',
      '没有一滴岩浆帮忙，安第斯挤压的盐卤水在黑页岩里转出了六道星芒的绿宝石车轮。', 'Forged without magma—warm salty thrust brines spun a six-spoked emerald wheel inside black shale.'),
    sp('fruta_del_norte_au', '32', 'ore', 'R', 'amber_forest', 'gold_vein', ['#d97706','#fde68a','#451a03','#f472b6'], 'gold_fracture', ['#1c1917','#fbcfe8','#fde047','#ffffff'],
      '厄瓜多尔北果金矿蔷薇辉石—银金矿条带脉', 'Fruta del Norte Banded Manganoan Gold', '热带雨林盲矿上方埋藏的高品位浅成低温金矿', 'Buried Intermediate-Sulfidation Au-Ag', 'Au-Ag + Rhodochrosite + Chalcedony + Marcasite', [145, 152], [62, 42, 48, 86, 86, 86], ['colloform'],
      '粉红色锰碳酸盐与纤细玉髓胶状皮壳条带中，密集散布微细亮金黄色明金与强非均质白铁矿', 'Colloform pink manganoan carbonate & chalcedony bands dusted with fine bright gold & marcasite',
      '侏罗纪硅华帽替我在安第斯云雾雨林下隐身了一亿五千万年。', 'A Jurassic silica sinter cap hid my pink-and-gold banded veins beneath cloud forest for 150 million years.'),

    // 33 Central & Southern Andes
    sp('escondida_covellite', '33', 'ore', 'SR', 'desert_strata', 'open_pit_mine', ['#1d4ed8','#38bdf8','#172554','#f97316'], 'covellite_rim', ['#0f172a','#eab308','#2563eb','#ff5500'],
      '智利埃斯康迪达次生富集带靛蓝铜蓝矿石', 'Escondida Supergene Covellite–Chalcocite', '全球年产第一超级斑岩铜矿与阿塔卡马富集毯', 'Supergene-Enriched Porphyry Cu', 'CuS (Covellite) + Cu₂S + CuFeS₂', [33, 38], [52, 62, 28, 95, 95, 96], ['anisotropy','supergene','stockwork'],
      '矿相显微镜下最震撼的视觉奇观：靛蓝色铜蓝具极端双反射，正交偏光下瞬间爆发炽烈火橙红色非均质光！', 'Ore microscopy\'s greatest spectacle: deep-indigo covellite exploding into fiery-orange anisotropism in XPL',
      '阿塔卡马千万年的极致干旱锁住了次生富集毯，让我在正交偏光镜下燃起最绚烂的火橙色。', 'Hyper-arid Atacama preserved my supergene copper blanket—and lit ore microscopy\'s most blazing orange fire.'),
    sp('atacama_li_brine', '33', 'mineral', 'N', 'desert_strata', 'cube_twin', ['#38bdf8','#f0f9ff','#0c4a6e','#fde047'], 'granoblastic_120', ['#0c4a6e','#7dd3fc','#ffffff','#fde047'],
      '南美“锂三角”高原盐沼多边形富锂盐壳', 'Atacama–Uyuni Polygonal Li-Salar Crust', '储量占全球55%的安第斯封闭高原卤水锂库', 'Closed-Basin Salar Li-K-B Brine', 'NaCl + Li₂SO₄/LiCl Brine + Ulexite', [0.005, 0.2], [24, 15, 6, 82, 76, 88], ['criticalMetal'],
      '安第斯流纹质火山灰经地热淋滤汇入海拔3000米内流盆地，强烈日照蒸发浓缩成蜂窝状石盐-硼钠钙石壳', 'Volcanic-leached Li brines concentrated by extreme high-altitude solar evaporation beneath halite polygons',
      '白天我是映照安第斯苍穹的天空之境，盐壳之下流淌着驱动全球新能源的液态锂海。', 'By day a mirror of the Andean sky; beneath my salt polygons flows half the world\'s lithium.'),

    // 34 Brazilian Shield
    sp('carajas_specularite', '34', 'ore', 'R', 'amber_forest', 'bif_banded', ['#991b1b','#e2e8f0','#1f2937','#ef4444'], 'martite_111', ['#0f172a','#94a3b8','#f8fafc','#dc2626'],
      '巴西亚马孙卡拉雅斯极高品位镜铁矿石', 'Carajás Supergrade Specular Hematite', '铁品位高达66%免选直炼的太古宙巨型BIF', 'Archean Supergene-Hydrothermal BIF', 'Fe₂O₃ (65–67% Fe) · Martite & Specularite', [2730, 2750], [78, 56, 92, 86, 90, 92], ['anisotropy','internalGlow','supergene'],
      '针片状放射镜铁矿呈钢灰带蓝反射色，具强非均质性及深血红内反射，与假象赤铁矿交织成致密富铁矿', 'Radiating bluish-white specularite blades with strong anisotropism & deep blood-red internal reflections',
      '含铁量高达百分之六十七的金属镜面，雨林红土之下藏着无需选矿的天然纯铁脊梁。', 'Sixty-seven percent pure iron gleaming like steel mirrors beneath the Amazon canopy.'),
    sp('araxa_pyrochlore', '34', 'ore', 'SR', 'amber_forest', 'octa_gem', ['#b45309','#fde047','#451a03','#fb923c'], 'rutile_red', ['#292524','#a8a29e','#facc15','#f97316'],
      '巴西阿腊沙风化碳酸岩八面体烧绿石铌矿', 'Araxá Carbonatite Laterite Pyrochlore', '一座矿供应全世界85%铌金属的超级关键矿床', 'Lateritic Carbonatite Niobium', '(Ba,Ca)₂(Nb,Ti)₂O₆(OH,F) + Apatite + Magnetite', [85, 90], [64, 62, 40, 82, 98, 95], ['supergene','internalGlow','criticalMetal'],
      '白垩纪碳酸岩筒经百米深热带风化淋滤去碳酸盐，残余富集浅灰均质、透黄褐内反射的自形八面体烧绿石', 'Residual euhedral bariopyrochlore octahedra with amber-brown internal glow concentrated in deep laterite',
      '只需在千吨钢水里撒入几百克我的铌，摩天大楼、跨海大桥与火箭喷管便瞬间强韧百倍。', 'A pinch of my niobium strengthens bridges, pipelines, and rocket nozzles—and 85% of it comes from my single pipe.'),

    // 35 Western Australia
    sp('jack_hills_zircon', '35', 'mineral', 'UR', 'hadean_lava', 'hex_prism', ['#ea580c','#fde047','#450a0a','#fffbeb'], 'rutile_red', ['#1c0a0a','#a8a29e','#fde047','#fb923c'],
      '西澳杰克山44.04亿年冥古宙碎屑锆石', 'Jack Hills 4.404 Ga Hadean Detrital Zircon', '地球现存最古老矿物晶体与冥古宙液态水铁证', 'Oldest Terrestrial Mineral', 'ZrSiO₄ (U-Pb 4,404 ± 8 Ma, High δ¹⁸O)', [4380, 4404], [86, 78, 100, 90, 100, 100], ['isotopeClock'],
      '阴极发光(CL)与镜下呈清晰岩浆振荡环带，微米石英包体与高氧同位素证明44亿年前地球已拥有凉爽古海洋！', 'Oscillatory-zoned zircon crystal whose δ¹⁸O & U-Pb clock proved infant Earth already held cool liquid oceans',
      '我只有两根头发丝宽，却是地球留存至今最年长的长老——我见过四十四亿年前的第一场海雨。', 'No wider than two human hairs, I am Earth\'s oldest surviving witness—I watched the very first ocean rain fall.'),
    sp('kambalda_komatiite', '35', 'rock', 'SR', 'hadean_lava', 'komatiite_spinifex', ['#3f6212','#a3e635','#14261c','#fbbf24'], 'flame_exsolution', ['#14261c','#ca8a04','#fde047','#84cc16'],
      '西澳坎巴尔达鬣刺科马提岩镍硫化物矿', 'Kambalda Spinifex Komatiite Ni-Sulfide', '1600℃太古宙超镁铁熔岩河道镍矿模式产地', 'Archean Komatiite Channel Ni', 'Mg-Olivine Spinifex + (Fe,Ni)₉S₈ + Fe₁₋ₓS', [2700, 2710], [80, 92, 92, 84, 90, 96], ['exsolution','cumulate','criticalMetal'],
      '顶部发育刀片状急冷橄榄石“鬣刺结构”，古熔岩河床底部凹槽聚积块状—海绵陨铁状火焰镍黄铁矿', 'Skeletal blade-like olivine spinifex roof above basal lava-channel massive pyrrhotite-pentlandite ore',
      '1600℃稀如清水的太古宙超热岩浆奔流而过，把顶部冻成草叶鬣刺，把重镍沉入河槽。', 'Erupted at 1,600°C on a hotter young Earth, I froze olivine blades on top and pooled rich nickel below.'),

    // 36 South Australia & Broken Hill
    sp('olympic_dam_iocg', '36', 'ore', 'SSR', 'desert_strata', 'skarn_greisen', ['#991b1b','#38bdf8','#290909','#facc15'], 'pitchblende_botry', ['#1c0a0a','#94a3b8','#ec4899','#22c55e'],
      '南澳奥林匹克坝赤铁矿热液角砾岩铜铀金矿', 'Olympic Dam Hematite-Breccia Cu-U-Au-REE', '全球IOCG矿床模式产地与世界第一单体铀矿库', 'Giant Breccia IOCG-U-REE', 'Fe₂O₃ + Cu₅FeS₄ + Cu₂S + UO₂ + Au + CeFCO₃', [1588, 1592], [76, 74, 84, 88, 99, 99], ['criticalMetal','colloform'],
      '强烈赤铁矿化热液隐爆角砾基质中，紫蓝斑铜矿-辉铜矿与胶状沥青铀矿、微细自然金精密共生', 'Hydrothermal hematite breccia matrix intergrown with bornite, chalcocite, pitchblende & native gold',
      '三百米不毛沉积盖层之下盲钻命中的超级聚宝盆——集铜、金、银与全球第一单体铀储量于一身。', 'Discovered blind beneath 300 meters of barren cover—a single breccia complex holding mountains of Cu, Au, and U.'),
    sp('broken_hill_pbzn', '36', 'ore', 'R', 'mountain_orogeny', 'skarn_greisen', ['#e11d48','#cbd5e1','#3b071e','#fde047'], 'galena_pits', ['#18181b','#f1f5f9','#78350f','#fb7185'],
      '澳洲布罗肯希尔蔷薇辉石—方铅闪锌矿', 'Broken Hill Rhodonite–Galena–Marmatite', '孕育必和必拓的麻粒岩相高级变质SEDEX巨矿', 'Metamorphosed BHT Pb-Zn-Ag', 'PbS + (Zn,Fe)S + MnSiO₃ (Rhodonite) + Garnet', [1685, 1695], [68, 82, 85, 90, 88, 94], ['internalGlow'],
      '经历800°C麻粒岩相变质重结晶，铁闪锌矿与亮白三角孔方铅矿呈粗粒120°平衡三联点退火结构，伴生宝石红蔷薇辉石', 'Granulite-facies recrystallized coarse galena & dark marmatite with 120° annealed junctions & gem rhodonite',
      '海底喷流矿层被推入八百度深变质炉重炼，结晶出浓艳宝石蔷薇辉石与三亿吨银铅锌回飞镖矿体。', 'Cooked at 800°C in granulite metamorphism, my boomerang orebody paired gem rhodonite with giant Pb-Zn-Ag.'),

    // 37 Grasberg & New Caledonia
    sp('grasberg_cuau', '37', 'ore', 'SSR', 'mountain_orogeny', 'open_pit_mine', ['#eab308','#38bdf8','#3b1806','#f43f5e'], 'gold_fracture', ['#1c1917','#db2777','#facc15','#ffffff'],
      '印尼格拉斯伯格云端冰川顶斑岩铜金矿', 'Grasberg Equatorial-Glacier Porphyry Cu-Au', '全球单体黄金储量第一的超富金钾质斑岩巨矿', 'Supergiant Au-Rich Porphyry-Skarn', 'Cu₅FeS₄ + CuFeS₂ + Native Au + Magnetite', [2.8, 3.2], [68, 72, 12, 94, 99, 97], ['stockwork','exsolution'],
      '仅三百万年年轻侵入体！富钾磁铁矿-斑铜矿网脉内直接嵌布大量高成色亮黄色微米明金颗粒', 'Pliocene potassic magnetite-bornite stockwork richly studded with high-fineness bright native gold blebs',
      '赤道四千八百米雪线之巅，三百万年前刚冷却的年轻斑岩筒托起了世界第一黄金宝座。', 'Four kilometers high beside equatorial glaciers, my three-million-year-old pipe holds the richest porphyry gold on Earth.'),
    sp('new_caledonia_garnierite', '37', 'ore', 'N', 'amber_forest', 'layered_sed', ['#10b981','#a7f3d0','#064e3b','#d97706'], 'pitchblende_botry', ['#1c1917','#92400e','#34d399','#a7f3d0'],
      '新喀里多尼亚仰冲橄榄岩翠绿硅镁镍矿', 'New Caledonia Obducted Garnierite Ni-Ore', '大洋地幔仰冲推覆+热带红土风化富镍模式地', 'Saprolitic Laterite Ni-Co', '(Ni,Mg)₃Si₂O₅(OH)₄ (Garnierite) + Ni-Goethite', [5, 34], [38, 22, 26, 82, 74, 86], ['supergene','criticalMetal'],
      '仰冲方辉橄榄岩经热带淋滤，顶部褐铁矿带富钴，下部腐岩裂隙沉淀苹果翠绿色胶状硅镁镍矿脉', 'Tropical leaching of obducted mantle harzburgite precipitating vivid apple-green garnierite veins in saprolite',
      '大洋地幔推上热带海岛晒雨淋风，橄榄石里的点滴微镍便在腐岩裂缝汇成了苹果绿丝带。', 'Ocean mantle thrust onto a tropical island, where rain concentrated trace olivine nickel into apple-green ribbons.'),

    // 38 New Zealand
    sp('taupo_sinter', '38', 'ore', 'R', 'hydrothermal_vent', 'botryoidal_ore', ['#f97316','#5eead4','#431407','#fde047'], 'chalco_disease', ['#0f172a','#5eead4','#f97316','#fde047'],
      '新西兰陶波香槟池现代富金银橙色硅华', 'Taupo Champagne Pool Au-Ag Orange Sinter', '肉眼可见正在实时成矿的浅成低温热液活实验室', 'Active Geothermal Epithermal Lab', 'Opal-A Sinter + Amorphous As-Sb-S + 80 ppm Au', [0.0001, 0.01], [44, 24, 2, 92, 82, 97], ['colloform'],
      '75°C二氧化碳沸腾热泉边缘橙色胶状沉淀物含非晶质硫化砷锑，直接吸附高达80 g/t自然金与175 g/t银！', 'Active orange opaline sinter rims precipitating amorphous As-Sb sulfides enriched to 80 g/t Au & 175 g/t Ag',
      '不用推演几千万年前的古热液——站在我冒着气泡的碧绿温泉边，你正亲眼目睹金矿诞生。', 'Step up to my steaming turquoise pool and watch an epithermal gold deposit precipitating in real time.'),
    sp('alpine_pseudotachylyte', '38', 'tectonic', 'N', 'mountain_orogeny', 'impact_shatter', ['#27272a','#cbd5e1','#09090b','#38bdf8'], 'granoblastic_120', ['#09090b','#52525b','#cbd5e1','#38bdf8'],
      '新西兰阿尔卑斯断层地震摩擦熔融假玄武玻璃', 'Alpine Fault Earthquake Pseudotachylyte', '大地震断层瞬间1200℃摩擦熔融的“化石地震”', 'Fossil Earthquake Friction Melt', 'Glassy Friction Melt Vein cutting Mylonite', [0.1, 8], [72, 64, 14, 68, 62, 92], ['shockWave'],
      '糜棱岩叶理被漆黑致密玻璃质注射脉截切，内含港湾状热溶蚀石英碎斑与微晶球粒，定格8级大震滑移瞬间', 'Dark quenched friction-melt veins injecting sheared mylonite with thermally embayed quartz clasts',
      '八级大地震错动的那一秒，剧烈摩擦把岩石瞬间烧化成了漆黑玻璃——我是凝固的地震波。', 'In one violent second of fault slip, frictional heat melted solid rock into black glass—a fossilized earthquake.'),

    // 39 Mariana & Okinawa
    sp('mariana_boninite', '39', 'rock', 'R', 'paleo_ocean', 'komatiite_spinifex', ['#0f766e','#5eead4','#042f2e','#38bdf8'], 'granoblastic_120', ['#042f2e','#115e59','#5eead4','#f8fafc'],
      '马里亚纳海沟前弧俯冲启动高镁玻安岩', 'Mariana Forearc Subduction-Init Boninite', '大洋俯冲带诞生第一缕岩浆的独特指纹岩石', 'Subduction-Initiation Boninite', 'Clinoenstatite + Bronzite + Glass (Plag-Free!)', [48, 52], [74, 90, 34, 72, 84, 96], ['uhpMemory'],
      '无斜长石！玻璃质基质中游弋着骸晶状斜顽火辉石与古铜辉石斑晶，记录洋壳俯冲初始52 Ma含水浅地幔熔融', 'Plagioclase-free volcanic glass packed with feathery clinoenstatite phenocrysts from wet forearc mantle',
      '每当地球新撕开一条俯冲海沟，地幔流出的第一滴初生岩浆一定会凝成我的模样。', 'Whenever a new subduction trench is born on Earth, my plagioclase-free high-Mg glass is its very first magma.'),
    sp('okinawa_chimney', '39', 'ore', 'SR', 'hydrothermal_vent', 'black_smoker', ['#334155','#f472b6','#090d16','#fde047'], 'galena_pits', ['#090d16','#e2e8f0','#f59e0b','#f472b6'],
      '冲绳海槽伊是名海穴富银现代黑矿烟囱', 'Okinawa Trough Ag-Rich Sulfide Chimney', '陆缘初始弧后裂谷正在生长的现代海底黑矿', 'Modern Back-Arc Kuroko SMS', 'ZnS + PbS + Ag-Tetrahedrite + BaSO₄', [0.001, 0.02], [50, 68, 4, 88, 90, 95], ['colloform','internalGlow'],
      '重晶石-硬石膏外壁内包裹树枝状方铅矿(黑三角孔)、琥珀内反射闪锌矿与高银黝铜矿环带', 'Dendritic galena, amber-glowing sphalerite & Ag-tetrahedrite concentrically zoned inside barite walls',
      '一千五百万年前日本黑矿在海底如何喷涌，今天的我就在冲绳海槽一模一样地现场重演。', 'I am the living twin of Miocene Kuroko deposits, growing chimney by chimney on the rifting Okinawa seafloor.'),

    // 40 East Pacific Rise & CCZ
    sp('ccz_mn_nodule', '40', 'ore', 'SR', 'paleo_ocean', 'botryoidal_ore', ['#1e293b','#60a5fa','#020617','#34d399'], 'pitchblende_botry', ['#020617','#334155','#94a3b8','#38bdf8'],
      '东太平洋CCZ五千米深海多金属锰结核', 'CCZ Abyssal Polymetallic Mn-Ni-Co Nodule', '百万年仅长几毫米、金属储量超陆地的深海黑金', 'Hydrogenetic-Diagenetic Abyssal Nodule', 'Vernadite (δ-MnO₂) + Todorokite + Ni-Cu-Co-REE', [1, 15], [36, 86, 18, 76, 94, 96], ['colloform','criticalMetal'],
      '反光镜下围绕核心鲨鱼牙碎屑呈现精美微米级树枝状—同心叠层环带(暗灰水羟锰矿与亮灰钡镁锰矿交替)', 'Tree-ring concentric & dendritic vernadite-todorokite micro-laminae nucleated around a fossil shark tooth',
      '在五千米深海平原以每百万年三毫米的耐心生长，一颗土豆大的我攒齐了镍、钴、铜与锰。', 'Growing three millimeters per million years around a deep-sea shark tooth, I quietly hoard Ni, Co, Cu, and Mn.'),
    sp('epr_pillow_vent', '40', 'rock', 'N', 'hydrothermal_vent', 'komatiite_spinifex', ['#1e293b','#38bdf8','#090d16','#fbbf24'], 'moly_flakes', ['#090d16','#94a3b8','#fde047','#38bdf8'],
      '东太平洋海隆淬冷玻璃壳枕状玄武岩与白铁矿', 'East Pacific Rise Glassy Pillow Basalt', '全球最快扩张洋中脊新生地壳与白铁矿烟囱', 'Ultra-Fast Ridge MORB & Marcasite', 'Sideromelane Glass Rim + MORB + Spear FeS₂', [0.001, 0.1], [68, 78, 4, 74, 54, 88], ['anisotropy','colloform'],
      '枕状熔岩外缘1cm黑色玄武玻璃淬冷边向内过渡为骸晶斜长石；伴生热液白铁矿具极强蓝绿—棕黄非均质矛状双晶', 'Quenched black sideromelane glass rim + hydrothermal marcasite showing vivid blue-green/yellow spear twins',
      '以每年十五厘米的速度撕裂太平洋底，我是地球此刻最新鲜出炉的海洋皮肤。', 'Spreading fifteen centimeters a year in icy abyssal water, I am planet Earth\'s freshest oceanic skin.')
  ];

  // Fast O(1) Lookup Indexes
  const SPECIMEN_BY_ID = Object.create(null);
  const SPECIMENS_BY_PROV = Object.create(null);
  SPECIMENS.forEach((s, idx) => {
    s.idx = idx;
    SPECIMEN_BY_ID[s.id] = s;
    if (!SPECIMENS_BY_PROV[s.prov]) SPECIMENS_BY_PROV[s.prov] = [];
    SPECIMENS_BY_PROV[s.prov].push(s);
  });

  function getSpecimenById(id) {
    return SPECIMEN_BY_ID[id] || SPECIMENS[0];
  }

  return { TALENTS, SPECIMENS, SPECIMEN_BY_ID, SPECIMENS_BY_PROV, getSpecimenById };
})();
