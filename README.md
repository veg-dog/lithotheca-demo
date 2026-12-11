# 1 in 4.6 Billion · Lithotheca（岩石典藏馆）

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-c8a45d?style=flat-square)](https://veg-dog.github.io/lithotheca-demo/)
[![Code License: MIT](https://img.shields.io/badge/Code%20License-MIT-4c8bf5?style=flat-square)](./LICENSE)
[![Assets License: CC BY-NC 4.0](https://img.shields.io/badge/Assets%20%26%20Docs-CC%20BY--NC%204.0-2e8b57?style=flat-square)](./ASSETS-LICENSE.md)
[![AI Assisted](https://img.shields.io/badge/Visuals%20%26%20Code-AI%20Assisted-8b5cf6?style=flat-square)](#-ai-disclosure--scientific-disclaimer--ai-声明与科学边界)

> **Interactive Public Demo / 在线交互演示版**  
> **Live Demo**: <https://veg-dog.github.io/lithotheca-demo/>

A bilingual (中文 / English) geological specimen collector & optical petrology learning atlas built with **Vite 6 + React 18 + TypeScript + Tailwind CSS v4 + Three.js (R3F) + d3-geo**.  
一款面向地学科普与本科岩矿光学鉴定学习的双语地质标本典藏与互动图鉴 Demo。

---

## Demo Notice / 演示版说明

- **Pure Static Frontend / 纯前端静态演示**：Runs completely in the browser with no backend server. Collection progress, study streaks, and settings are stored locally in `localStorage`.
- **Curated World Specimens (79/79 Complete)**：Includes 79 iconic global rocks, minerals, and ore deposits—each paired with an HD hand-specimen card (`768×432`), thumbnail, and HD polarized/reflected-light microscopy view (`768×432`), plus 10 3D booster pack covers.
- **Undergraduate Petrology Track (Work in Progress)**：The 209-item undergraduate rock & mineral optical identification blueprint ([`docs/petrology-identification-checklist.md`](./docs/petrology-identification-checklist.md)) is integrated into the Study module and continues to expand iteratively.

---

## Highlights / 核心特性

- **3D Foil Booster Packs**：Interactive Three.js WebGL metallic pouch tearing experience with rarity shaders and pity mechanics.
- **Optical Petrology Loupe & CIE 1931 Engine**：Inspect specimens across hand-specimen and microscopic views (PPL / XPL / RL), backed by a physically calculated CIE 1931 Michel-Lévy interference color engine and procedural Voronoi thin-section fallback shaders.
- **Equal Earth Metallogenic Atlas**：Interactive `d3-geo` world map highlighting 40 major metallogenic provinces and tectonic settings.
- **Leitner Study & Identification Mode**：Toggle **Study Mode (研习直查)** at any time from the sidebar/topbar to browse all specimens directly, drill diagnostic optical rules, and review mistakes via spaced repetition.
- **Responsive Dark / Light Editorial UI**：Full desktop rail & mobile bottom-nav layouts, `/` or `Ctrl+K` instant search palette, and bilingual Chinese/English switching.

---

## AI Disclosure & Scientific Disclaimer / AI 声明与科学边界

We believe transparency matters—especially for science education projects:

1. **AI-Generated Visual Assets（AI 视觉素材）**  
   All 247 WebP images in [`assets/`](./assets) (79 hand specimens, 79 thumbnails, 79 microscopy views, and 10 pack covers) were generated with **Google Flow (Nano Banana 2.1)** using structured petrographic/ore-microscopy prompts, then reviewed through multimodal vision auditing (**DeepSeek Vision**, see [`docs/image-audit-report.md`](./docs/image-audit-report.md)) and manual checks.  
   **Important**: These visuals are **illustrative educational artwork only**—they are **not** real museum specimen photographs or laboratory petrographic photomicrographs, and should **not** be cited or used for academic publication, mineral assays, or engineering identification.
2. **AI-Assisted Engineering（AI 辅助开发）**  
   Frontend architecture, TypeScript/React implementation, shaders, and documentation were built collaboratively with AI coding assistants (**Claude**, **Gemini**, and **DeepSeek**), under the author's curation, optical-parameter review, and test verification.
3. **Scientific Accuracy & Errata（科学勘误）**  
   Geological descriptions, tectonic provinces, and optical parameters (relief, birefringence order, extinction angle, optic sign) are compiled for undergraduate study and public science outreach. Issues and PRs for geological corrections are very welcome!

---

## Quick Start / 本地运行

```bash
# 1. Install frontend dependencies
cd lithotheca
npm install

# 2. Run from repository root (or inside lithotheca/)
cd ..
npm run dev        # Start Vite dev server at http://localhost:5180
npm run build      # Extract data + TypeScript check + production build → lithotheca/dist/
npm test           # Run Vitest suite (optics physics, gacha odds, pity rules)
```

---

## Project Structure / 项目结构

- [`lithotheca/`](./lithotheca) — Main React 18 + Vite 6 + TypeScript + Three.js application.
- [`assets/`](./assets) — 247 compressed WebP images (13.38 MB total): `cards/hand/`, `cards/thumb/`, `cards/micro/`, `packs/`.
- [`specimens.js`](./specimens.js) / [`provinces.js`](./provinces.js) / [`optics.js`](./optics.js) — Canonical geological metadata, 40 metallogenic provinces, and optical constants (read-only inputs to `lithotheca/scripts/extract-data.mjs`).
- [`docs/`](./docs) — [Undergraduate Petrology Checklist](./docs/petrology-identification-checklist.md), [Image Audit Report](./docs/image-audit-report.md), and [Frontend Redesign Spec](./docs/frontend-redesign-spec.md).
- [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) — Automated GitHub Pages deployment workflow on every push to `main`.

---

## License / 开源与素材协议

This project uses a **dual-license structure**:

- **Source Code & Scripts** (`lithotheca/`, `scripts/`, build configs): [**MIT License**](./LICENSE) — Copyright © 2026 `veg-dog`.
- **Curated Datasets, Educational Docs & Visual Asset Library** (`assets/`, `docs/`, `specimens.js`, `provinces.js`, `optics.js`): [**CC BY-NC 4.0**](./ASSETS-LICENSE.md) (Attribution-NonCommercial 4.0 International) with the AI disclosure terms above.
