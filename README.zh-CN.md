# 1 in 4.6 Billion · 岩石典藏馆（Lithotheca）

[English](./README.md) | **简体中文**

[![在线演示](https://img.shields.io/badge/在线演示-GitHub%20Pages-c8a45d?style=flat-square)](https://veg-dog.github.io/lithotheca-demo/)
[![状态：未完成 Demo](https://img.shields.io/badge/状态-未完成%20Demo-d97706?style=flat-square)](#关于本项目未完成-demo)
[![代码协议：MIT](https://img.shields.io/badge/代码协议-MIT-4c8bf5?style=flat-square)](./LICENSE)
[![素材协议：CC BY-NC 4.0](https://img.shields.io/badge/素材与文档-CC%20BY--NC%204.0-2e8b57?style=flat-square)](./ASSETS-LICENSE.md)
[![AI 辅助](https://img.shields.io/badge/视觉与代码-AI%20辅助-8b5cf6?style=flat-square)](#ai-声明与科学边界)

> **在线交互演示地址**：<https://veg-dog.github.io/lithotheca-demo/>

一款基于 **Vite 6 + React 18 + TypeScript + Tailwind CSS v4 + Three.js (R3F) + d3-geo** 构建的地质标本收藏与本科岩矿光学鉴定互动图鉴。

---

## 关于本项目（未完成 Demo）

**岩石典藏馆（Lithotheca）** 计划用于地学科普展示与本科岩矿光学鉴定的寓教于乐学习。未来设想在现有 79 件世界代表性标本的基础上，分批补齐本科 209 种核心岩石与矿物的手标本及镜下双视图，并持续完善更系统的光学鉴定训练与互动体验。

**现状与不足**：当前仅为**未完成的早期 Demo**，仍存在不少缺陷——例如本科岩矿条目数据与配图尚未全部补齐、现有标本与显微图为 AI 合成示意图（与真实实验室薄片仍存在一定差距），且部分页面交互与移动端细节尚在持续打磨中。项目将随缘缓慢迭代，**正式版上线时间暂不确定**，非常欢迎提 Issue 交流建议或指正勘误。

---

## 当前核心特性

- **3D 铝箔卡包抽卡**：基于 Three.js WebGL 的立体金属卡包撕开动效，内置稀有度全息质感与保底机制。
- **手标本与镜下双视图**：收录全球 79 件经典岩石、矿物与代表性矿床标本，全部配备高清手标本图（`768×432`）与单偏光（PPL）/正交偏光（XPL）/反光矿相（RL）显微图（`768×432`），并辅以 CIE 1931 米歇尔-列维干涉色物理引擎与程序化 Voronoi 薄片着色器。
- **世界成矿带图志**：基于 `d3-geo` Equal Earth 投影的交互式世界地图，标注 40 个典型地质与成矿区划。
- **研习直查与莱特纳错题本**：可随时在侧栏/顶栏开启「研习直查」跳过解锁直接查阅全部标本，结合光学鉴定规律卡片与间隔重复错题本巩固记忆。
- **纯前端静态部署**：完全运行于浏览器本地，无需注册账号或后端服务器，收藏与学习进度自动保存在 `localStorage` 中。

---

## AI 声明与科学边界

1. **AI 视觉素材声明**  
   [`assets/`](./assets) 目录下的全部 247 张 WebP 图像（79 张手标本、79 张缩略图、79 张显微图与 10 张卡包封面）均由 **Google Flow（Nano Banana 2.1）** 根据岩石学与矿相学提示词生成，并经过多模态视觉审校（**DeepSeek Vision**，详见 [`docs/image-audit-report.md`](./docs/image-audit-report.md)）与人工复核筛选。  
   **重要提示**：上述图像仅作为**科普与教学示意视觉素材**，**并非**真实博物馆馆藏照片或实验室偏光显微镜实拍图，**不可**用于学术论文配图、矿产鉴定报告或工程判别。
2. **AI 辅助开发声明**  
   本项目的前端架构、TypeScript/React 代码实现、着色器与文档整理均借助 AI 编程助手（**Claude**、**Gemini**、**DeepSeek**）协同完成，由项目作者主导整体策划、地质分类、光学参数核验与验收测试。
3. **科学数据说明**  
   地质成矿区划、矿物化学式与光学常数（突起等级、最高干涉色、消光角、光性等）整理自本科岩石学与矿相学常规参考资料，仅面向教学与科普；如发现任何学术或参数疏漏，欢迎提交 Issue 勘误。

---

## 本地快速运行

```bash
# 1. 安装前端依赖
cd lithotheca
npm install

# 2. 在仓库根目录运行命令
cd ..
npm run dev        # 启动开发服务器 http://localhost:5180
npm run build      # 抽取数据 + TypeScript 检查 + 生产构建 → lithotheca/dist/
npm test           # 运行 Vitest 单元测试（光学物理、抽卡概率与保底校验）
```

---

## 项目目录结构

- [`lithotheca/`](./lithotheca) — 主前端应用（React 18 + Vite 6 + TypeScript + Three.js）。
- [`assets/`](./assets) — 全部 247 张压缩后的 WebP 图库（总计 13.38 MB）：`cards/hand/`、`cards/thumb/`、`cards/micro/`、`packs/`。
- [`specimens.js`](./specimens.js) / [`provinces.js`](./provinces.js) / [`optics.js`](./optics.js) — 标本元数据、40 大成矿带坐标与光学常数源文件（由 `lithotheca/scripts/extract-data.mjs` 只读抽取）。
- [`docs/`](./docs) — [本科岩矿鉴定蓝图](./docs/petrology-identification-checklist.md)、[全量图像质检报告](./docs/image-audit-report.md) 与 [前端重构规范](./docs/frontend-redesign-spec.md)。
- [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) — 推送到 `main` 时自动测试并部署到 GitHub Pages 的工作流。

---

## 开源与素材协议

本项目采用**代码与素材分层协议**：

- **源代码与构建脚本**（`lithotheca/`、`scripts/` 及配置文件）：遵循 [**MIT License**](./LICENSE) 开源（Copyright © 2026 `veg-dog`）。
- **地质策展数据、教学文档与视觉素材库**（`assets/`、`docs/`、`specimens.js`、`provinces.js`、`optics.js`）：遵循 [**CC BY-NC 4.0**](./ASSETS-LICENSE.md)（署名-非商业使用 4.0 国际许可协议），并受上述 AI 声明条款约束。
