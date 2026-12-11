# 1 in 4.6 Billion · Lithotheca

**English** | [简体中文](./README.zh-CN.md)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-c8a45d?style=flat-square)](https://veg-dog.github.io/lithotheca-demo/)
[![Status: Unfinished Demo](https://img.shields.io/badge/Status-Unfinished%20Demo-d97706?style=flat-square)](#about-this-project-unfinished-demo)
[![Code License: MIT](https://img.shields.io/badge/Code%20License-MIT-4c8bf5?style=flat-square)](./LICENSE)
[![Assets License: CC BY-NC 4.0](https://img.shields.io/badge/Assets%20%26%20Docs-CC%20BY--NC%204.0-2e8b57?style=flat-square)](./ASSETS-LICENSE.md)
[![AI Assisted](https://img.shields.io/badge/Visuals%20%26%20Code-AI%20Assisted-8b5cf6?style=flat-square)](#ai-disclosure--scientific-disclaimer)

> **Live Interactive Demo**: <https://veg-dog.github.io/lithotheca-demo/>

An interactive geological specimen collector and optical petrology learning atlas built with **Vite 6 + React 18 + TypeScript + Tailwind CSS v4 + Three.js (R3F) + d3-geo**.

---

## About This Project (Unfinished Demo)

**Lithotheca** is planned as an educational, engaging tool for public geology outreach and undergraduate rock & mineral optical identification study. Going forward, the goal is to expand beyond the current 79 world specimens to gradually build out hand-specimen and microscopic views for all 209 core undergraduate rocks and minerals, along with more systematic optical identification drills and richer interactive features.

**Current Status & Known Limitations**: This repository is currently an **unfinished early demo** with known flaws—part of the undergraduate rock & mineral dataset and artwork is still incomplete, all specimen and microscopy images are AI-synthesized illustrations (which still differ from real laboratory thin sections), and some UI interactions and mobile details need further refinement. The project is evolving gradually at an unhurried pace, and **the official release date is currently undecided**. Issues, suggestions, and geological corrections are warmly welcome.

---

## Highlights

- **3D Foil Booster Packs**: Interactive Three.js WebGL metallic pouch tearing experience with rarity shaders and pity mechanics.
- **Hand-Specimen & Microscopy Views**: Inspect 79 iconic global rocks, minerals, and ore deposits across hand-specimen (`768×432`) and polarized/reflected-light microscopy (`768×432`, PPL / XPL / RL) views, backed by a physically computed CIE 1931 Michel-Lévy interference color engine and procedural Voronoi thin-section shaders.
- **Equal Earth Metallogenic Atlas**: Interactive `d3-geo` world map highlighting 40 major metallogenic provinces and tectonic regimes.
- **Study Mode & Leitner Review**: Toggle **Study Mode** at any time to unlock every entry for direct lookup, drill diagnostic optical rules, and review mistakes via spaced repetition.
- **Pure Static Frontend**: Runs completely in the browser with no backend server; local collection and study progress are saved in `localStorage`.

---

## AI Disclosure & Scientific Disclaimer

1. **AI-Generated Visual Assets**  
   All 247 WebP images in [`assets/`](./assets) (79 hand specimens, 79 thumbnails, 79 microscopy views, and 10 pack covers) were generated with **Google Flow (Nano Banana 2.1)** using structured petrographic and ore-microscopy prompts, then reviewed through automated multimodal vision auditing (**DeepSeek Vision**, see [`docs/image-audit-report.md`](./docs/image-audit-report.md)) and manual checks.  
   **Important**: These visuals are **illustrative educational artwork only**—they are **not** real museum photographs or laboratory petrographic photomicrographs, and must **not** be used as scientific evidence in academic papers, mineral assays, or engineering identification.
2. **AI-Assisted Engineering**  
   Frontend architecture, TypeScript/React implementation, shaders, and documentation were built in collaboration with AI coding assistants (**Claude**, **Gemini**, and **DeepSeek**), under the author's curation, optical parameter checks, and test verification.
3. **Scientific Accuracy**  
   Geological descriptions, metallogenic coordinates, and optical constants (relief, birefringence order, extinction angle, optic sign) are compiled for undergraduate study and outreach. Please open an issue if you spot any inaccuracies.

---

## Quick Start

```bash
# 1. Install frontend dependencies
cd lithotheca
npm install

# 2. Run from repository root
cd ..
npm run dev        # Start Vite dev server at http://localhost:5180
npm run build      # Extract data + TypeScript check + production build → lithotheca/dist/
npm test           # Run Vitest suite (optics physics, gacha odds, pity rules)
```

---

## Project Structure

- [`lithotheca/`](./lithotheca) — Main React 18 + Vite 6 + TypeScript + Three.js web application.
- [`assets/`](./assets) — 247 compressed WebP images (13.38 MB total): `cards/hand/`, `cards/thumb/`, `cards/micro/`, `packs/`.
- [`specimens.js`](./specimens.js) / [`provinces.js`](./provinces.js) / [`optics.js`](./optics.js) — Canonical geological metadata, 40 metallogenic provinces, and optical constants (read-only inputs to `lithotheca/scripts/extract-data.mjs`).
- [`docs/`](./docs) — [Undergraduate Petrology Checklist](./docs/petrology-identification-checklist.md), [Image Audit Report](./docs/image-audit-report.md), and [Frontend Redesign Spec](./docs/frontend-redesign-spec.md).
- [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) — Automated GitHub Pages deployment workflow on push to `main`.

---

## License

This repository uses a **dual-license structure**:

- **Source Code & Build Scripts** (`lithotheca/`, `scripts/`, configs): [**MIT License**](./LICENSE) — Copyright © 2026 `veg-dog`.
- **Curated Datasets, Documentation & Visual Asset Library** (`assets/`, `docs/`, `specimens.js`, `provinces.js`, `optics.js`): [**CC BY-NC 4.0**](./ASSETS-LICENSE.md) (Attribution-NonCommercial 4.0 International), subject to the AI disclosure notice above.
