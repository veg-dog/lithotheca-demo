# Lithotheca · 岩石典藏馆

全新从零设计的地质标本收藏与岩矿光学鉴定图鉴前端（不沿用旧版 `index.html / styles.css / app.js`）。
A clean-slate frontend for the geo-cards specimen & optical-identification atlas.

## 一键启动 / Quick start

```bash
cd geo-cards/lithotheca-claude-checkpoint
npm install
npm run dev        # http://localhost:5180  (自动先抽取数据 / runs data extraction first)
npm run build      # 生产构建 → dist/（相对路径，可静态托管）
npm test           # Vitest：米歇尔-列维干涉色物理、保底与概率
```

## 技术栈 / Stack

Vite 6 · React 18 · TypeScript · Tailwind CSS v4 · framer-motion · three + @react-three/fiber · @use-gesture · d3-geo + world-atlas · zustand (persist)

## 数据来源 / Data

`scripts/extract-data.mjs` 在 Node `vm` 沙箱中只读执行 `../specimens.js`、`../provinces.js`、`../optics.js`，并解析 `../docs/petrology-identification-checklist.md`，生成 `src/data/generated/*.json`：

| 文件 | 内容 |
| :-- | :-- |
| `specimens.json` | 79 件世界典藏标本（含完整光学参数与盲测线索） |
| `provinces.json` / `regimes.json` | 40 个成矿带 · 6 种构造体制 |
| `study.json` | 145 条本科研习条目（造岩/矿石矿物 + 三大岩） |
| `pairs.json` / `study-pairs.json` | 易混组合与秒杀口诀 |

图片直接以 `../assets` 作为 Vite `publicDir` 引用，不复制。

## 页面结构 / Information architecture

| 路由 | 页面 |
| :-- | :-- |
| `#/` | 序厅：今日特展、入口、46 亿年时间轴、最近收录、分卷 |
| `#/catalogue?v=world\|ug-minerals\|ug-rocks` | 典藏：三分卷、实时检索筛选 |
| `?s=<id>`（任意页） | 标本档案浮层（桌面对话框 / 手机底部抽屉） |
| `#/packs` | 拆包工坊：3D 铝箔卡包、滑动撕封、单抽/十连揭示、保底 |
| `#/atlas?p=<id>` | 成矿图志：Equal Earth 投影、缩放平移、体制进度 |
| `#/study?tab=compare\|quiz\|review` | 对比台（联动载物台）· 盲测 · Leitner 错题本 |
| `#/cabinet` | 档案：库藏、结晶熔炉、地球日历本命标本、成就、防伪分享卡、设置 |

## 亮点 / Highlights

- **物理干涉色**：$I=\sin^2 2(\theta-\varphi)\cdot\sin^2(\pi\Gamma/\lambda)$ 对 CIE 1931 色匹配函数积分，生成米歇尔-列维色谱与镜下 LUT；本科条目 Γ = δ × 30 µm。
- **程序化薄片着色器**（`features/micro`）：Voronoi 晶粒、各自消光方位、聚片双晶、解理、矿相非均质色变与内反射；按需渲染、无常驻 RAF。
- **3D 卡包**（`features/pack/Pack3D.tsx`）：枕形鼓胀 + 压纹封边几何、正反双面 Canvas 印刷、Physical 金属/清漆/薄膜干涉材质、可撕封条与按稀缺度着色的光芒；离开视口/标签页隐藏时暂停渲染。
- **稀缺度材质**：N 卡纸 → R 拉丝银箔 → SR 黄铜蚀刻 → SSR 晶格全息遮罩 → UR 全幅衍射光栅 + 钢印序列号。
- **三端适配**：桌面左侧竖排导航；平板横屏同桌面、竖屏底部导航；手机底部沉浸导航 + 中央拆包键 + 安全区 + 底部抽屉。
- **无障碍**：`prefers-reduced-motion` 全面降级、`/` 或 `Ctrl/⌘+K` 全局检索、`Esc` 关闭、`← →` 旋转载物台（`Shift` 45°）、`R` 自动旋转、`+ − 0` 缩放。
