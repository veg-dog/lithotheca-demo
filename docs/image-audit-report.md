# geo-cards 图像全量质检报告 / Full 92-Asset Visual & Geological QA Report

- **审核日期 / Audit Date**: 2026-12-10
- **初审模型 / Primary Auditor**: DeepSeek Vision (`qwen-token-plan-cn::deepseek-v4.1-flash`, via `dsh_run`, 6 batches)
- **复核机制 / Verification**: 主代理 + 独立多模态视觉复核全部 6 项 `REDO` 候选，剔除 3 项过严误杀（`muzo_trapiche`、`ccz_mn_nodule`、`epr_pillow_vent`）
- **审核范围 / Scope**: 全部 **92 张** Nano Banana 2.1 现有资产（80 张手标本 `assets/cards/hand/*.webp` + 2 张镜下图 `assets/cards/micro/*.webp` + 10 张卡包封面 `assets/packs/*.webp`）

---

## 1. 总览统计 / Executive Summary

### 第二轮返工复审后终态 / Post-Rework Final Status (38 Non-PASS Regenerated via Nano Banana 2.1)

| 资产类型 / Asset Tier | 总数 / Total | PASS (通过) | 轻度 WARN | **REDO** | 可用率 / Usable Rate |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 手标本 / Hand Specimens (`hand/*.webp`) | 80 | **70** *(↑ +24)* | 10 | **0** *(↓ -3)* | **100.0%** |
| 矿相镜下 / Ore Microscopy (`micro/*.webp`) | 2 | **2** *(↑ +1)* | 0 | **0** | **100.0%** |
| 卡包封面 / Booster Covers (`packs/*.webp`) | 10 | **8** *(↑ +1)* | 2 | **0** | **100.0%** |
| **合计 / Grand Total** | **92** | **80 (87.0%)** | **12 (13.0%)** | **0 (0%)** | **100.0%** |

> [!TIP]
> **全量返工圆满收官**：全部 **38 张**非 PASS 资产已分 3 批（13 + 13 + 12）通过 Flow `nano2` 定制提示词重绘、Lanczos WebP 双档压缩替换，并全部通过 **DeepSeek Vision 二次复审**：**PASS 率从 58.7% 跃升至 87.0%（80/92），REDO 归零（0/92），矿相镜下 2/2 全 PASS，零文字/零水印/零假卡框**。

### 第一轮初审基线 / Round-1 Baseline (Before Rework)

| 资产类型 / Asset Tier | 总数 / Total | PASS (初审) | WARN (初审) | REDO (初审确认) | 返工总数 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 手标本 / Hand Specimens (`hand/*.webp`) | 80 | 46 | 31 | 3 | 34 |
| 矿相镜下 / Ore Microscopy (`micro/*.webp`) | 2 | 1 | 1 | 0 | 1 |
| 卡包封面 / Booster Covers (`packs/*.webp`) | 10 | 7 | 3 | 0 | 3 |
| **合计 / Grand Total** | **92** | **54 (58.7%)** | **35 (38.0%)** | **3 (3.3%)** | **38** |

---

## 1.5 第二轮 38 张返工复审明细 / Round-2 Rework Re-Audit Ledger (38 Assets)

- **Wave 1 (13 张 — 6 PASS / 7 轻度 WARN / 0 REDO)**：`micro/dabie_eclogite` (**PASS**)、`packs/basic` (**PASS**)、`jack_hills_zircon` (**PASS**)、`dabie_eclogite` (**PASS**)、`escondida_covellite` (**PASS**)、`guinea_bauxite` (**PASS**)；`burgess_anomalocaris` / `chicxulub_kp` / `atacama_li_brine` / `packs/soul` / `packs/collision` / `iceland_spar` / `morocco_trilobite`（全部旧硬伤已解除，仅剩轻度风格化细节 → 轻度 **WARN**）。
- **Wave 2 (13 张 — 9 PASS / 4 轻度 WARN / 0 REDO)**：`jiaodong_gold`、`nanling_wolframite`、`qulong_adakite`、`koktokay_pegmatite`、`mogok_painite`、`urals_platinum`、`semail_ophiolite`、`sar_cheshmeh_cu`、`rio_tinto_vms` 全部升级 **PASS**；`bayan_obo_ree` / `gannan_hree` / `hishikari_electrum` / `norilsk_pge` 为轻度 **WARN**。
- **Wave 3 (12 张 — 11 PASS / 1 轻度 WARN / 0 REDO)**：`almaden_mercury`、`bushveld_merensky`、`witwatersrand_banket`、`sudbury_shatter`、`araxa_pyrochlore`、`broken_hill_pbzn`、`grasberg_cuau`、`taupo_sinter`、`mariana_boninite`、`okinawa_chimney`、`epr_pillow_vent` 全部升级 **PASS**；仅 `red_dog_sedex` 为轻度 **WARN**。

---

## 2. 确认必须重做清单 / Confirmed REDO List (3 Cards)

以下 3 张均经 DeepSeek 初审 + 独立视觉复核双重确认，存在会误导地质学习的硬伤，附可直接用于 `gflow` `nano2` 的改进方向：

| # | 文件 / File | 标本名称 / Specimen | 确认硬伤 / Confirmed Flaw | 提示词修正方向 / Prompt Fix |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `assets/cards/hand/burgess_anomalocaris.webp` | 伯吉斯页岩寒武纪奇虾碳膜化石 | 做成了厚重闪亮的 **3D 银金金属浮雕**，违背伯吉斯页岩经典的 **二维压扁碳膜保存（2D carbonaceous compression）** 特征 | 明确要求“平贴在光滑深灰劈理页岩面上的极薄二维银灰/黑碳质压膜化石，零三维凸起、零金属雕塑感” |
| 2 | `assets/cards/hand/chicxulub_kp.webp` | 希克苏鲁伯 K-Pg 铱异常冲击角砾岩 | 画面带 **霓虹橙发光带、湿润树脂光泽与漂浮火星**，像奇幻岩浆道具而非干态苏维岩岩芯与白垩-古近系黏土界线 | 明确要求“干燥哑光、切面平整的灰褐色多成分苏维岩钻孔岩芯（含棱角灰岩碎屑与哑光暗色熔融角砾）+ 一条极薄哑光棕灰 K-Pg 黏土界线，无任何发光/火星/湿润反光” |
| 3 | `assets/cards/hand/atacama_li_brine.webp` | 南美锂三角高原盐沼多边形富锂盐壳 | 画成了孤立石盐晶簇伴 **类似萤石的蓝绿色宝石晶体**——盐湖锂溶于卤水而非绿宝石矿物，也缺少多边形盐壳与卤水 | 明确要求“粗粝灰白色多边形干裂盐壳手标本（石盐脊 + 表面凹坑中自然浅青绿色液体卤水），绝对不要任何绿色晶体/宝石” |

---

## 3. 复核纠偏记录 / False-Positive REDOs Rescued (3 Cards)

| 文件 / File | DeepSeek 初判 | 复核终判 | 纠偏原因 / Why Rescued |
| :--- | :---: | :---: | :--- |
| `hand/muzo_trapiche.webp` | REDO | **PASS** | 中心黑色六边形实为穆佐达碧兹祖母绿经典的暗色碳质核，并非穿孔；立方黄铁矿具真实晶面条纹，黑色页岩围岩准确。 |
| `hand/ccz_mn_nodule.webp` | REDO | **PASS** | 剖面中心是经典的**深海鲨鱼齿结核核心** + 同心铁锰生长纹层，并非“树桩年轮伪化石”，属于教科书级 CCZ 多金属锰结核标本。 |
| `hand/epr_pillow_vent.webp` | REDO | **WARN** | 外壳实为完整贝壳状断口淬冷黑玻璃壳（并非缺失玻璃壳），但玻璃壳偏厚且内侧白铁矿/黄铁矿晶簇略显晶洞化，降级为 `WARN`。 |

---

## 4. 值得优先微调的 WARN 精选 / Notable WARN Items (Optional Future Polish)

36 张 `WARN` 均可正常用于图鉴展示；若未来顺手精修，优先关注以下几张教学辨识度关联度较高的卡片：
- `hand/iceland_spar.webp`（冰洲石）：外形偏立方块而非典型 75°/105° 菱面体，双折射重影不够突出。
- `hand/morocco_trilobite.webp`（摩洛哥棘三叶虫）：围岩偏浅米黄多孔灰岩，棘刺排列偏规整，改暗灰泥盆纪灰岩更贴切。
- `hand/jack_hills_zircon.webp`（杰克山碎屑锆石）：偏宝石切面感，改为磨圆短柱碎屑颗粒更严谨。
- `hand/guinea_bauxite.webp`（几内亚豆鲕状铝土矿）：切面同心环带偏玛瑙抛光感，自然土状豆鲕更真实。
- `hand/gannan_hree.webp`（赣南离子吸附稀土风化壳）：粘土质感偏弱，略像多孔风化砂岩。
- `micro/dabie_eclogite.webp`（大别榴辉岩镜下）：石榴石中心呈白泡团块状，可优化为更清晰的柯石英石英假象放射张裂纹。
- `packs/basic.webp`、`packs/soul.webp`、`packs/collision.webp`：完全无乱码文字，仅主题辨识度可进一步强化。

---

## 5. 全部 92 张逐项明细 / Complete 92-Asset Ledger

### A. 手标本 / Hand Specimens (`assets/cards/hand/*.webp`, 80)

| # | ID | 终判 / Verdict | 质检简评 / Audit Note |
| :---: | :--- | :---: | :--- |
| 1 | `jack_hills_zircon` | WARN | 琥珀橙色与环带对，但外形偏宝石切面而非碎屑四方柱/磨圆粒 |
| 2 | `dabie_eclogite` | WARN | 红石榴石+绿辉石配色准确，饱和度偏高，成束棕红针晶略理想化 |
| 3 | `escondida_covellite` | WARN | 靛蓝铜蓝与硫化物组合准确，蓝紫晕彩略过艳 |
| 4 | `muzo_trapiche` | **PASS** | *(复核)* 六方绿柱石+六射黑辐条+暗色六边形碳质核+带条纹立方黄铁矿，优秀 |
| 5 | `morocco_trilobite` | WARN | 三叶虫头胸尾结构完整，棘刺略机械对称，浅米黄多孔围岩偏亮 |
| 6 | `bayan_obo_ree` | WARN | 磁铁矿+紫萤石+碳酸盐基质在，氟碳铈矿偏宝石形态、辨识度弱 |
| 7 | `jiaodong_gold` | WARN | 裂隙自然金分布合理，金网略偏密 |
| 8 | `qinling_moly` | PASS | 铅灰片状/玫瑰花状辉钼矿+石英网脉，标准 |
| 9 | `dexing_porphyry` | PASS | 钾化斑岩+黄铜矿细脉+紫晕斑铜矿，吻合 |
| 10 | `daye_skarn` | PASS | 暗红石榴石+黄绿透辉石矽卡岩，构图佳 |
| 11 | `nanling_wolframite` | WARN | 黑钨矿偏短柱，萤石色带略花哨 |
| 12 | `gannan_hree` | WARN | 褐黄铁染风化壳可辨，但偏砂岩多孔感、粘土质感弱 |
| 13 | `panzhihua_vti` | PASS | 暗金属条带状钒钛磁铁矿-辉长岩，构造合理 |
| 14 | `wanshan_cinnabar` | PASS | 鲜红穿插双晶辰砂+白色白云石/石英，准确 |
| 15 | `qulong_adakite` | WARN | 斑岩+黄铜矿准确，紫晕过艳、辉钼矿辨识较弱 |
| 16 | `luobusa_chromite` | PASS | 黑色豆荚状铬铁矿嵌绿色橄榄岩，结构准确 |
| 17 | `jinchuan_ni` | PASS | 黄铜色海绵陨铁状硫化物包裹暗色橄榄石，典型 |
| 18 | `qarhan_carnallite` | PASS | 粉白半透明立方盐晶，符合蒸发岩特征 |
| 19 | `koktokay_pegmatite` | WARN | 锂辉石偏粉，云母簇排布略失真 |
| 20 | `tarim_basalt` | PASS | 暗色玄武岩+深钻岩心，切面微纹略奇特（PASS/WARN 边缘） |
| 21 | `hokuroku_kuroko` | PASS | 黑闪锌矿+方铅矿+黄铜矿+白色重晶石，吻合 |
| 22 | `hishikari_electrum` | WARN | 白色玉髓/冰长石+金脉条带符合，纹带略规整 |
| 23 | `mogok_painite` | WARN | 深红六方柱+白色大理岩吻合，伴生红宝石独立表现弱 |
| 24 | `hpakan_jadeite` | PASS | 开窗帝王绿翡翠原石，皮壳真实，构图干净 |
| 25 | `norilsk_pge` | WARN | 铜黄块状磁黄铁矿鲜亮，局部浅色小滴略突兀 |
| 26 | `siberian_traps` | PASS | 深色气孔溢流玄武岩，熔岩质感合理 |
| 27 | `urals_platinum` | WARN | 银白铂块+黑色铬铁矿合理，结核包裹感较弱 |
| 28 | `urals_demantoid` | PASS | 翠榴石火彩+孔雀石皮壳，效果好 |
| 29 | `muruntau_gold` | PASS | 自然金+银白毒砂+石英脉+黑色炭质板岩，吻合 |
| 30 | `kazakh_uranium` | PASS | 黑色卷状前锋+红黄氧化砂岩带，清晰准确 |
| 31 | `semail_ophiolite` | WARN | 橄榄岩+辉长条带合理，剖面层位展现较局部 |
| 32 | `sar_cheshmeh_cu` | WARN | 黄铜矿+辉钼矿脉吻合，青灰光泽偏斑铜矿 |
| 33 | `kiruna_ioa` | PASS | 黑色金属磁铁矿+淡绿氟磷灰石，吻合 |
| 34 | `kola_loparite` | PASS | 樱红异性石+黑色铈铌钙钛矿+浅色霞石正长岩，吻合 |
| 35 | `bor_enargite` | PASS | 多孔硅岩+黑色硫砷铜矿+靛蓝铜蓝，吻合 |
| 36 | `alpine_blueschist` | PASS | 深靛蓝片理蓝闪石+红色石榴石，特征准确 |
| 37 | `lubin_kupferschiefer` | PASS | 黑色纹层页岩含铜蓝紫硫化物条带，合理 |
| 38 | `erzgebirge_greisen` | PASS | 银灰铁锂云母+黑亮锡石+石英，符合 |
| 39 | `rio_tinto_vms` | WARN | 胶状黄铁矿+红斑铁帽，略偏火山岩质感 |
| 40 | `almaden_mercury` | WARN | 辰砂与银白自然汞滴清楚，汞滴偏圆略像人工摆放 |
| 41 | `cornwall_cassiterite` | PASS | 黑褐锡石+黄铜矿+黑电气石针晶，准确 |
| 42 | `siccar_unconformity` | PASS | 直立杂砂岩与缓倾红砂岩角度不整合清晰 |
| 43 | `iceland_spar` | WARN | 晶体偏立方而非菱面体，双折射重影不够明显 |
| 44 | `tag_black_smoker` | PASS | 环带黑烟囱横截面+黄铜矿内环，构图佳 |
| 45 | `bushveld_merensky` | WARN | 铬铁矿薄层辨识略弱，暗部偏黑 |
| 46 | `witwatersrand_banket` | WARN | 石英卵石偏大、可见金颗粒略密 |
| 47 | `rossing_alaskite` | PASS | 粉白白岗岩+烟晶，特征基本准确 |
| 48 | `tsumeb_dioptase` | PASS | 翠绿菱面体翠铜矿晶簇+白方解石，鲜活 |
| 49 | `katanga_carrollite` | PASS | 镜银八面体硫铜钴矿+丝绒孔雀石，准确 |
| 50 | `kamoa_chalcocite` | PASS | 灰黑辉铜矿+紫晕斑铜矿嵌粉砂岩，符合 |
| 51 | `lengai_carbonatite` | PASS | 黑钠碳酸岩绳状熔岩+边缘白化风化壳，准确 |
| 52 | `merelani_tanzanite` | PASS | 蓝紫带条纹坦桑石晶柱，局部酒红三色性好 |
| 53 | `obuasi_gold` | PASS | 黑石墨剪切带+石英脉+明金+针状毒砂，准确 |
| 54 | `guinea_bauxite` | WARN | 切面同心豆鲕过规整偏玛瑙抛光感 |
| 55 | `bou_azzer_cobalt` | PASS | 银白立方砷钴矿+艳粉放射状钴华，准确 |
| 56 | `sudbury_shatter` | WARN | 放射羽纹近似震裂锥，锥面立体感可加强 |
| 57 | `athabasca_pitchblende` | PASS | 沥青光泽黑色葡萄状沥青铀矿+黄橙色次生壳 |
| 58 | `viburnum_mvt` | PASS | 银灰方铅矿+琥珀闪锌矿+紫萤石+白鞍状白云石齐全 |
| 59 | `keweenaw_copper` | PASS | 铜红树枝状自然铜+玄武岩+绿帘石，准确 |
| 60 | `red_dog_sedex` | WARN | 纹层带略规整偏玛瑙化，底板裁切偏硬 |
| 61 | `burgess_anomalocaris` | **REDO** | *(双重确认)* 做成 3D 银金金属浮雕，违背 2D 碳膜压扁化石特征 |
| 62 | `carlin_jasperoid` | PASS | 深色碧玉岩角砾+红橙雄黄/雌黄+细粒黄铁矿 |
| 63 | `bingham_porphyry` | PASS | 钾长石+紫晕斑铜矿+黄铜矿+星点辉钼矿，准确 |
| 64 | `chicxulub_kp` | **REDO** | *(双重确认)* 霓虹橙发光带+湿润树脂感+火星特效，缺乏干态苏维岩与黏土界线 |
| 65 | `fresnillo_ruby_silver` | PASS | 深红透光柱状深红银矿+白色方解石，准确 |
| 66 | `fruta_del_norte_au` | PASS | 粉色菱锰矿/蔷薇辉石纹层+玉髓+自然金，吻合 |
| 67 | `atacama_li_brine` | **REDO** | *(双重确认)* 画成带蓝绿宝石晶体的孤立盐簇，无多边形盐壳与青绿卤水 |
| 68 | `carajas_specularite` | PASS | 银灰镜面片状镜铁矿晶簇+铁英岩，准确 |
| 69 | `araxa_pyrochlore` | WARN | 琥珀八面体烧绿石符合，橙色锈壳略鲜亮 |
| 70 | `kambalda_komatiite` | PASS | 深色基质含鬣刺状橄榄石骸晶+底部硫化物团，符合 |
| 71 | `olympic_dam_iocg` | PASS | 暗红赤铁矿角砾+斑铜矿紫晕+金点，准确 |
| 72 | `broken_hill_pbzn` | WARN | 粉红蔷薇辉石偏宝石化，黑闪锌矿特征稍弱 |
| 73 | `grasberg_cuau` | WARN | 紫斑铜矿+黄铜矿+自然金合理，紫金反差略夸张 |
| 74 | `new_caledonia_garnierite` | PASS | 苹果绿葡萄状硅镁镍矿嵌褐铁矿风化壳，准确 |
| 75 | `taupo_sinter` | WARN | 硅华+橙色硫化物壳层好，局部黄色结壳略拟晶化 |
| 76 | `alpine_pseudotachylyte` | PASS | 漆黑玻璃质摩擦熔融注入脉切穿灰白糜棱岩，准确 |
| 77 | `mariana_boninite` | WARN | 暗色玻璃基底+针柱辉石斑晶（无斜长石）符合，辉石色偏浅 |
| 78 | `okinawa_chimney` | WARN | 闪锌矿+重晶石+硫化物组合符合，多孔烟囱筒体形态较弱 |
| 79 | `ccz_mn_nodule` | **PASS** | *(复核)* 剖开球状锰结核含典型鲨鱼齿核心+同心铁锰生长纹层，精准 |
| 80 | `epr_pillow_vent` | **WARN** | *(复核)* 具备完整淬冷黑玻璃壳，但玻璃壳偏厚、内侧白铁矿晶簇略夸张 |

### B. 矿相镜下图 / Ore Microscopy (`assets/cards/micro/*.webp`, 2)

| # | ID | 终判 / Verdict | 质检简评 / Audit Note |
| :---: | :--- | :---: | :--- |
| 81 | `micro/jinchuan_ni` | **PASS** | 古铜色磁黄铁矿网状+奶白镍黄铁矿火焰+黄铜色黄铜矿包裹暗硅酸盐，科学成立 |
| 82 | `micro/dabie_eclogite` | WARN | 整体色调对，但石榴石中心呈白泡团块状，柯石英放射张裂纹可更典型 |

### C. 卡包封面 / Booster Pack Covers (`assets/packs/*.webp`, 10)

| # | ID | 终判 / Verdict | 质检简评 / Audit Note |
| :---: | :--- | :---: | :--- |
| 83 | `packs/basic` | WARN | 蓝白水晶+黄铁矿精美无文字，偏通用晶洞、地球元素略弱 |
| 84 | `packs/china` | PASS | 玉质群山+红绿晶簇+金云，宏伟无文字 |
| 85 | `packs/golden` | PASS | 金丝金晶+红宝石光束，奢华无文字 |
| 86 | `packs/soul` | WARN | 星象罗盘+水晶能量环神秘感强无文字，中段纹路略繁复 |
| 87 | `packs/craton` | PASS | 克拉通盾+红铁纹+金熔裂隙，古老大陆感强无文字 |
| 88 | `packs/subduction` | PASS | 海沟俯冲+火山弧+紫铜金矿脉，主题清晰无文字 |
| 89 | `packs/collision` | WARN | 巨型绿紫红晶簇+榴辉岩，雪雾略偏冰晶感，无文字 |
| 90 | `packs/rift` | PASS | 中央裂谷熔岩+柱状玄武岩+多色矿脉，IOCG/LIP 主题强无文字 |
| 91 | `packs/basin` | PASS | 层状峡谷+方铅矿+孔雀石+蓝紫晶，分层清晰无文字 |
| 92 | `packs/ocean` | PASS | 深海蓝+黑烟囱+硫化物切面+热液羽，主题精准无文字 |


---

## 6. 全量 79 张矿相/偏光镜下图质检总账 / Full 79-Specimen Microscopy QA Report (2026-12-11)

> [!TIP]
> **79/79 全覆盖达成**：已通过 Flow `nano2` 分 8 批安全串行补齐全部 **79 张**世界标本高清镜下图（`assets/cards/micro/*.webp`，768×432，q=82，满幅无黑圈无文字），全部经 **DeepSeek Vision (`qwen-token-plan-cn::deepseek-v4.1-flash`)** 逐张光学质检，并对全部 11 张初审 REDO/严重 WARN 项完成 1–2 轮定向返工复审，最终实现 **0 REDO、100% 可用**！

### 镜下图终态统计 / Microscopy Final Summary

| 批次 / Scope | 覆盖标本数 | PASS (直接通过) | 轻度 WARN (可用) | **REDO** | 关键返工修复记录 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| 基线已过 (`dabie_eclogite`, `jinchuan_ni`, `mogok_painite`, `koktokay_pegmatite`) | 4 | 4 | 0 | 0 | — |
| Batch M1 (7 精修 + 3 SSR，留存 7) | 7 | 2 | 5 | 0 | `hishikari_electrum`, `hpakan_jadeite` 升级 PASS |
| Batch M2 (4 SSR + 6 SR，留存 8) | 8 | 3 | 5 | 0 | `olympic_dam_iocg`, `luobusa_chromite`, `urals_platinum` PASS |
| Batch M3 (11 SR) | 11 | 2 | 9 | 0 | `katanga_carrollite`, `carlin_jasperoid` PASS；0 REDO |
| Batch M4 (4 SR + 7 R，留存 10) | 10 | 3 | 7 | 0 | `ccz_mn_nodule`, `panzhihua_vti`, `hokuroku_kuroko` PASS |
| Batch M5 (11 R，留存 8) | 8 | 7 | 1 | 0 | 7 张直接 PASS |
| Batch M6 (9 R + 2 N，留存 9) | 9 | 6 | 3 | 0 | 6 张直接 PASS |
| Batch M7 (11 N) | 11 | 7 | 4 | 0 | 7 张直接 PASS；0 REDO |
| **终轮返工复审 (11 项 + `kiruna_ioa` v3)** | 11 | **6** | **5** | **0** | `athabasca_pitchblende`, `wanshan_cinnabar`, `rossing_alaskite`, `mariana_boninite`, `qarhan_carnallite`, `kiruna_ioa` 全部升级 **PASS**；其余 5 项旧硬伤（彩虹牛眼、线框网格、霓虹条带等）全部解除 |
| **镜下图合计 / Total Microscopy** | **79** | **40 (50.6%)** | **39 (49.4%)** | **0 (0%)** | **100.0% 可用 · 0 黑框 · 0 乱码文字** |

### 镜下图 PASS 清单（40 张）
`dabie_eclogite`, `jinchuan_ni`, `mogok_painite`, `koktokay_pegmatite`, `hishikari_electrum`, `hpakan_jadeite`, `olympic_dam_iocg`, `luobusa_chromite`, `urals_platinum`, `katanga_carrollite`, `carlin_jasperoid`, `ccz_mn_nodule`, `panzhihua_vti`, `hokuroku_kuroko`, `kazakh_uranium`, `lubin_kupferschiefer`, `rio_tinto_vms`, `siccar_unconformity`, `kamoa_chalcocite`, `obuasi_gold`, `bou_azzer_cobalt`, `viburnum_mvt`, `keweenaw_copper`, `red_dog_sedex`, `bingham_porphyry`, `fruta_del_norte_au`, `broken_hill_pbzn`, `sar_cheshmeh_cu`, `cornwall_cassiterite`, `iceland_spar`, `guinea_bauxite`, `new_caledonia_garnierite`, `alpine_pseudotachylyte`, `epr_pillow_vent`, `athabasca_pitchblende`, `wanshan_cinnabar`, `rossing_alaskite`, `mariana_boninite`, `qarhan_carnallite`, `kiruna_ioa`。

### 镜下图轻度 WARN 清单（39 张，均已排除硬伤、可正常教学展示）
`bushveld_merensky`, `chicxulub_kp`, `norilsk_pge`, `muruntau_gold`, `witwatersrand_banket`, `sudbury_shatter`, `muzo_trapiche`, `grasberg_cuau`, `jiaodong_gold`, `nanling_wolframite`, `kola_loparite`, `almaden_mercury`, `tag_black_smoker`, `tsumeb_dioptase`, `lengai_carbonatite`, `merelani_tanzanite`, `burgess_anomalocaris`, `fresnillo_ruby_silver`, `escondida_covellite`, `araxa_pyrochlore`, `okinawa_chimney`, `qinling_moly`, `dexing_porphyry`, `gannan_hree`, `qulong_adakite`, `urals_demantoid`, `bor_enargite`, `carajas_specularite`, `taupo_sinter`, `daye_skarn`, `tarim_basalt`, `alpine_blueschist`, `erzgebirge_greisen`, `atacama_li_brine`, `bayan_obo_ree`, `jack_hills_zircon`, `siberian_traps`, `kambalda_komatiite`, `semail_ophiolite`。
