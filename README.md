# 1 in 4.6 Billion · Lithotheca（岩石典藏馆）

地质标本收藏与本科岩矿光学鉴定双语图鉴应用（主版本：**Lithotheca**，由 Claude 从零重构，Vite 6 + React 18 + TypeScript + Tailwind CSS v4 + Three.js / R3F + d3-geo）。

## 快速启动 / Quick Start

```bash
cd geo-cards
npm run dev        # 启动开发服务器 http://localhost:5180（自动先抽取数据）
npm run build      # TypeScript 检查 + 生产构建 → lithotheca/dist/
npm test           # 运行 Vitest 光学物理、保底与概率测试
```

> 首次在全新机器拉取后，需先在 `lithotheca/` 下执行一次 `npm install`。

## 项目结构 / Directory Layout

- `lithotheca/` — **主前端应用（Claude 版本）**，源码、Three.js 3D 铝箔卡包、CIE 1931 米歇尔-列维干涉色物理引擎、Voronoi 程序化薄片着色器、Equal Earth 世界成矿图、Leitner 错题本。
- `assets/` — 全部经 Nano Banana 2.1 生成、Lanczos WebP 压缩与 DeepSeek Vision 全检的高清图库（总计 247 张 WebP，13.38 MB）：
  - `assets/cards/hand/*.webp` — 79 张高清手标本（`768×432`）
  - `assets/cards/thumb/*.webp` — 79 张列表缩略图（`320×180`）
  - `assets/cards/micro/*.webp` — 79 张高清矿相/偏光镜下图（`768×432`，0 REDO）
  - `assets/packs/*.webp` — 10 张竖版无字卡包封面（`450×600`）
- `specimens.js` / `provinces.js` / `optics.js` — 权威地质元数据、40 大成矿带坐标与真实光学常数源文件（由 `lithotheca/scripts/extract-data.mjs` 只读抽取）。
- `docs/` — [本科岩矿鉴定总蓝图](docs/petrology-identification-checklist.md)（209 项）、[全量图像质检报告](docs/image-audit-report.md)、[前端重构规范](docs/frontend-redesign-spec.md)。
- `scripts/optimize-cards.js` — Nano Banana 原图批量转双档 WebP 压缩脚本。

## Git 备份与版本回溯 / Git Backups

所有历史版本均已完整备份在本地 Git 仓库中：
- **`main`（当前主分支，`v4.0-lithotheca-main`）**：以 Claude `Lithotheca` 为主版本的整洁目录结构。
- **`backup/legacy-and-variants`（标签 `v3.2-pre-main-backup`）**：完整保留旧版零构建原生前端 v3.2（`index.html / styles.css / app.js / pack3d.js / server.js / test.js`）以及早期 `lithotheca` 变体，随时可通过 `git checkout backup/legacy-and-variants` 查阅或恢复。
