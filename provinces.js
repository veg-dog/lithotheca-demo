/* ==========================================================================
   1 in 4.6 Billion v2.0 — 40 Global Provinces & Fast HD Pixel Map Engine
   Renders 320x150 (48,000 cells) 16-bit world map via Uint32Array in ~3ms!
   ========================================================================== */

window.GEO_PROVINCES = (function () {
  const MAP_COLS = 320;
  const MAP_ROWS = 150;

  // 6 Tectonic & Metallogenic Regimes
  const REGIMES = {
    craton: {
      id: 'craton', color: '#f59e0b',
      zh: '克拉通 / BIF / 岩浆矿床', en: 'Craton, BIF & Magmatic'
    },
    subduction: {
      id: 'subduction', color: '#ef4444',
      zh: '俯冲岛弧 / 斑岩 / 浅成低温', en: 'Subduction Arc, Porphyry & Epithermal'
    },
    collision: {
      id: 'collision', color: '#a855f7',
      zh: '碰撞造山 / 超高压 / 伟晶岩', en: 'Collision, UHP & Pegmatite'
    },
    rift: {
      id: 'rift', color: '#10b981',
      zh: '大陆裂谷 / LIP / IOCG', en: 'Rift, LIP & IOCG'
    },
    basin: {
      id: 'basin', color: '#14b8a6',
      zh: '沉积盆地 / 层控 / 风化壳', en: 'Basin SEDEX/MVT/SSC & Supergene'
    },
    ocean: {
      id: 'ocean', color: '#38bdf8',
      zh: '洋中脊 / 海沟 / 深海结核', en: 'Mid-Ocean Ridge, Trench & Abyssal'
    }
  };

  // ---------- 40 Mainstream Global Geological & Metallogenic Provinces ----------
  const LIST = [
    // I. China & East Asia (01-10)
    {
      id: '01', regime: 'craton', lon: 118.0, lat: 41.0,
      nameZh: '华北克拉通·鞍山/白云鄂博/胶东', nameEn: 'North China Craton (Anshan / Bayan Obo / Jiaodong)',
      tectZh: '太古宙克拉通基底 + 中元古代裂谷 + 早白垩世克拉通破坏拆离断层',
      tectEn: 'Archean Craton + Mesoproterozoic Rift + Early Cretaceous Decratonization',
      petroZh: '条带状铁建造(BIF)、碳酸岩(Carbonatite)、玲珑花岗岩与黄铁绢英岩化碎裂岩',
      petroEn: 'Banded Iron Formation, Carbonatite, Granite & Phyllic Cataclasite',
      minerZh: '磁铁矿、氟碳铈矿 Ce(CO₃)F、独居石、自然金、银金矿',
      minerEn: 'Magnetite, Bastnäsite, Monazite, Native Gold, Electrum',
      oreMicZh: '赤铁矿沿磁铁矿(111)交代成假象赤铁矿；碎裂黄铁矿微裂隙充填亮金黄自然金',
      oreMicEn: 'Martitization along magnetite (111); bright native gold filling fractured pyrite',
      depZh: '鞍山BIF铁矿 · 白云鄂博世界第一REE-Nb-Fe矿 · 胶东焦家/玲珑世界级金矿',
      depEn: 'Anshan BIF · Bayan Obo Giant REE-Nb-Fe · Jiaodong World-Class Gold'
    },
    {
      id: '02', regime: 'collision', lon: 113.5, lat: 33.0,
      nameZh: '秦岭—大别—苏鲁造山带', nameEn: 'Qinling–Dabie–Sulu Orogen (China)',
      tectZh: '三叠纪陆壳深俯冲(>100 km)超高压折返缝合带 + 燕山期后碰撞伸展',
      tectEn: 'Triassic Deep Continental UHP Subduction–Exhumation + Yanshanian Extension',
      petroZh: '含柯石英榴辉岩(Coesite Eclogite)、硬玉石英岩、斑状花岗岩与矽卡岩',
      petroEn: 'Coesite-bearing Eclogite, Jadeite Quartzite, Porphyritic Granite & Skarn',
      minerZh: '绿辉石、柯石英、金红石 TiO₂、辉钼矿 MoS₂、白钨矿',
      minerEn: 'Omphacite, Coesite, Rutile, Molybdenite, Scheelite',
      oreMicZh: '金红石强非均质伴鲜红褐内反射与聚片双晶；辉钼矿极强双反射弯曲叶片状',
      oreMicEn: 'Rutile strong anisotropism & deep red internal reflections; curved molybdenite flakes',
      depZh: '东秦岭金堆城/南泥湖世界第一斑岩-矽卡岩钼矿带 · 大别超高压金红石矿',
      depEn: 'East Qinling World #1 Porphyry-Skarn Mo Belt · Dabie UHP Rutile'
    },
    {
      id: '03', regime: 'subduction', lon: 118.0, lat: 30.2,
      nameZh: '长江中下游铁铜多金属带', nameEn: 'Middle–Lower Yangtze River Belt (China)',
      tectZh: '扬子北缘晚中生代陆内断隆裂谷与高钾钙碱性—橄榄安粗质岩浆带',
      tectEn: 'Late Mesozoic Intracontinental Rift-Uplift & High-K Magmatic Belt',
      petroZh: '花岗闪长斑岩、钙质石榴石透辉石矽卡岩、钠长石化闪长玢岩',
      petroEn: 'Granodiorite Porphyry, Calcic Garnet-Diopside Skarn, Diorite Porphyrite',
      minerZh: '黄铜矿、斑铜矿、磁铁矿、辉钼矿、硬石膏',
      minerEn: 'Chalcopyrite, Bornite, Magnetite, Molybdenite, Anhydrite',
      oreMicZh: '早期自形磁铁矿被黄铜矿-黄铁矿交代成港湾残余结构；斑岩细脉浸染网脉',
      oreMicEn: 'Early euhedral magnetite embayed by chalcopyrite; porphyry stockwork veins',
      depZh: '江西德兴亚洲最大斑岩铜矿 · 铜陵/大冶矽卡岩Cu-Fe-Au · 宁芜玢岩铁矿(IOA)',
      depEn: 'Dexing Giant Porphyry Cu · Tongling/Daye Skarn · Ningwu IOA Iron'
    },
    {
      id: '04', regime: 'collision', lon: 114.2, lat: 25.0,
      nameZh: '华南南岭钨锡铀稀土带', nameEn: 'Nanling W-Sn-U-REE Belt (South China)',
      tectZh: '燕山期古太平洋板片后撤诱发陆内伸展与高分异S/A型花岗岩群侵位',
      tectEn: 'Yanshanian Slab Rollback Intracontinental Extension & Evolved Granites',
      petroZh: '高分异黑云母花岗岩、云英岩(Greisen)、含矿石英大脉、次流纹斑岩',
      petroEn: 'Highly Fractionated Granite, Greisen, Quartz Veins, Weathered Crust',
      minerZh: '黑钨矿 (Fe,Mn)WO₄、白钨矿、锡石 SnO₂、沥青铀矿、双色萤石',
      minerEn: 'Wolframite, Scheelite, Cassiterite, Pitchblende, Bi-color Fluorite',
      oreMicZh: '黑钨矿板柱状明显双反射斜消光；锡石强黄棕内反射膝状双晶；菱形毒砂',
      oreMicEn: 'Tabular wolframite inclined extinction; twinned cassiterite amber internal glow',
      depZh: '柿竹园世界级W-Sn-Mo-Bi · 瑶岗仙/大吉山五层楼钨矿 · 相山火山铀 · 赣南离子重稀土',
      depEn: 'Shizhuyuan Giant W-Sn · Yaogangxian Quartz-Vein W · Gannan Ion-Adsorption HREE'
    },
    {
      id: '05', regime: 'rift', lon: 103.5, lat: 25.5,
      nameZh: '峨眉山LIP与滇黔桂“金三角”', nameEn: 'Emeishan LIP & Dian-Qian-Gui Belt (China)',
      tectZh: '晚二叠世地幔柱大火成岩省(260 Ma) + 右江盆地逆冲断褶带',
      tectEn: 'Late Permian Mantle Plume LIP + Youjiang Fold-Thrust Basin',
      petroZh: '溢流玄武岩、攀枝花层状含矿辉长岩、微细粒泥质灰岩/硅质岩',
      petroEn: 'Flood Basalt, Layered Gabbro, Carbonaceous Silty Limestone',
      minerZh: '钒钛磁铁矿、钛铁矿、含砷黄铁矿、锡石、雄黄、辰砂 HgS',
      minerEn: 'Titanomagnetite, Ilmenite, Arsenian Pyrite, Cassiterite, Cinnabar',
      oreMicZh: '钛铁矿沿磁铁矿(111)呈格状叶片出溶；环带含砷黄铁矿富金增生边；辰砂血红内反射',
      oreMicEn: 'Ilmenite trellis exsolution in magnetite; Au-rich arsenian pyrite rims; red cinnabar',
      depZh: '攀枝花V-Ti磁铁矿 · 云南个旧最大锡矿 · 兰坪金顶Pb-Zn · 烂泥沟卡林金 · 万山汞矿',
      depEn: 'Panzhihua V-Ti-Fe · Gejiu Giant Sn · Jinding Pb-Zn · Lannigou Carlin Au'
    },
    {
      id: '06', regime: 'collision', lon: 90.0, lat: 29.8,
      nameZh: '青藏高原·冈底斯—三江—喜马拉雅', nameEn: 'Tibetan Plateau: Gangdese & Himalaya',
      tectZh: '新特提斯洋俯冲→印欧大陆碰撞造山与后碰撞南北向裂谷伸展',
      tectEn: 'Neo-Tethyan Subduction → India-Asia Collision & N-S Rift Extension',
      petroZh: '埃达克质花岗闪长斑岩、雅江蛇绿岩纯橄岩、高喜马拉雅淡色花岗岩与伟晶岩',
      petroEn: 'Adakitic Porphyry, Ophiolitic Dunite, Himalayan Leucogranite & Pegmatite',
      minerZh: '黄铜矿、斑铜矿、辉钼矿、铬铁矿 FeCr₂O₄、锂辉石、绿柱石',
      minerEn: 'Chalcopyrite, Bornite, Molybdenite, Chromite, Spodumene, Beryl',
      oreMicZh: '斑岩中斑铜矿-黄铜矿固溶体网格出溶；豆荚铬铁矿等轴均质具典型碎裂结构',
      oreMicEn: 'Bornite-chalcopyrite exsolution; podiform chromite cataclastic texture',
      depZh: '驱龙/甲玛/玉龙碰撞斑岩Cu-Mo · 罗布莎豆荚铬铁矿 · 喜马拉雅琼嘉岗伟晶岩锂矿',
      depEn: 'Qulong/Jiama Collision Porphyry Cu · Luobusa Chromite · Himalayan Li-Pegmatite'
    },
    {
      id: '07', regime: 'rift', lon: 99.5, lat: 38.2,
      nameZh: '祁连—柴达木—金川铜镍盐湖带', nameEn: 'Qilian–Qaidam & Jinchuan (NW China)',
      tectZh: '华北西南缘新元古代裂谷 + 早古生代祁连增生弧 + 新生代高原封闭盐湖',
      tectEn: 'Neoproterozoic Rift + Early Paleozoic Qilian Arc + Cenozoic Salar Basin',
      petroZh: '金川二辉橄榄岩/纯橄岩、双峰海相火山岩、第四纪石盐-光卤石蒸发岩',
      petroEn: 'Jinchuan Lherzolite/Dunite, Bimodal Volcanics, Quaternary Evaporites',
      minerZh: '磁黄铁矿、镍黄铁矿 (Fe,Ni)₉S₈、黄铜矿、铂族矿物、光卤石、石盐',
      minerEn: 'Pyrrhotite, Pentlandite, Chalcopyrite, PGM, Carnallite, Halite',
      oreMicZh: '金川典型海绵陨铁结构（硫化物胶结橄榄石）与磁黄铁矿内火焰状镍黄铁矿出溶',
      oreMicEn: 'Classic net-textured (sideronitic) sulfides & flame pentlandite in pyrrhotite',
      depZh: '甘肃金川世界第三大岩浆Cu-Ni-PGE矿 · 白银厂VMS铜矿 · 察尔汗钾锂镁盐湖',
      depEn: 'Jinchuan World #3 Magmatic Cu-Ni-PGE · Baiyinchang VMS · Qarhan Li-K Salt Lake'
    },
    {
      id: '08', regime: 'collision', lon: 86.0, lat: 45.5,
      nameZh: '新疆天山—阿尔泰—塔里木省', nameEn: 'Altay–Tianshan–Tarim (NW China)',
      tectZh: '古亚洲洋多岛弧增生造山带与大型韧性剪切带 + 塔里木二叠纪LIP叠合盆地',
      tectEn: 'Central Asian Accretionary Orogen & Shear Zones + Tarim LIP Basin',
      petroZh: '同心环带花岗伟晶岩、镁铁-超镁铁杂岩、安山斑岩、塔里木溢流玄武岩',
      petroEn: 'Concentric Zoned Pegmatite, Mafic-Ultramafic Complex, Porphyry',
      minerZh: '锂辉石 LiAlSi₂O₆、绿柱石、铌钽铁矿、镍黄铁矿、自然金',
      minerEn: 'Spodumene, Beryl, Columbite-Tantalite, Pentlandite, Native Gold',
      oreMicZh: '铌钽铁矿灰白板状弱非均质红褐内反射；喀拉通克硫化物珠滴-海绵陨铁结构',
      oreMicEn: 'Tabular columbite weak anisotropism; Kalatongke droplet-net sulfides',
      depZh: '可可托海三号脉世界级伟晶岩Li-Be-Ta · 喀拉通克Cu-Ni · 土屋斑岩铜 · 塔里木深层油气',
      depEn: 'Koktokay No.3 Giant Pegmatite · Kalatongke Cu-Ni · Tuwu Porphyry Cu'
    },
    {
      id: '09', regime: 'subduction', lon: 139.5, lat: 38.0,
      nameZh: '日本岛弧黑矿带与环太平洋弧', nameEn: 'Japanese Island Arc (Kuroko & Hishikari)',
      tectZh: '太平洋板片俯冲成熟岛弧与日本海弧后裂谷海盆 + 三波川高压低温变质带',
      tectEn: 'Mature Island Arc, Back-Arc Rift Basin & Sanbagawa HP Blueschist Belt',
      petroZh: '流纹英安质凝灰角砾岩、冰长石-石英条带脉、蓝闪石片岩(Blueschist)',
      petroEn: 'Felsic Tuff Breccia, Adularia-Quartz Banded Vein, Glaucophane Blueschist',
      minerZh: '闪锌矿、方铅矿、重晶石、黄铜矿、银金矿(Electrum)、硒银矿',
      minerEn: 'Sphalerite, Galena, Barite, Chalcopyrite, Electrum, Naumannite',
      oreMicZh: '黑矿见草莓状/胶状黄铁矿与黄铜矿病毒；菱刈见银金矿与硒银矿精美皮壳条带结构',
      oreMicEn: 'Kuroko framboidal pyrite & chalcopyrite disease; Hishikari crustiform electrum bands',
      depZh: '日本东北黑矿(Kuroko VMS模式产地) · 菱刈Hishikari超高品位低硫化金矿(>40g/t)',
      depEn: 'Hokuroku Kuroko VMS Type Locality · Bonanza Hishikari LS Epithermal Au'
    },
    {
      id: '10', regime: 'collision', lon: 100.5, lat: 14.0,
      nameZh: '东南亚锡矿带与缅甸抹谷—帕敢', nameEn: 'SE Asia Tin Belt & Myanmar Gem Tract',
      tectZh: '古特提斯陆陆碰撞S型花岗岩带 + 印缅斜向俯冲硬玉带与实皆走滑断裂',
      tectEn: 'Paleo-Tethys S-Granite Collision Belt + Sagaing Strike-Slip & HP Jade Belt',
      petroZh: '二云母含锡花岗岩、高级变质大理岩、蛇纹岩化橄榄岩中硬玉岩脉(Jadeitite)',
      petroEn: 'Stanniferous S-Type Granite, High-Grade Marble, Serpentinite-Hosted Jadeitite',
      minerZh: '锡石 SnO₂、鸽血红宝石 Al₂O₃:Cr、硅硼钙铝石(Painite)、帝王绿翡翠',
      minerEn: 'Cassiterite, Pigeon-Blood Ruby, Painite, Imperial Jadeite',
      oreMicZh: '锡石双锥自形晶具强黄棕内反射；抹谷大理岩伴生奶黄磁黄铁矿与弯曲鳞片石墨',
      oreMicEn: 'Twinned cassiterite amber internal glow; Mogok pyrrhotite + curved graphite',
      depZh: '马来近打谷/印尼邦加全球最大锡带 · 缅甸抹谷红宝石/Painite · 帕敢翡翠矿',
      depEn: 'Kinta/Bangka World #1 Tin Belt · Mogok Ruby/Painite · Hpakan Jadeite'
    },

    // II. Eurasia & Middle East (11-20)
    {
      id: '11', regime: 'craton', lon: 90.0, lat: 68.5,
      nameZh: '西伯利亚·诺里尔斯克与雅库特', nameEn: 'Siberian Craton (Norilsk & Yakutia, Russia)',
      tectZh: '太古宙克拉通 + 二叠-三叠纪超级地幔柱LIP(252 Ma) + 帕托姆褶皱带',
      tectEn: 'Archean Craton + P-T Superplume Siberian Traps + Baikal-Patom Belt',
      petroZh: '溢流玄武岩、分异含矿辉长辉绿岩床、雅库特金伯利岩、含碳黑色页岩',
      petroEn: 'Flood Basalt, Differentiated Gabbro-Dolerite Sill, Kimberlite, Black Shale',
      minerZh: '磁黄铁矿、镍黄铁矿、黄铜矿、砷铂矿 PtAs₂、金刚石、自然金',
      minerEn: 'Pyrrhotite, Pentlandite, Chalcopyrite, Sperrylite, Diamond, Gold',
      oreMicZh: '海绵陨铁结构与火焰状镍黄铁矿出溶；苏霍伊洛格成岩草莓黄铁矿核+含金自形边',
      oreMicEn: 'Net-textured sulfides & flame pentlandite; Sukhoi Log zoned pyrite cores',
      depZh: 'Norilsk-Talnakh全球第一Pd-Ni硫化物矿 · 雅库特Mir钻石 · Sukhoi Log超大型金矿',
      depEn: 'Norilsk-Talnakh #1 Ni-Pd · Yakutia Mir Diamond · Sukhoi Log Giant Au'
    },
    {
      id: '12', regime: 'collision', lon: 60.0, lat: 57.0,
      nameZh: '乌拉尔造山带', nameEn: 'Urals Orogenic Belt (Russia)',
      tectZh: '晚古生代东欧克拉通与西伯利亚板块经典陆陆碰撞造山带，完整保存弧-蛇绿岩',
      tectEn: 'Late Paleozoic Continent-Continent Collision preserving Island Arcs & Ophiolites',
      petroZh: '蛇绿岩纯橄岩、阿拉斯加型同心环带超基性杂岩、双峰海相火山岩',
      petroEn: 'Ophiolitic Dunite, Alaskan-Type Concentric Ultramafic Complex, Bimodal Volcanics',
      minerZh: '铁铂矿 Pt₃Fe、铬铁矿、黄铜矿、孔雀石、翠榴石(Demantoid)',
      minerEn: 'Isoferroplatinum, Chromite, Chalcopyrite, Malachite, Demantoid Garnet',
      oreMicZh: '铬铁矿堆晶粒间嵌布高反射率亮白等轴铁铂矿；VMS矿石变质重结晶粒状结构',
      oreMicEn: 'Bright isotropic isoferroplatinum interstitial to chromite; recrystallized VMS',
      depZh: '乌拉尔型VMS铜锌带(Gai/Sibay) · 铂族原生/砂矿 · 卡奇卡纳尔V-Ti铁 · 经典孔雀石/宝石',
      depEn: 'Urals-Type VMS Belt · Alaskan-Type Platinum · Classic Malachite & Emeralds'
    },
    {
      id: '13', regime: 'collision', lon: 66.0, lat: 43.0,
      nameZh: '中亚·穆龙套—奥尤陶勒盖—哈萨克', nameEn: 'Central Asia (Muruntau / Oyu Tolgoi / Kazakh)',
      tectZh: '中亚增生造山带巨型韧性剪切带 + 晚古生代—中新生代陆内盆地',
      tectEn: 'CAOB Giant Ductile Shear Zones + Intracontinental Sedimentary Basins',
      petroZh: '含碳粉砂质千枚岩、石英网脉、花岗闪长斑岩、灰色渗透砂岩',
      petroEn: 'Carbonaceous Phyllite, Quartz Stockwork, Porphyry, Permeable Sandstone',
      minerZh: '自然金 Au、毒砂、斑铜矿、辉铜矿、沥青铀矿/铀石',
      minerEn: 'Native Gold, Arsenopyrite, Bornite, Chalcocite, Pitchblende/Coffinite',
      oreMicZh: '穆龙套高反射金黄自然金穿插菱形毒砂；砂岩铀/铜矿见孔隙胶结交代结构',
      oreMicEn: 'Bright gold cutting rhombic arsenopyrite; pore-cementing chalcocite/pitchblende',
      depZh: '乌兹别克Muruntau世界第一露天造山金矿 · 蒙古Oyu Tolgoi斑岩Cu-Au · 哈萨克世界第一砂岩铀矿',
      depEn: 'Muruntau #1 Open-Pit Orogenic Au · Oyu Tolgoi Cu-Au · Kazakh Roll-Front U'
    },
    {
      id: '14', regime: 'subduction', lon: 54.0, lat: 28.0,
      nameZh: '波斯湾—扎格罗斯—阿曼蛇绿岩带', nameEn: 'Zagros–Oman Tethys (Iran / Oman / Gulf)',
      tectZh: '白垩纪新特提斯洋壳仰冲(Obduction) + 阿拉伯—欧亚碰撞扎格罗斯前陆褶皱带',
      tectEn: 'Cretaceous Semail Ophiolite Obduction + Zagros Foreland Fold-Thrust Belt',
      petroZh: '阿曼完整蛇绿岩套(地幔橄榄岩-席状岩墙-枕状熔岩)、安山斑岩、碳酸盐岩储层',
      petroEn: 'Complete Semail Ophiolite Suite, Porphyry, Carbonate Hydrocarbon Reservoirs',
      minerZh: '铬铁矿、黄铜矿、黄铁矿、斑铜矿、硬石膏、油气烃类',
      minerEn: 'Chromite, Chalcopyrite, Pyrite, Bornite, Anhydrite, Hydrocarbons',
      oreMicZh: '塞浦路斯/阿曼型VMS见多孔块状黄铁矿被黄铜矿脉交代；铬铁矿反豆荚粒状结构',
      oreMicEn: 'Porous massive pyrite replaced by chalcopyrite veins; nodular chromite',
      depZh: '伊朗Sar Cheshmeh巨型斑岩Cu-Mo · 阿曼/塞浦路斯型VMS铜矿 · 波斯湾全球最大油气盆地',
      depEn: 'Sar Cheshmeh Porphyry Cu · Oman/Cyprus-Type VMS · Persian Gulf Super-Basin'
    },
    {
      id: '15', regime: 'craton', lon: 22.0, lat: 67.5,
      nameZh: '波罗的地盾·基律纳/科拉半岛', nameEn: 'Fennoscandian Shield (Kiruna & Kola)',
      tectZh: '古元古代克拉通裂谷火山带 + 泥盆纪科拉过碱性环状杂岩体',
      tectEn: 'Paleoproterozoic Shield + Devonian Kola Peralkaline Ring Complexes',
      petroZh: '磷灰石-磁铁矿岩、环斑花岗岩(Rapakivi)、过碱性霞石正长岩(Nepheline Syenite)',
      petroEn: 'Magnetite-Apatite Rock, Rapakivi Granite, Peralkaline Nepheline Syenite',
      minerZh: '磁铁矿、氟磷灰石、铈铌钙钛矿(Loparite)、异性石(Eudialyte)',
      minerEn: 'Magnetite, Fluorapatite, Loparite, Eudialyte',
      oreMicZh: '自形磁铁矿与磷灰石岩浆-热液嵌晶结构；铈铌钙钛矿等轴双晶伴红褐内反射',
      oreMicEn: 'Magnetite-apatite poikilitic texture; twinned loparite with red-brown glow',
      depZh: '瑞典Kiruna全球IOA模式产地 · 芬兰Outokumpu VMS · 俄罗斯科拉Khibiny磷灰石-REE-Nb & 超深钻',
      depEn: 'Kiruna IOA Type Locality · Outokumpu VMS · Kola Khibiny Apatite-REE-Nb'
    },
    {
      id: '16', regime: 'collision', lon: 16.0, lat: 45.0,
      nameZh: '阿尔卑斯—喀尔巴阡—巴尔干带', nameEn: 'Alpine–Carpathian–Balkan Belt (Europe)',
      tectZh: '特提斯闭合经典阿尔卑斯推覆体(Nappe)与蓝片岩带 + 巴尔干晚白垩世斑岩-浅成弧',
      tectEn: 'Alpine Nappe Thrusts & HP Belt + Banatitic–Timok Magmatic Arc',
      petroZh: '蓝片岩/榴辉岩、安山斑岩、高级泥化多孔石英岩(Vuggy Silica)、卡拉拉大理岩',
      petroEn: 'Blueschist/Eclogite, Andesite Porphyry, Vuggy Silica, Carrara Marble',
      minerZh: '硫砷铜矿 Cu₃AsS₄、铜蓝、黄铜矿、自然金、金银碲化物',
      minerEn: 'Enargite, Covellite, Chalcopyrite, Native Gold, Au-Ag Tellurides',
      oreMicZh: '硫砷铜矿粉紫灰色具艳丽绿-紫-橙红强非均质性，伴生火橙非均质铜蓝与碲化物',
      oreMicEn: 'Enargite vivid green-violet-orange anisotropism with covellite & tellurides',
      depZh: '塞尔维亚Bor/Čukaru Peki欧洲最大斑岩-高硫化Cu-Au · 罗马尼亚Roșia Montană金矿',
      depEn: 'Bor/Timok Giant Porphyry-HS Cu-Au · Roșia Montană Epithermal Au-Ag'
    },
    {
      id: '17', regime: 'basin', lon: 16.2, lat: 51.4,
      nameZh: '中欧·波兰铜页岩与厄尔士山脉', nameEn: 'Central Europe (Kupferschiefer & Erzgebirge)',
      tectZh: '华力西后造山二叠纪蒸发海盆(Zechstein) + 波希米亚富氟锂花岗岩基',
      tectEn: 'Permian Zechstein Basin + Bohemian Li-F Granite Batholiths',
      petroZh: '含碳黑色含铜页岩(Kupferschiefer)、红层砂岩、锂云母云英岩化花岗岩',
      petroEn: 'Organic Black Kupferschiefer Shale, Rotliegend Sandstone, Zinnwald Greisen',
      minerZh: '辉铜矿 Cu₂S、斑铜矿、自然银、锡石、晶质铀矿、铁锂云母',
      minerEn: 'Chalcocite, Bornite, Native Silver, Cassiterite, Uraninite, Zinnwaldite',
      oreMicZh: '微细辉铜矿-斑铜矿交代成岩草莓状黄铁矿，清晰呈现Rote Fäule氧化还原锋面分带',
      oreMicEn: 'Chalcocite-bornite replacing framboidal pyrite across Rote Fäule redox front',
      depZh: '波兰Lubin全球经典Kupferschiefer铜银矿 · 捷/德厄尔士山脉Sn-W-U-Ag-Li(近代矿床学摇篮)',
      depEn: 'Lubin Kupferschiefer SSC Cu-Ag · Erzgebirge Classic Sn-W-U-Li Province'
    },
    {
      id: '18', regime: 'rift', lon: -6.5, lat: 38.0,
      nameZh: '伊比利亚黄铁矿带与阿尔马登', nameEn: 'Iberian Pyrite Belt & Almadén (Spain/Portugal)',
      tectZh: '华力西期弧后斜向拉张海盆同生断层 + 志留纪大陆裂谷石英砂岩盆地',
      tectEn: 'Variscan Transtensional Back-Arc Basin + Silurian Rift Quartzite',
      petroZh: '双峰海相流纹-玄武火山岩、喷流碧玉岩、黑色页岩、含辰砂石英岩',
      petroEn: 'Bimodal Volcanics, Exhalative Jasper, Black Shale, Cinnabar Quartzite',
      minerZh: '黄铁矿、闪锌矿、黄铜矿、锡石、辰砂 HgS、自然汞',
      minerEn: 'Pyrite, Sphalerite, Chalcopyrite, Cassiterite, Cinnabar, Native Mercury',
      oreMicZh: '草莓状/胶状同心环带黄铁矿与闪锌矿“黄铜矿病毒”；阿尔马登辰砂通体血红内反射',
      oreMicEn: 'Framboidal/colloform pyrite & chalcopyrite disease; blood-red cinnabar glow',
      depZh: 'Rio Tinto / Neves-Corvo全球最大VMS矿群 · 西班牙Almadén占人类史1/3产量的第一汞矿',
      depEn: 'Rio Tinto/Neves-Corvo Giant VMS · Almadén World #1 Supergiant Mercury'
    },
    {
      id: '19', regime: 'collision', lon: -4.2, lat: 53.5,
      nameZh: '英国加里东造山带与康沃尔', nameEn: 'Caledonides & Cornwall (United Kingdom)',
      tectZh: '早古生代加里东造山莫因逆冲断层(Moine Thrust) + 华力西康沃尔花岗岩基',
      tectEn: 'Caledonian Moine Thrust + Variscan Cornubian Batholith',
      petroZh: '糜棱岩、赫顿角度不整合老红砂岩、电气石含锡花岗岩、高岭土化花岗岩',
      petroEn: 'Mylonite, Siccar Point Unconformity Sandstone, Tourmaline Granite, Kaolin',
      minerZh: '锡石 SnO₂、黄铜矿、毒砂、黑钨矿、高岭石',
      minerEn: 'Cassiterite, Chalcopyrite, Arsenopyrite, Wolframite, Kaolinite',
      oreMicZh: '经典热液垂直分带：深部自形锡石-菱形毒砂共生→浅部黄铜矿-闪锌矿-方铅矿脉',
      oreMicEn: 'Classic thermal zoning: deep euhedral cassiterite-arsenopyrite to shallow Cu-Zn',
      depZh: '康沃尔Cornwall热液分带模式锡铜矿 · 苏格兰Siccar Point现代地质学圣地',
      depEn: 'Cornwall Sn-Cu Thermal Zoning Type Locality · Siccar Point Unconformity'
    },
    {
      id: '20', regime: 'ocean', lon: -19.0, lat: 64.8,
      nameZh: '冰岛与大西洋中脊扩张带', nameEn: 'Iceland & Mid-Atlantic Ridge',
      tectZh: '慢速离散扩张大洋中脊叠加冰岛地幔柱热点，唯一露出海面的洋中脊段',
      tectEn: 'Divergent Mid-Ocean Ridge + Iceland Plume Hotspot',
      petroZh: '洋中脊拉斑玄武岩(MORB)、柱状/枕状玄武岩、彩虹黑曜岩、海底硫化物烟囱',
      petroEn: 'MORB Tholeiite, Columnar/Pillow Basalt, Obsidian, Black Smoker Sulfides',
      minerZh: '橄榄石、冰洲石方解石 CaCO₃、黄铜矿、白铁矿、闪锌矿',
      minerEn: 'Olivine, Iceland Spar Calcite, Chalcopyrite, Marcasite, Sphalerite',
      oreMicZh: '黑烟囱多孔环带：内壁高温粗粒黄铜矿-磁黄铁矿，外壁低温胶状黄铁矿-矛状白铁矿',
      oreMicEn: 'Zoned chimney wall: hot chalcopyrite core to colloform pyrite-marcasite rim',
      depZh: '大西洋TAG现代海底块状硫化物(SMS) · 冰岛冰洲石光学矿床与高温地热田',
      depEn: 'TAG Hydrothermal Mound (Modern SMS) · Iceland Spar & Geothermal Fields'
    },

    // III. Africa (21-26)
    {
      id: '21', regime: 'craton', lon: 27.5, lat: -26.5,
      nameZh: '南非卡普瓦尔·布什维尔德/兰德/金伯利', nameEn: 'Kaapvaal Craton (Bushveld / Rand / Kimberley)',
      tectZh: '太古宙稳定克拉通 + 古元古代巨型层状侵入杂岩 + 前陆盆地与白垩纪岩筒',
      tectEn: 'Archean Kaapvaal Craton + 2.05 Ga Bushveld Intrusion + Witwatersrand Basin',
      petroZh: '层状辉石岩-苏长岩-斜长岩(Merensky Reef)、含金石英卵石砾岩、金伯利岩、科马提岩',
      petroEn: 'Layered Norite-Pyroxenite-Chromitite, Quartz-Pebble Banket, Kimberlite, Komatiite',
      minerZh: '铬铁矿、硫铂矿 PtS、钒钛磁铁矿、自然金、晶质铀矿、金刚石',
      minerEn: 'Chromite, Cooperite, Titanomagnetite, Native Gold, Uraninite, Diamond',
      oreMicZh: '兰德圆化碎屑黄铁矿与碎屑晶质铀矿(缺氧大气铁证)；布什维尔德铬铁矿完美堆晶结构',
      oreMicEn: 'Detrital rounded pyrite & uraninite (anoxic Earth); cumulate chromite + PGM',
      depZh: 'Bushveld全球75%铂储量 · Witwatersrand占人类史40%黄金 · Kimberley/Cullinan钻石',
      depEn: 'Bushveld #1 PGE-Cr-V · Witwatersrand #1 Historical Au-U · Kimberley Diamond'
    },
    {
      id: '22', regime: 'craton', lon: 17.5, lat: -21.0,
      nameZh: '津巴布韦大岩墙与纳米比亚罗辛', nameEn: 'Great Dyke & Damara Belt (Zimbabwe / Namibia)',
      tectZh: '太古宙克拉通550 km超基性大岩墙 + 泛非期达马拉造山带高热花岗岩与岩溶筒',
      tectEn: '550-km Archean Ultramafic Dyke + Pan-African Damara Orogen',
      petroZh: '层状纯橄岩-辉石岩、含铀白岗岩(Alaskite)、白云岩岩溶多金属矿筒',
      petroEn: 'Layered Dunite-Pyroxenite, Uraniferous Alaskite, Karst Pipe Dolostone',
      minerZh: '铬铁矿、铂族矿物、晶质铀矿 UO₂、翠铜矿(Dioptase)、硫锗铜矿',
      minerEn: 'Chromite, PGM, Uraninite, Dioptase, Germanite',
      oreMicZh: '罗辛白岗岩中微细晶质铀矿具放射损伤晕；楚梅布见粉紫灰色均质硫锗铜矿交代结构',
      oreMicEn: 'Disseminated uraninite radiation halos; Tsumeb pinkish isotropic germanite',
      depZh: '津巴布韦Great Dyke世界第二Cr-PGE · 纳米比亚Rössing/Husab白岗岩铀矿 · Tsumeb矿物天堂',
      depEn: 'Great Dyke Cr-PGE · Rössing/Husab Giant Alaskite U · Tsumeb Polymetallic'
    },
    {
      id: '23', regime: 'basin', lon: 26.5, lat: -10.5,
      nameZh: '中非加丹加—赞比亚铜钴带', nameEn: 'Central African Copperbelt (DRC / Zambia)',
      tectZh: '新元古代大陆裂谷沉积盆地 + 卢菲利亚造山弧逆冲推覆与膏盐底辟构造',
      tectEn: 'Neoproterozoic Rift Basin + Lufilian Fold-Thrust & Salt Diapirs',
      petroZh: '含碳白云质页岩、长石石英砂岩、膏盐蒸发角砾岩、表生氧化带孔雀石泥岩',
      petroEn: 'Dolomitic Shale, Arkosic Sandstone, Evaporite Breccia, Oxidized Cap',
      minerZh: '辉铜矿 Cu₂S、斑铜矿、硫铜钴矿 CuCo₂S₄、丝绒孔雀石、水钴矿',
      minerEn: 'Chalcocite, Bornite, Carrollite, Velvet Malachite, Heterogenite',
      oreMicZh: '辉铜矿-斑铜矿文象及成岩交代结构；硫铜钴矿呈亮奶油白高硬度自形八面体晶',
      oreMicEn: 'Chalcocite-bornite graphic intergrowth; creamy isotropic octahedral carrollite',
      depZh: '刚果(金)Kamoa-Kakula / Tenke & 赞比亚铜带（全球最大SSC铜钴带，占全球70%+钴）',
      depEn: 'Kamoa-Kakula / Katanga & Zambian Belt (#1 Global Cobalt & SSC Copper)'
    },
    {
      id: '24', regime: 'rift', lon: 36.8, lat: -1.5,
      nameZh: '东非大裂谷与红海热液裂谷', nameEn: 'East African Rift & Red Sea Deep',
      tectZh: '现代大陆张裂三联点正断层地堑→红海初始洋壳扩张(威尔逊旋回活教材)',
      tectEn: 'Active Continental Rift Graben → Nascent Red Sea Oceanic Spreading',
      petroZh: '现生黑色钠碳酸岩熔岩(伦盖伊火山)、响岩、石墨片麻岩、红海热液重金属软泥',
      petroEn: 'Active Natrocarbonatite Lava, Phonolite, Graphitic Gneiss, Metalliferous Mud',
      minerZh: '坦桑石(黝帘石)、烧绿石、天然碱、胶状闪锌矿-黄铜矿',
      minerEn: 'Tanzanite (Zoisite), Pyrochlore, Trona, Colloform Sphalerite',
      oreMicZh: '红海Atlantis II热液软泥见微米级胶状闪锌矿-黄铁矿纹层；碱性岩烧绿石黄褐内反射',
      oreMicEn: 'Atlantis II laminated ultrafine sphalerite-pyrite mud; pyrochlore internal glow',
      depZh: '坦桑尼亚Merelani唯一坦桑石矿 · 裂谷碳酸岩REE/碱矿 · 红海Atlantis II海底热液矿',
      depEn: 'Merelani Tanzanite · Rift Carbonatite REE · Red Sea Atlantis II Brine Pool'
    },
    {
      id: '25', regime: 'craton', lon: -6.5, lat: 8.5,
      nameZh: '西非比利米安绿岩带与几内亚', nameEn: 'West African Craton (Ghana / Guinea / Mali)',
      tectZh: '古元古代埃布尔尼期花岗岩-绿岩地体巨型剪切带 + 热带高原强红土化风化壳',
      tectEn: 'Paleoproterozoic Birimian Greenstone Shear Zones + Tropical Laterite Weathering',
      petroZh: '变质火山-浊积岩、石墨剪切含金石英脉、高品位赤铁矿BIF、红土铝土矿(Bauxite)',
      petroEn: 'Metavolcanics-Turbidites, Graphitic Shear Quartz Veins, BIF, Lateritic Bauxite',
      minerZh: '自然金、针状毒砂、三水铝石 Al(OH)₃、勃姆石、高品位赤铁矿',
      minerEn: 'Native Gold, Acicular Arsenopyrite, Gibbsite, Boehmite, Martite-Hematite',
      oreMicZh: '奥布阿西矿石见针状菱形毒砂强非均质性，含晶格金并与石英脉中裂隙明金共生',
      oreMicEn: 'Acicular arsenopyrite hosting refractory gold alongside fracture-filling free gold',
      depZh: '加纳Obuasi世界级造山金矿 · 几内亚西芒杜Simandou巨型铁矿 · 几内亚世界第一铝土矿',
      depEn: 'Obuasi Giant Orogenic Au · Simandou Supergiant Iron · Guinea #1 Bauxite'
    },
    {
      id: '26', regime: 'basin', lon: -6.5, lat: 31.0,
      nameZh: '摩洛哥阿特拉斯与阿拉伯—努比亚地盾', nameEn: 'Atlas Belt & Arabian–Nubian Shield',
      tectZh: '新元古代泛非蛇绿岩缝合带 + 特提斯南缘上升流浅海磷盆地与阿特拉斯褶皱带',
      tectEn: 'Pan-African Ophiolite Sutures + Upwelling Marine Phosphorite Shelf',
      petroZh: '巨厚生物碎屑磷块岩(Phosphorite)、蛇纹岩化超基性岩、石英-碳酸盐砷化物脉',
      petroEn: 'Bioclastic Marine Phosphorite, Serpentinite, Quartz-Carbonate Co-As Veins',
      minerZh: '碳氟磷灰石、砷钴矿(Skutterudite) (Co,Ni)As₃、钴华、三叶虫化石',
      minerEn: 'Francolite, Skutterudite, Erythrite, Devonian Trilobites',
      oreMicZh: '布阿泽尔砷钴矿呈高反射亮锡白色均质环带状立方体，边部被斜方砷钴矿交代',
      oreMicEn: 'Tin-white isotropic zoned cubic skutterudite rimmed by safflorite',
      depZh: '摩洛哥Khouribga占全球70%储量第一磷矿 · Bou Azzer砷钴矿 · 埃及Sukari造山金矿',
      depEn: 'Khouribga #1 Global Phosphate · Bou Azzer Co-As · Sukari Orogenic Gold'
    },

    // IV. Americas (27-34)
    {
      id: '27', regime: 'craton', lon: -88.0, lat: 52.0,
      nameZh: '加拿大地盾·萨德伯里/阿比蒂比/阿萨巴斯卡', nameEn: 'Canadian Shield (Sudbury / Abitibi / Athabasca)',
      tectZh: '太古宙克拉通(4.03 Ga) + 18.5亿年超级陨石撞击盆地 + 中元古代不整合红层盆地',
      tectEn: 'Archean Shield + 1.85 Ga Sudbury Impact Basin + Athabasca Unconformity Basin',
      petroZh: '阿卡斯塔片麻岩、萨德伯里撞击熔融苏长岩与苏维岩、震裂锥、强粘土化砂岩',
      petroEn: 'Acasta Gneiss, Sudbury Melt Sheet Norite & Suevite, Illitized Sandstone',
      minerZh: '磁黄铁矿、镍黄铁矿、沥青铀矿 UO₂(品位达20%!)、自然金、冲击石英',
      minerEn: 'Pyrrhotite, Pentlandite, High-Grade Pitchblende, Native Gold, Shocked Quartz',
      oreMicZh: '撞击硫化物火焰出溶与120°退火三联点；雪茄湖葡萄状沥青铀矿伴放射干裂纹与镍砷化物',
      oreMicEn: 'Annealed 120° sulfide triple junctions; Cigar Lake botryoidal pitchblende',
      depZh: 'Sudbury唯一巨型撞击Cu-Ni-PGE · Abitibi VMS/金矿 · Athabasca全球最高品位不整合面铀矿',
      depEn: 'Sudbury Impact Cu-Ni-PGE · Abitibi Au/VMS · Athabasca Bonanza Unconformity U'
    },
    {
      id: '28', regime: 'basin', lon: -84.0, lat: 38.0,
      nameZh: '阿巴拉契亚与密西西比河谷(MVT)', nameEn: 'Appalachians, Midcontinent MVT & Lake Superior',
      tectZh: '阿巴拉契亚造山薄皮逆冲推覆驱动远程盆地热卤水向克拉通碳酸盐台地运移',
      tectEn: 'Appalachian Thin-Skinned Thrusting Driving Foreland Brine Migration',
      petroZh: '白云石化台地灰岩、岩溶塌陷角砾岩、苏必利尔湖颗粒状铁建造(GIF)、玄武岩',
      petroEn: 'Dolomitized Carbonate Breccia, Superior Granular Iron Formation, Flood Basalt',
      minerZh: '方铅矿 PbS、闪锌矿 ZnS、紫色萤石、重晶石、自然铜',
      minerEn: 'Galena, Sphalerite, Fluorite, Barite, Native Copper',
      oreMicZh: '方铅矿亮白均质具完美黑色三角形解理孔；低温胶状皮壳闪锌矿亮琥珀色内反射',
      oreMicEn: 'Galena classic black triangular cleavage pits; banded sphalerite amber glow',
      depZh: '美国Viburnum Trend全球MVT铅锌模式产地 · Mesabi苏必利尔型BIF铁矿 · Keweenaw自然铜',
      depEn: 'Viburnum/Tri-State MVT Type Locality · Mesabi Range Iron · Keweenaw Native Cu'
    },
    {
      id: '29', regime: 'basin', lon: -135.0, lat: 61.0,
      nameZh: '阿拉斯加—育空—不列颠哥伦比亚', nameEn: 'Northern Cordillera (Red Dog / Yukon / BC)',
      tectZh: '北美科迪勒拉外缘地体增生拼贴带、石炭纪陆缘裂谷海盆与岛弧岩浆带',
      tectEn: 'Cordilleran Accreted Terranes, Carboniferous Rift Trough & Porphyry Arcs',
      petroZh: '黑色硅质碳质页岩、喷流重晶石岩、钙碱性斑岩、寒武纪伯吉斯页岩',
      petroEn: 'Black Siliceous Shale, Exhalative Barite, Calc-Alkaline Porphyry, Burgess Shale',
      minerZh: '闪锌矿、方铅矿、重晶石、黄铁矿、黄铜矿、奇虾/三叶虫化石',
      minerEn: 'Sphalerite, Galena, Barite, Pyrite, Chalcopyrite, Burgess Fossils',
      oreMicZh: 'Red Dog见极细粒纹层状暗色闪锌矿、草莓状黄铁矿与重晶石海底热液喷流交代纹层',
      oreMicEn: 'Laminated ultrafine sphalerite, framboidal pyrite & barite exhalative textures',
      depZh: '阿拉斯加Red Dog全球最大SEDEX铅锌矿 · Highland Valley斑岩铜 · 克朗代克砂金',
      depEn: 'Red Dog World #1 SEDEX Zn-Pb · Highland Valley Porphyry Cu · Klondike Au'
    },
    {
      id: '30', regime: 'subduction', lon: -114.5, lat: 40.5,
      nameZh: '美国西部·宾汉姆/卡林/黄石', nameEn: 'Western US (Bingham / Carlin / Yellowstone)',
      tectZh: '平板俯冲拉拉米造山→盆岭省(Basin & Range)大规模伸展拆离 + 黄石地幔柱热点',
      tectEn: 'Flat-Slab Laramide → Basin & Range Extension + Yellowstone Hotspot',
      petroZh: '石英二长斑岩、去碳酸盐化似碧玉岩(Jasperoid)、富氟流纹斑岩、流纹熔结凝灰岩',
      petroEn: 'Quartz Monzonite Porphyry, Decarbonated Jasperoid, Climax Mo-Porphyry, Tuff',
      minerZh: '黄铜矿、斑铜矿、辉钼矿、含砷纳米金黄铁矿、雄黄/雌黄',
      minerEn: 'Chalcopyrite, Bornite, Molybdenite, Au-Arsenian Pyrite, Realgar/Orpiment',
      oreMicZh: '宾汉姆稠密石英-斑铜矿-黄铜矿网脉；卡林金矿纳米固溶体金赋存于含砷黄铁矿模糊环带边',
      oreMicEn: 'Dense stockwork Cu-sulfides; Carlin invisible Au in fuzzy arsenian pyrite rims',
      depZh: 'Bingham Canyon巨型斑岩铜金 · Carlin Trend全球卡林金矿模式产地 · Climax斑岩钼矿',
      depEn: 'Bingham Canyon Giant Porphyry Cu · Carlin Trend Au Type Locality · Climax Mo'
    },
    {
      id: '31', regime: 'subduction', lon: -101.0, lat: 22.0,
      nameZh: '墨西哥银矿带与尤卡坦撞击坑', nameEn: 'Mexican Silver Belt & Chicxulub Crater',
      tectZh: '西马德雷山脉弧后伸展巨型硅质火山岩省 + 66 Ma K-Pg天体超高速撞击盆地',
      tectEn: 'Sierra Madre Silicic Ignimbrite Flare-Up + 66 Ma Chicxulub Impact Basin',
      petroZh: '流纹质熔结凝灰岩、带状石英-锰方解石脉、撞击熔融角砾岩与全球铱异常粘土层',
      petroEn: 'Rhyolitic Ignimbrite, Banded Quartz-Rhodochrosite Veins, Impact Melt & Ir-Clay',
      minerZh: '辉银矿 Ag₂S、深红银矿 Ag₃SbS₃、自然银、冲击变质石英',
      minerEn: 'Acanthite, Pyrargyrite (Ruby Silver), Native Silver, Shocked Quartz',
      oreMicZh: '深红银矿蓝灰色强非均质伴耀眼宝石血红色内反射，与低硬度辉银矿呈共结皮壳条带',
      oreMicEn: 'Pyrargyrite vivid ruby-red internal reflections intergrown with acanthite bands',
      depZh: 'Fresnillo/Guanajuato世界第一银矿带 · Cananea巨型斑岩铜 · 希克苏鲁伯恐龙灭绝撞击坑',
      depEn: 'Fresnillo/Guanajuato #1 Global Silver · Cananea Cu · Chicxulub K-Pg Crater'
    },
    {
      id: '32', regime: 'collision', lon: -75.0, lat: 4.5,
      nameZh: '哥伦比亚—厄瓜多尔北安第斯带', nameEn: 'Northern Andes (Muzo & Fruta del Norte)',
      tectZh: '加勒比洋底高原增生与东科迪勒拉前陆逆冲断褶带挤压热卤水循环',
      tectEn: 'Oceanic Plateau Accretion & Eastern Cordillera Foreland Thrust Brines',
      petroZh: '白垩纪黑色有机质页岩、钠长石-方解石热液角砾脉、安山质火山碎屑岩',
      petroEn: 'Cretaceous Organic Black Shale, Albite-Calcite Breccia Veins, Andesite',
      minerZh: '达碧兹祖母绿 Be₃Al₂Si₆O₁₈:Cr、立方体黄铁矿、巴黎石(氟碳钙铈矿)、银金矿',
      minerEn: 'Trapiche Emerald, Cubic Pyrite, Parisite, Electrum',
      oreMicZh: '黑色碳质纹层中自形黄铁矿伴生祖母绿，固定六射碳质包裹体构成罕见达碧兹车轮构造',
      oreMicEn: 'Euhedral pyrite in black shale via TSR; six-rayed carbonaceous trapiche spokes',
      depZh: '哥伦比亚Muzo全球最顶级页岩热液祖母绿 · 厄瓜多尔Fruta del Norte高品位金 & Mirador斑岩铜',
      depEn: 'Muzo World #1 Hydrothermal Emerald · Fruta del Norte Au · Mirador Porphyry Cu'
    },
    {
      id: '33', regime: 'subduction', lon: -69.5, lat: -22.5,
      nameZh: '中南安第斯·智利/秘鲁铜锂金带', nameEn: 'Central Andes (Chile/Peru Cu & Lithium Triangle)',
      tectZh: '纳斯卡板块平板-正常角度转换俯冲经典安第斯陆缘弧 + 极干旱阿塔卡马封闭盐湖',
      tectEn: 'Classic Andean Subduction Continental Arc + Hyper-Arid Closed Salar Basins',
      petroZh: '英安-花岗闪长斑岩、电气石热液角砾岩筒、次生淋滤铁帽、高镁锂盐湖卤水壳',
      petroEn: 'Dacite Porphyry, Tourmaline Breccia Pipe, Leached Cap, Salar Evaporite Crust',
      minerZh: '黄铜矿、辉铜矿、铜蓝 CuS、胆矾、硫砷铜矿、富锂卤水',
      minerEn: 'Chalcopyrite, Chalcocite, Covellite, Brochantite, Enargite, Li-Brine',
      oreMicZh: '次生硫化物富集带奇观：深靛蓝铜蓝具极端双反射与火橙色非均质，沿黄铜矿环边交代',
      oreMicEn: 'Supergene blanket: deep-blue covellite fiery-orange anisotropism rimming chalcopyrite',
      depZh: '智利Escondida/Chuquicamata全球第一斑岩铜带 · 秘鲁Yanacocha金 · 玻智阿55%全球卤水锂',
      depEn: 'Escondida/Chuquicamata #1 Porphyry Cu · Yanacocha HS Au · Lithium Triangle'
    },
    {
      id: '34', regime: 'craton', lon: -48.5, lat: -12.0,
      nameZh: '巴西地盾·卡拉雅斯/米纳斯/阿腊沙', nameEn: 'Brazilian Shield (Carajás / Minas / Araxá)',
      tectZh: '太古宙亚马孙克拉通 + 白垩纪碱性碳酸岩筒 + 泛非期巴西利亚诺伟晶岩造山带',
      tectEn: 'Archean Amazonian Craton + Alkaline Carbonatite Pipes + Pegmatite Orogen',
      petroZh: '极高品位赤铁矿铁英岩(Itabirite)、风化碳酸岩红土壳、巨晶伟晶岩、玄武岩紫晶洞',
      petroEn: 'High-Grade Itabirite BIF, Weathered Carbonatite Laterite, Gem Pegmatite, Geodes',
      minerZh: '镜铁矿 Fe₂O₃、钡烧绿石(Bariopyrochlore)、西瓜碧玺、帝王托帕石、紫水晶',
      minerEn: 'Specular Hematite, Bariopyrochlore, Watermelon Tourmaline, Amethyst',
      oreMicZh: '镜铁矿针片状放射集合体强非均质深血红内反射；阿腊沙残余八面体烧绿石黄褐内反射',
      oreMicEn: 'Radiating specularite blades blood-red glow; octahedral pyrochlore in laterite',
      depZh: 'Carajás全球最高品位铁矿 · Salobo IOCG铜金 · Araxá占全球85%铌产量 · 米纳斯世界宝石之都',
      depEn: 'Carajás Supergiant Iron · Salobo IOCG · Araxá 85% World Niobium · Minas Gems'
    },

    // V. Oceania, Polar & Deep Oceans (35-40)
    {
      id: '35', regime: 'craton', lon: 119.0, lat: -25.0,
      nameZh: '西澳皮尔巴拉—伊尔岗克拉通', nameEn: 'Pilbara & Yilgarn Cratons (Western Australia)',
      tectZh: '地球最古老完整陆核(4.4 Ga冥古宙记录 + 太古宙花岗绿岩带 + 古元古代哈默斯利盆地)',
      tectEn: 'Oldest Intact Cratons: 4.4 Ga Jack Hills, Archean Greenstones & Hamersley Basin',
      petroZh: '杰克山含锆石砾岩、叠层石燧石、哈默斯利BIF、鬣刺科马提岩、格林布什锂伟晶岩',
      petroEn: 'Jack Hills Conglomerate, Stromatolite Chert, BIF, Spinifex Komatiite, Pegmatite',
      minerZh: '4.404 Ga冥古宙锆石、赤铁矿、锂辉石、镍黄铁矿、碲金矿 AuTe₂',
      minerEn: '4.404 Ga Hadean Zircon, Hematite, Spodumene, Pentlandite, Calaverite',
      oreMicZh: '卡尔古利高反射乳白碲金矿强非均质共生自然金；坎巴尔达科马提岩底层块状-海绵镍黄铁矿',
      oreMicEn: 'Creamy anisotropic calaverite + native gold; Kambalda basal massive-net Ni-sulfides',
      depZh: 'Hamersley最大出口铁矿 · Greenbushes第一硬岩锂矿 · Kalgoorlie金矿 · Kambalda科马提镍模式地',
      depEn: 'Hamersley BIF · Greenbushes #1 Hard-Rock Li · Kalgoorlie Au · Kambalda Komatiite Ni'
    },
    {
      id: '36', regime: 'rift', lon: 138.0, lat: -30.5,
      nameZh: '南澳奥林匹克坝与布罗肯希尔', nameEn: 'Gawler Craton & Broken Hill–Mt Isa (Australia)',
      tectZh: '中元古代陆内非造山花岗角砾岩筒裂谷 + 古元古代裂谷盆地麻粒岩相高级变质带',
      tectEn: 'Mesoproterozoic Anorogenic Breccia Complex + Granulite-Facies Rift Basin',
      petroZh: '富赤铁矿花岗热液角砾岩、A型花岗岩、高级变质石榴石蔷薇辉石片麻岩',
      petroEn: 'Hematite-Rich Granite Breccia, A-Type Granite, Garnet-Rhodonite Gneiss',
      minerZh: '赤铁矿、斑铜矿、辉铜矿、沥青铀矿、方铅矿、富铁闪锌矿、蔷薇辉石',
      minerEn: 'Hematite, Bornite, Chalcocite, Pitchblende, Galena, Marmatite, Rhodonite',
      oreMicZh: '赤铁矿角砾胶结斑铜矿与葡萄状沥青铀矿；布罗肯希尔粗粒方铅矿-闪锌矿120°变质退火结构',
      oreMicEn: 'Hematite breccia hosting bornite & pitchblende; Broken Hill coarse annealed Pb-Zn',
      depZh: 'Olympic Dam全球第一IOCG(Cu-U-Au-REE, 第一单体铀储量) · Broken Hill/Mt Isa巨型铅锌银',
      depEn: 'Olympic Dam #1 IOCG & Single-Deposit Uranium · Broken Hill/Mt Isa Giant Pb-Zn-Ag'
    },
    {
      id: '37', regime: 'subduction', lon: 145.0, lat: -8.0,
      nameZh: '巴布亚格拉斯伯格与新喀里多尼亚', nameEn: 'Grasberg, Lihir & New Caledonia (Melanesia)',
      tectZh: '澳-太碰撞年轻高隆升斑岩弧 + 新喀里多尼亚全球最大大洋地幔橄榄岩仰冲推覆体',
      tectEn: 'Arc-Continent Collision Uplift + Obducted Ultramafic Peridotite Nappe',
      petroZh: '富钾二长斑岩、磁铁矿矽卡岩、仰冲方辉橄榄岩与热带厚层红土风化壳',
      petroEn: 'Potassic Monzonite Porphyry, Magnetite Skarn, Harzburgite & Ni-Laterite Profile',
      minerZh: '斑铜矿、黄铜矿、自然金、硅镁镍矿(Garnierite)、含镍针铁矿',
      minerEn: 'Bornite, Chalcopyrite, Native Gold, Garnierite, Ni-Goethite',
      oreMicZh: '格拉斯伯格高铜金比斑铜矿-辉铜矿包裹微米明金；红土带胶状针铁矿与翠绿硅镁镍矿细脉',
      oreMicEn: 'Gold blebs inside bornite-chalcocite; colloform goethite & green garnierite veins',
      depZh: '印尼Grasberg全球第一金储量斑岩Cu-Au矿 · PNG Lihir火山口热液金 · 新喀世界级红土镍矿',
      depEn: 'Grasberg #1 Gold-Rich Porphyry Cu-Au · Lihir Geothermal Au · New Caledonia Laterite Ni'
    },
    {
      id: '38', regime: 'subduction', lon: 173.0, lat: -41.0,
      nameZh: '新西兰陶波火山带与阿尔卑斯断层', nameEn: 'Taupo Volcanic Zone & Alpine Fault (New Zealand)',
      tectZh: '斜向压扭右行走滑阿尔卑斯大断层 + 陶波弧后大陆裂谷超强地热流火山带',
      tectEn: 'Transpressional Dextral Alpine Fault + Taupo Back-Arc Geothermal Rift',
      petroZh: '断层糜棱岩与地震摩擦熔融假玄武玻璃、流纹熔结凝灰岩、现代热泉硅华(Sinter)',
      petroEn: 'Fault Mylonite & Pseudotachylyte, Rhyolite Ignimbrite, Active Silica Sinter',
      minerZh: '蛋白石/玉髓硅华、冰长石、自然金、辉锑矿 Sb₂S₃、雄黄',
      minerEn: 'Opaline Sinter, Adularia, Native Gold, Stibnite, Realgar',
      oreMicZh: '现代沸腾热泉管道水垢中可见胶状金银纳米颗粒与针状强非均质辉锑矿实时共沉淀',
      oreMicEn: 'Active geothermal scales precipitating colloform Au-Ag & anisotropic stibnite needles',
      depZh: '陶波香槟池浅成低温成矿活实验室 · 怀希Waihi低硫化金银矿 · Alpine Fault构造剖面',
      depEn: 'Taupo Active Epithermal Natural Lab · Waihi Au-Ag · Alpine Fault Exhumed Section'
    },
    {
      id: '39', regime: 'ocean', lon: 144.5, lat: 14.0,
      nameZh: '马里亚纳海沟与冲绳弧后海槽', nameEn: 'Mariana Trench & Okinawa Back-Arc Trough',
      tectZh: '古老太平洋洋壳陡倾俯冲最深海沟(-10,984 m) + 琉球陆缘初始张裂弧后海槽',
      tectEn: 'Steep Oceanic Subduction Challenger Deep (-10,984m) + Rifting Back-Arc Trough',
      petroZh: '前弧高镁安山玻安岩(Boninite)、蛇纹石泥火山、富铅锌银海底黑/白烟囱硫化物',
      petroEn: 'Forearc High-Mg Boninite, Serpentinite Mud Volcano, Back-Arc Sulfide Chimneys',
      minerZh: '顽火辉石、重晶石、闪锌矿、方铅矿、黝铜矿、硫砷铜矿',
      minerEn: 'Clinoenstatite, Barite, Sphalerite, Galena, Tetrahedrite, Enargite',
      oreMicZh: '冲绳海槽烟囱见胶状闪锌矿-方铅矿-银黝铜矿环带共生，为现代海底黑矿(Kuroko)活镜像',
      oreMicEn: 'Banded colloform sphalerite-galena-tetrahedrite chimneys mirroring Kuroko VMS',
      depZh: '冲绳海槽伊是名现代多金属硫化物(SMS) · 马里亚纳深俯冲壳幔物质循环圣地',
      depEn: 'Okinawa Trough Modern Kuroko-Style SMS · Mariana Trench Subduction Factory'
    },
    {
      id: '40', regime: 'ocean', lon: -128.0, lat: 8.0,
      nameZh: '东太平洋海隆与CCZ深海结核带', nameEn: 'East Pacific Rise & CCZ Abyssal Nodules',
      tectZh: '全球最快扩张洋中脊(15 cm/yr) + 4,500–5,500 m克拉里昂—克利珀顿深海断裂带平原',
      tectEn: 'Ultra-Fast Spreading Ridge + Clarion–Clipperton Abyssal Plain (4,500–5,500m)',
      petroZh: '玻璃壳枕状玄武岩、高温黑烟囱块状硫化物、深海远洋红粘土、多金属锰结核',
      petroEn: 'Glassy Pillow Basalt, Black Smoker Sulfides, Pelagic Clay, Polymetallic Nodules',
      minerZh: '水羟锰矿(Vernadite)、钡镁锰矿(Todorokite)、白铁矿 FeS₂、等轴古巴矿',
      minerEn: 'Vernadite, Todorokite, Marcasite, Isocubanite',
      oreMicZh: '多金属结核呈毫米级树轮状水羟锰矿-针铁矿同心叠层纹理；烟囱见矛状强非均质白铁矿双晶',
      oreMicEn: 'Dendritic concentric vernadite-goethite nodule layers; spear-twinned marcasite',
      depZh: 'CCZ深海多金属锰结核(Ni-Co-Cu-Mn储量超陆地总和!) · 21°N人类首次发现海底黑烟囱遗址',
      depEn: 'CCZ Abyssal Mn-Ni-Co-Cu Nodules · EPR 21°N Historic First Black Smoker Site'
    }
  ];

  const BY_ID = Object.create(null);
  LIST.forEach(p => { BY_ID[p.id] = p; });

  // ---------- Ultra-Fast 320x150 HD Pixel World Map Rasterizer (Uint32Array) ----------
  const LAND_POLYS = [
    [[-168,66],[-164,69],[-156,71],[-142,70],[-128,70],[-112,68],[-96,69],[-88,66],[-85,63],[-92,60],[-94,57],[-86,55],[-80,52],[-78,56],[-76,62],[-68,60],[-64,58],[-56,52],[-60,46],[-66,44],[-70,42],[-74,40],[-76,35],[-80,31],[-81,25],[-83,28],[-85,30],[-90,29],[-95,29],[-97,25],[-96,19],[-91,19],[-88,21],[-87,18],[-84,15],[-83,10],[-78,8],[-82,9],[-86,11],[-91,14],[-96,16],[-103,18],[-106,22],[-109,26],[-113,30],[-115,31],[-117,32],[-121,35],[-124,41],[-124,48],[-129,53],[-136,58],[-146,61],[-152,59],[-158,56],[-163,55],[-166,60],[-164,63]],
    [[-115,31.5],[-113,27],[-110,23],[-111.5,23],[-114.5,27],[-116.5,31]],
    [[-59,48],[-53,47],[-54,51],[-57,51]],
    [[-82,73],[-64,67],[-66,62.5],[-76,64],[-85,70]],
    [[-119,73],[-104,72],[-105,69],[-117,69]],
    [[-52,60],[-43,60],[-37,65],[-25,70],[-17,77],[-24,82],[-44,82],[-62,78],[-58,72],[-54,66]],
    [[-84.5,22],[-74.5,20],[-76,21.5],[-83.5,23]],
    [[-74,18.2],[-68.4,18.3],[-69.5,19.8],[-73.5,19.8]],
    [[-78,9],[-74,11],[-70,12],[-62,10.5],[-54,6],[-50,2],[-47,0],[-41,-3],[-35,-6],[-35,-10],[-39,-15],[-41,-22],[-48,-26],[-53,-33],[-58,-38],[-64,-42],[-66,-47],[-68,-54],[-73,-54],[-75,-46],[-73,-38],[-71,-30],[-71,-18],[-77,-12],[-81,-5],[-80,1],[-78,6]],
    [[-9.2,37],[-9.2,43],[-2,43.3],[-4.5,48],[2,51],[7,53.5],[10,55.5],[12,56],[10,58],[5,60],[9,64],[16,69],[28,71],[38,68],[46,67],[60,69],[60,50],[50,47],[40,47],[34,45.5],[29,46],[28,41],[24,37.5],[20,39],[18,43],[14,45.5],[12.5,44.5],[16.5,40.5],[15.5,38],[12,42],[9,44.2],[5,43.2],[1,41],[-2,37],[-6,36]],
    [[-5.5,50],[1.5,51.2],[1,53.5],[-2,58.5],[-6,57.5],[-4,53.5]],
    [[-10,51.8],[-6,52.2],[-6,55.2],[-9.5,55]],
    [[-24,64],[-14,64],[-14,66.4],[-23.5,66.2]],
    [[-17,15],[-16,22],[-13,28],[-9,32],[-5.5,35.8],[3,36.8],[10.5,37],[11.5,33.5],[20,32],[26,31.3],[32.5,31.2],[34.5,27],[38,20],[43,12.5],[51,12],[49,5],[42,-1],[40,-8],[40,-15],[35,-24],[31,-30],[26,-34],[18.5,-34.2],[15,-26],[13,-16],[12,-6],[9,4],[3,6.2],[-4,5],[-11,6],[-16,11]],
    [[44,-25],[47,-25],[50,-14],[48.5,-12],[44.5,-18]],
    [[26.5,40],[36,36.8],[41,42],[48,46],[60,50],[60,68],[72,72],[88,74],[105,77.5],[124,73.5],[142,72],[168,67],[177,65.5],[170,60],[162,56],[157,51],[160,58],[150,60],[141,54],[137,46],[131,42],[129,35.2],[126,35.2],[126.5,38],[124,40],[121.5,39],[120,37],[122.5,37],[119.5,34.5],[122,31],[120.5,26],[115,22.5],[108.5,21],[109.2,13],[105,9],[102,13],[100,12.5],[103.8,1.5],[100.2,5.5],[98,16],[92,22],[87.5,21.5],[80,14],[77.5,8],[73,16],[70,22.5],[66.5,25.2],[58,25.2],[55,26.5],[49.5,29.5],[53,24.5],[59.5,22.5],[53,16],[44,12.8],[39,21],[35,28.5],[36,36],[26.5,37]],
    [[108.6,18.3],[111,18.4],[110.8,20],[108.8,19.8]],
    [[120.2,22],[121.9,22.2],[122,25.2],[120.8,25.2]],
    [[79.8,6],[81.8,6.5],[81.5,9.5],[80,9.5]],
    [[130,31.2],[131.8,31.5],[131.8,33.8],[129.8,33.5]],
    [[131,34],[136,34.5],[140.5,35.5],[141.5,41],[140,41],[138,37.5],[134,35.5],[131,34.5]],
    [[140.2,41.8],[145.5,43.3],[144,45],[141.5,45.4],[140,43]],
    [[142,46.5],[143.5,46.5],[143.5,54],[142,54]],
    [[120,18.4],[122.5,18],[122.5,14],[120.2,14]],
    [[123.5,12.5],[126.2,10],[126,6],[123,7],[123,11]],
    [[95.3,5.5],[105.5,-5.8],[103.5,-5.8],[95.2,2.2]],
    [[106,-6.5],[114.5,-8.5],[114.2,-7.2],[106,-6]],
    [[109,1.2],[115.5,6.8],[119,5],[117.2,-3.2],[111,-3.2]],
    [[119,-5.2],[121,-2],[125,1.2],[121,1.2],[119,-1.2]],
    [[131.5,-1.8],[141,-2.8],[150.5,-10.2],[146.5,-9.5],[137.5,-5.2],[131,-3]],
    [[114,-22],[121,-18],[129,-14],[132,-11.5],[136.5,-15],[141,-17],[142.5,-10.8],[146.5,-18.5],[151,-24],[153.5,-28.5],[150,-37.5],[144,-38.5],[138,-35.5],[132,-32],[124,-34],[115,-34.2],[113,-26]],
    [[144.8,-40.8],[148.2,-41],[147.2,-43.6],[145.2,-43]],
    [[172.8,-34.5],[178,-37.6],[175.5,-41.4],[173.8,-40.8],[174,-37]],
    [[166.8,-46.2],[171,-45],[174,-41.4],[171.2,-41.6]],
    [[164,-20.2],[167,-22.2],[166.5,-22.6],[163.6,-20.5]],
    [[-180,-65],[-120,-64.5],[-72,-63.5],[-62,-62],[-56,-64],[-10,-64.5],[45,-64],[110,-64.5],[165,-65],[180,-65],[180,-68],[-180,-68]]
  ];

  const WATER_HOLES = [
    [[28,41.5],[34,42],[41.5,41.5],[41,44],[36,45.2],[31,46.2],[28.5,44.5]],
    [[47,45.5],[52.5,46],[54,42],[53.5,37.2],[49.5,37.2],[49,41.5]],
    [[-92,46.8],[-84.5,46.5],[-85,48.5],[-90.5,48.2]],
    [[-87.5,42],[-82,43.5],[-82,46],[-87.5,45.5]]
  ];

  const TECTONIC_LINES = [
    { hex: '#38bdf8', coords: [[-20,72],[-24,65],[-32,52],[-29,38],[-42,20],[-38,8],[-14,0],[-14,-18],[-12,-38],[-6,-52]] },
    { hex: '#38bdf8', coords: [[-109,23],[-104,10],[-103,0],[-110,-18],[-114,-35],[-118,-54]] },
    { hex: '#38bdf8', coords: [[44,12],[60,12],[68,-10],[70,-25],[50,-42]] },
    { hex: '#38bdf8', coords: [[70,-25],[95,-42],[135,-52]] },
    { hex: '#34d399', coords: [[41,12],[38,6],[36,-2],[34,-12],[35,-20]] },
    { hex: '#34d399', coords: [[34,28],[38,21],[43,13]] },
    { hex: '#c084fc', coords: [[-6,36],[8,46],[22,42],[36,39],[48,35],[62,33],[75,35],[86,29],[96,26],[98,16],[104,-5]] },
    { hex: '#f87171', coords: [[162,56],[150,46],[143,36],[145,20],[144,12],[127,12],[128,2],[148,-6],[175,-20],[176,-42]] },
    { hex: '#f87171', coords: [[-165,54],[-140,58],[-126,48],[-122,36],[-106,18],[-86,10],[-79,-2],[-72,-18],[-72,-36],[-75,-50]] }
  ];

  // Precompute bounding boxes per polygon to accelerate point-in-poly 8x!
  const POLY_BOUNDS = LAND_POLYS.map(poly => {
    let x0 = 999, x1 = -999, y0 = 999, y1 = -999;
    for (let i = 0; i < poly.length; i++) {
      const x = poly[i][0], y = poly[i][1];
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return { poly, x0, x1, y0, y1 };
  });

  function hexToABGR(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return (255 << 24) | (b << 16) | (g << 8) | r;
  }

  function pointInPoly(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  function lonLatToPct(lon, lat) {
    const xPct = ((lon + 180) / 360) * 100;
    const yPct = ((82 - lat) / 148) * 100;
    return [Math.max(1.5, Math.min(98.5, xPct)), Math.max(3, Math.min(97, yPct))];
  }

  let cachedMapDataURL = null;

  function getWorldMapDataURL() {
    if (cachedMapDataURL) return cachedMapDataURL;
    if (typeof document === 'undefined') return '';

    const canvas = document.createElement('canvas');
    canvas.width = MAP_COLS;
    canvas.height = MAP_ROWS;
    const ctx = canvas.getContext('2d');
    const imgData = ctx.createImageData(MAP_COLS, MAP_ROWS);
    const buf = new Uint32Array(imgData.data.buffer);

    const mask = new Uint8Array(MAP_COLS * MAP_ROWS);
    const dist = new Uint8Array(MAP_COLS * MAP_ROWS);
    dist.fill(9);
    const q = new Int32Array(MAP_COLS * MAP_ROWS);
    let qTail = 0;

    for (let r = 0; r < MAP_ROWS; r++) {
      const lat = 82 - ((r + 0.5) / MAP_ROWS) * 148;
      for (let c = 0; c < MAP_COLS; c++) {
        const lon = ((c + 0.5) / MAP_COLS) * 360 - 180;
        let hit = false;
        for (let i = 0; i < POLY_BOUNDS.length; i++) {
          const b = POLY_BOUNDS[i];
          if (lon >= b.x0 && lon <= b.x1 && lat >= b.y0 && lat <= b.y1 && pointInPoly(lon, lat, b.poly)) {
            hit = true; break;
          }
        }
        if (hit) {
          for (let h = 0; h < WATER_HOLES.length; h++) {
            if (pointInPoly(lon, lat, WATER_HOLES[h])) { hit = false; break; }
          }
        }
        if (hit) {
          const idx = r * MAP_COLS + c;
          mask[idx] = 1;
          dist[idx] = 0;
          q[qTail++] = idx;
        }
      }
    }

    // Fast BFS bathymetry
    let qHead = 0;
    while (qHead < qTail) {
      const idx = q[qHead++];
      const nd = dist[idx] + 1;
      if (nd > 5) continue;
      const r = (idx / MAP_COLS) | 0;
      const c = idx - r * MAP_COLS;
      const neighbors = [
        r > 0 ? idx - MAP_COLS : -1,
        r < MAP_ROWS - 1 ? idx + MAP_COLS : -1,
        r * MAP_COLS + ((c + MAP_COLS - 1) % MAP_COLS),
        r * MAP_COLS + ((c + 1) % MAP_COLS)
      ];
      for (let k = 0; k < 4; k++) {
        const ni = neighbors[k];
        if (ni >= 0 && dist[ni] > nd) {
          dist[ni] = nd;
          q[qTail++] = ni;
        }
      }
    }

    // Pre-encoded ABGR palette
    const C = {
      shadow: hexToABGR('#132e45'), s1: hexToABGR('#52b2d6'), s2: hexToABGR('#429ec4'),
      s3a: hexToABGR('#2f82ab'), s3b: hexToABGR('#3890ba'),
      s4a: hexToABGR('#226991'), s4b: hexToABGR('#29759e'),
      s5a: hexToABGR('#1c577d'), s5b: hexToABGR('#21618a'),
      wave: hexToABGR('#235e85'), deepHi: hexToABGR('#21567a'), deep: hexToABGR('#18496d'),
      iceA: hexToABGR('#e6eff7'), iceB: hexToABGR('#d3e1ed'), snow: hexToABGR('#f7f5f0'),
      mtnA: hexToABGR('#9e8873'), mtnB: hexToABGR('#86715d'),
      desA: hexToABGR('#e3c283'), desB: hexToABGR('#d1aa68'),
      forA: hexToABGR('#3d7f4d'), forB: hexToABGR('#2f6b3e'),
      riftA: hexToABGR('#9bb35e'), riftB: hexToABGR('#859e4c'),
      taiA: hexToABGR('#5a8258'), taiB: hexToABGR('#4a6e4c'),
      plnA: hexToABGR('#7cb364'), plnB: hexToABGR('#699e55')
    };

    for (let r = 0; r < MAP_ROWS; r++) {
      const lat = 82 - ((r + 0.5) / MAP_ROWS) * 148;
      for (let c = 0; c < MAP_COLS; c++) {
        const idx = r * MAP_COLS + c;
        const lon = ((c + 0.5) / MAP_COLS) * 360 - 180;
        const dither = (r + c) & 1;

        if (mask[idx] === 0) {
          const d = dist[idx];
          if (d === 1) {
            buf[idx] = ((r > 0 && mask[idx - MAP_COLS] === 1) || (c > 0 && mask[idx - 1] === 1)) ? C.shadow : C.s1;
          } else if (d === 2) buf[idx] = C.s2;
          else if (d === 3) buf[idx] = dither ? C.s3a : C.s3b;
          else if (d === 4) buf[idx] = dither ? C.s4a : C.s4b;
          else if (d === 5) buf[idx] = dither ? C.s5a : C.s5b;
          else if (r % 12 === 0 && (c + r * 3) % 11 === 0) buf[idx] = C.wave;
          else buf[idx] = (Math.abs(lat) > 60 && dither) ? C.deepHi : C.deep;
          continue;
        }

        if (lat > 66 || lat < -60 || (lon > -66 && lon < -17 && lat > 60)) {
          buf[idx] = dither ? C.iceA : C.iceB;
        } else if (
          (lon > 71 && lon < 103 && lat > 27 && lat < 39.5) ||
          (lon > -77 && lon < -64 && lat > -52 && lat < 9 && (lon < -67.5 || lat > -15)) ||
          (lon > -124 && lon < -104 && lat > 32 && lat < 60) ||
          (lon > 5 && lon < 25 && lat > 43 && lat < 48) ||
          (lon > 44 && lon < 58 && lat > 29 && lat < 38) ||
          (lon > 58 && lon < 62.5 && lat > 52 && lat < 67)
        ) {
          buf[idx] = ((r * 7 + c * 11) % 6 === 0) ? C.snow : (dither ? C.mtnA : C.mtnB);
        } else if (
          (lon > -17 && lon < 60 && lat > 14 && lat < 33) ||
          (lon > 115 && lon < 142 && lat > -31 && lat < -18) ||
          (lon > 54 && lon < 109 && lat > 37 && lat < 46.5) ||
          (lon > 15 && lon < 26 && lat > -29 && lat < -18)
        ) {
          buf[idx] = dither ? C.desA : C.desB;
        } else if (
          (lon > -74 && lon < -47 && lat > -12 && lat < 6) ||
          (lon > 11 && lon < 31 && lat > -8 && lat < 6) ||
          (lon > 95 && lon < 151 && lat > -10 && lat < 20)
        ) {
          buf[idx] = dither ? C.forA : C.forB;
        } else if (lon > 33 && lon < 42 && lat > -12 && lat < 11) {
          buf[idx] = dither ? C.riftA : C.riftB;
        } else if (lat > 52) {
          buf[idx] = dither ? C.taiA : C.taiB;
        } else {
          buf[idx] = dither ? C.plnA : C.plnB;
        }
      }
    }

    // Draw pixelated tectonic boundaries onto buffer
    TECTONIC_LINES.forEach(line => {
      const col = hexToABGR(line.hex);
      for (let i = 0; i < line.coords.length - 1; i++) {
        let x0 = Math.round(((line.coords[i][0] + 180) / 360) * MAP_COLS);
        let y0 = Math.round(((82 - line.coords[i][1]) / 148) * MAP_ROWS);
        const x1 = Math.round(((line.coords[i + 1][0] + 180) / 360) * MAP_COLS);
        const y1 = Math.round(((82 - line.coords[i + 1][1]) / 148) * MAP_ROWS);
        const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
        let err = dx - dy, step = 0;
        while (true) {
          if ((step & 1) === 0 && x0 >= 0 && x0 < MAP_COLS && y0 >= 0 && y0 < MAP_ROWS) {
            buf[y0 * MAP_COLS + x0] = col;
          }
          if (x0 === x1 && y0 === y1) break;
          const e2 = 2 * err;
          if (e2 > -dy) { err -= dy; x0 += sx; }
          if (e2 < dx) { err += dx; y0 += sy; }
          step++;
        }
      }
    });

    ctx.putImageData(imgData, 0, 0);
    cachedMapDataURL = canvas.toDataURL('image/png');
    return cachedMapDataURL;
  }

  return {
    MAP_COLS,
    MAP_ROWS,
    REGIMES,
    LIST,
    BY_ID,
    lonLatToPct,
    getWorldMapDataURL
  };
})();
