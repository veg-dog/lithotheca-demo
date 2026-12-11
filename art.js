/* ==========================================================================
   1 in 4.6 Billion v2.0 — High-Speed Uint32Array Pixel & Ore-Microscopy Engine
   128x76 crisp pixel art · Dual View: Hand Specimen (手标本) & Ore Lens (矿相镜)
   ========================================================================== */

window.GEO_ART = (function () {
  const W = 128;
  const H = 76;
  const PIXELS = W * H;

  // Bounded caches: quantized seeds keep hit-rate >95% & memory tiny
  const biomeCache = new Map();
  const urlCache = new Map();
  const MAX_URL_CACHE = 420;

  let sharedCanvas = null;
  let sharedCtx = null;
  let sharedImgData = null;
  let sharedBuf = null;

  function ensureCanvas() {
    if (!sharedCanvas && typeof document !== 'undefined') {
      sharedCanvas = document.createElement('canvas');
      sharedCanvas.width = W;
      sharedCanvas.height = H;
      sharedCtx = sharedCanvas.getContext('2d');
      sharedImgData = sharedCtx.createImageData(W, H);
      sharedBuf = new Uint32Array(sharedImgData.data.buffer);
    }
    return !!sharedBuf;
  }

  function makeRng(seed) {
    let a = ((seed + 1) * 2654435761) >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hex(h) {
    const s = h.charAt(0) === '#' ? h.slice(1) : h;
    const r = parseInt(s.slice(0, 2), 16) || 0;
    const g = parseInt(s.slice(2, 4), 16) || 0;
    const b = parseInt(s.slice(4, 6), 16) || 0;
    return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  }

  function fillRect(buf, x, y, w, h, abgr) {
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(W, (x + w) | 0);
    const y1 = Math.min(H, (y + h) | 0);
    for (let ry = y0; ry < y1; ry++) {
      const row = ry * W;
      for (let rx = x0; rx < x1; rx++) {
        buf[row + rx] = abgr;
      }
    }
  }

  function fillCircle(buf, cx, cy, rad, abgr) {
    const r2 = rad * rad;
    const y0 = Math.max(0, Math.floor(cy - rad));
    const y1 = Math.min(H - 1, Math.ceil(cy + rad));
    const x0 = Math.max(0, Math.floor(cx - rad));
    const x1 = Math.min(W - 1, Math.ceil(cx + rad));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      const row = y * W;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy <= r2) buf[row + x] = abgr;
      }
    }
  }

  function drawLine(buf, x0, y0, x1, y1, abgr, thick = 1) {
    let ix0 = x0 | 0, iy0 = y0 | 0;
    const ix1 = x1 | 0, iy1 = y1 | 0;
    const dx = Math.abs(ix1 - ix0), dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1, sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      fillRect(buf, ix0, iy0, thick, thick, abgr);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; ix0 += sx; }
      if (e2 < dx) { err += dx; iy0 += sy; }
    }
  }

  function ditherBand(buf, y0, y1, c1, c2) {
    const span = Math.max(1, y1 - y0);
    for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) {
      const ratio = (y - y0) / span;
      const row = y * W;
      for (let x = 0; x < W; x++) {
        const use2 = ratio > 0.66 || (ratio > 0.33 && ((x + y) & 1) === 0);
        buf[row + x] = use2 ? c2 : c1;
      }
    }
  }

  // ---------- 12 Cached Biome Backdrops (128x76) ----------
  function getBiomeBuffer(biome, seedBucket) {
    const key = biome + '_' + seedBucket;
    if (biomeCache.has(key)) return biomeCache.get(key);

    const buf = new Uint32Array(PIXELS);
    const rng = makeRng(seedBucket * 97 + biome.length * 13);

    switch (biome) {
      case 'hadean_lava': {
        ditherBand(buf, 0, 24, hex('#160612'), hex('#4c0f1d'));
        ditherBand(buf, 24, 46, hex('#4c0f1d'), hex('#991b1b'));
        for (let i = 0; i < 7; i++) {
          const mx = 8 + ((rng() * 110) | 0), my = 3 + ((rng() * 22) | 0);
          drawLine(buf, mx - 5, my - 3, mx, my, hex('#f97316'), 1);
          fillRect(buf, mx, my, 2, 2, hex('#fef08a'));
        }
        for (let x = 0; x < W; x++) {
          const rY = 44 + Math.round(Math.sin(x * 0.11 + seedBucket) * 3);
          fillRect(buf, x, rY, 1, H - rY, hex('#231116'));
        }
        fillRect(buf, 0, 58, W, 18, hex('#b91c1c'));
        for (let i = 0; i < 24; i++) {
          fillRect(buf, rng() * W, 59 + rng() * 15, 5 + rng() * 10, 1, rng() > 0.4 ? hex('#fbbf24') : hex('#f97316'));
        }
        break;
      }
      case 'deep_mantle': {
        ditherBand(buf, 0, 26, hex('#1f060e'), hex('#581114'));
        ditherBand(buf, 26, 54, hex('#581114'), hex('#9a2515'));
        ditherBand(buf, 54, H, hex('#9a2515'), hex('#d95b16'));
        for (let i = 0; i < 28; i++) {
          fillRect(buf, rng() * W, rng() * H, 4 + rng() * 7, 1, rng() > 0.4 ? hex('#fb923c') : hex('#fde047'));
        }
        for (let x = 0; x < W; x += 8) {
          fillRect(buf, x, 0, 3, 9 + ((rng() * 11) | 0), hex('#120309'));
          fillRect(buf, x + 2, H - 10 - ((rng() * 8) | 0), 4, 18, hex('#24080d'));
        }
        break;
      }
      case 'volcano_rift': {
        ditherBand(buf, 0, 28, hex('#1e2235'), hex('#4c2e4f'));
        ditherBand(buf, 28, 50, hex('#4c2e4f'), hex('#8f3931'));
        for (let y = 18; y < 52; y++) {
          const half = ((y - 14) * 1.2) | 0;
          fillRect(buf, 30 - half, y, half * 2, 1, hex('#221a28'));
        }
        fillRect(buf, 28, 19, 3, 24, hex('#f97316'));
        fillRect(buf, 29, 18, 2, 12, hex('#fde047'));
        fillRect(buf, 0, 52, W, H - 52, hex('#1a1b24'));
        for (let i = 0; i < 18; i++) {
          fillRect(buf, rng() * W, 55 + rng() * 18, 5 + rng() * 8, 2, hex('#313445'));
        }
        break;
      }
      case 'paleo_ocean': {
        ditherBand(buf, 0, 20, hex('#0c4a6e'), hex('#0e7490'));
        ditherBand(buf, 20, 48, hex('#0e7490'), hex('#155e75'));
        ditherBand(buf, 48, 60, hex('#155e75'), hex('#0f293a'));
        for (let i = 0; i < 14; i++) {
          fillRect(buf, rng() * W, 6 + rng() * 44, 1, 1, hex('#a5f3fc'));
        }
        fillRect(buf, 0, 57, W, 7, hex('#2d4a53'));
        fillRect(buf, 0, 64, W, 12, hex('#1d323b'));
        break;
      }
      case 'hydrothermal_vent': {
        ditherBand(buf, 0, 32, hex('#020617'), hex('#0f172a'));
        ditherBand(buf, 32, 58, hex('#0f172a'), hex('#1e293b'));
        // Background black smoker silhouette
        fillRect(buf, 18, 28, 8, 30, hex('#090d16'));
        for (let i = 0; i < 14; i++) {
          fillCircle(buf, 22 + rng() * 10 - 3, 8 + i * 1.5, 3 + (i % 3), hex('#1e293b'));
        }
        fillRect(buf, 0, 56, W, 20, hex('#090d16'));
        for (let i = 0; i < 16; i++) {
          fillRect(buf, rng() * W, 58 + rng() * 14, 4 + rng() * 6, 1, rng() > 0.5 ? hex('#0ea5e9') : hex('#f59e0b'));
        }
        break;
      }
      case 'open_pit_mine': {
        ditherBand(buf, 0, 26, hex('#38bdf8'), hex('#bae6fd'));
        // Stepped open-pit porphyry mine benches!
        const benchCols = ['#92400e', '#b45309', '#78350f', '#57534e', '#44403c', '#292524'];
        for (let b = 0; b < 6; b++) {
          const by = 26 + b * 8;
          fillRect(buf, 0, by, W, 8, hex(benchCols[b]));
          fillRect(buf, 0, by, W, 2, hex('#d6d3d1'));
        }
        break;
      }
      case 'crystal_cavern': {
        ditherBand(buf, 0, 36, hex('#110e24'), hex('#241c4c'));
        ditherBand(buf, 36, 58, hex('#241c4c'), hex('#15102e'));
        for (let x = 0; x < W; x += 6) {
          const len = 5 + ((rng() * 13) | 0);
          fillRect(buf, x, 0, 4, len, hex('#090714'));
          fillRect(buf, x + 1, len, 2, 3, hex('#090714'));
        }
        fillRect(buf, 0, 56, W, 20, hex('#0d0a1f'));
        for (let i = 0; i < 16; i++) {
          fillRect(buf, rng() * W, 20 + rng() * 34, 1, 2, rng() > 0.5 ? hex('#818cf8') : hex('#38bdf8'));
        }
        break;
      }
      case 'mountain_orogeny': {
        ditherBand(buf, 0, 24, hex('#0284c7'), hex('#7dd3fc'));
        ditherBand(buf, 24, 48, hex('#7dd3fc'), hex('#e0f2fe'));
        [20, 60, 102].forEach((p, idx) => {
          const topY = 12 + (idx % 2) * 7;
          for (let y = topY; y < 56; y++) {
            const half = ((y - topY) * 0.98) | 0;
            const snow = y < topY + 12;
            fillRect(buf, p - half, y, half, 1, snow ? hex('#f8fafc') : hex('#475569'));
            fillRect(buf, p, y, half, 1, snow ? hex('#cbd5e1') : hex('#334155'));
          }
        });
        fillRect(buf, 0, 55, W, 7, hex('#334155'));
        fillRect(buf, 0, 62, W, 14, hex('#1e293b'));
        break;
      }
      case 'desert_strata': {
        ditherBand(buf, 0, 22, hex('#f59e0b'), hex('#fcd34d'));
        ditherBand(buf, 22, 46, hex('#fcd34d'), hex('#fef3c7'));
        fillCircle(buf, 102, 14, 6, hex('#fffbeb'));
        fillRect(buf, 8, 30, 32, 26, hex('#9a3412'));
        fillRect(buf, 8, 38, 32, 3, hex('#d97706'));
        fillRect(buf, 88, 34, 34, 22, hex('#7c2d12'));
        fillRect(buf, 0, 54, W, 8, hex('#b45309'));
        fillRect(buf, 0, 62, W, 14, hex('#7c2d12'));
        break;
      }
      case 'snowball_ice': {
        ditherBand(buf, 0, 28, hex('#0f172a'), hex('#1e3a5f'));
        for (let x = 0; x < W; x++) {
          const ay = 13 + Math.round(Math.sin(x * 0.09) * 5);
          fillRect(buf, x, ay, 1, 3, hex('#34d399'));
          fillRect(buf, x, ay + 3, 1, 2, hex('#38bdf8'));
        }
        fillRect(buf, 10, 32, 24, 20, hex('#e0f2fe'));
        fillRect(buf, 92, 30, 28, 22, hex('#bae6fd'));
        ditherBand(buf, 52, H, hex('#e0f2fe'), hex('#7dd3fc'));
        break;
      }
      case 'amber_forest': {
        ditherBand(buf, 0, 30, hex('#14532d'), hex('#166534'));
        ditherBand(buf, 30, 56, hex('#166534'), hex('#3f6212'));
        [14, 34, 94, 112].forEach(tx => {
          fillRect(buf, tx, 6, 5, 50, hex('#3b2416'));
          fillRect(buf, tx - 6, 10, 17, 7, hex('#15803d'));
          fillRect(buf, tx - 8, 20, 21, 7, hex('#166534'));
        });
        fillRect(buf, 0, 56, W, 8, hex('#365314'));
        fillRect(buf, 0, 64, W, 12, hex('#292524'));
        break;
      }
      case 'impact_crater':
      default: {
        ditherBand(buf, 0, 34, hex('#09071a'), hex('#261447'));
        ditherBand(buf, 34, 52, hex('#261447'), hex('#7f1d3a'));
        for (let i = 0; i < 26; i++) {
          fillRect(buf, rng() * W, rng() * 34, 1, 1, rng() > 0.7 ? hex('#fde047') : hex('#e2e8f0'));
        }
        fillRect(buf, 0, 51, W, 4, hex('#f97316'));
        fillRect(buf, 0, 55, W, 21, hex('#292524'));
        fillRect(buf, 20, 53, 88, 4, hex('#44403c'));
        break;
      }
    }

    biomeCache.set(key, buf);
    return buf;
  }

  // ---------- 16 Redrawn Hand-Specimen Pixel Sprites (128x76) ----------
  function drawHandSpecimen(buf, spec, rarity, seed) {
    const [pMid, pHi, pDark, pAcc] = (spec.palette || ['#64748b','#cbd5e1','#1e293b','#38bdf8']).map(hex);
    const white = hex('#ffffff');
    const shadow = hex('#090d16');
    const cx = 64, cy = 41;
    const rng = makeRng(seed + spec.idx * 31);

    // Contact shadow
    fillRect(buf, cx - 22, 62, 44, 5, shadow);
    fillRect(buf, cx - 18, 61, 36, 7, shadow);

    switch (spec.sprite) {
      case 'bif_banded': {
        // Folded Archean BIF block with hematite/magnetite/chert bands
        fillRect(buf, cx - 23, cy - 14, 46, 32, pDark);
        fillRect(buf, cx - 21, cy - 16, 42, 4, pHi);
        for (let y = -12; y < 16; y++) {
          for (let x = -21; x < 21; x++) {
            const fold = Math.sin(x * 0.22) * 3.2;
            const band = Math.floor((y + fold + 20) / 3.2) % 4;
            const col = band === 0 ? pMid : band === 1 ? pDark : band === 2 ? pAcc : pHi;
            buf[(cy + y) * W + (cx + x)] = col;
          }
        }
        fillRect(buf, cx - 19, cy - 15, 12, 1, white);
        break;
      }
      case 'eclogite_uhp': {
        // Emerald omphacite boulder studded with faceted crimson garnet dodecahedra
        for (let y = -15; y <= 16; y++) {
          const hw = Math.round(Math.sqrt(Math.max(0, 290 - y * y)) * 1.32);
          fillRect(buf, cx - hw - 1, cy + y, hw * 2 + 2, 1, pDark);
          fillRect(buf, cx - hw, cy + y, hw * 2, 1, y < -5 ? pHi : pMid);
        }
        const garnets = [[-11,-5,4],[3,-7,5],[12,2,4],[-5,5,5],[5,8,3],[-14,4,3]];
        garnets.forEach(([gx, gy, gr]) => {
          fillCircle(buf, cx + gx, cy + gy, gr + 1, pDark);
          fillCircle(buf, cx + gx, cy + gy, gr, pAcc);
          fillRect(buf, cx + gx - 1, cy + gy - 2, 2, 2, white);
        });
        break;
      }
      case 'porphyry_stockwork': {
        // Host rock cut by crisscrossing quartz + bright sulfide stockwork veinlets
        for (let y = -15; y <= 16; y++) {
          const hw = 22 - Math.abs(y >> 2);
          fillRect(buf, cx - hw - 1, cy + y, hw * 2 + 2, 1, pDark);
          fillRect(buf, cx - hw, cy + y, hw * 2, 1, pMid);
        }
        for (let i = 0; i < 16; i++) {
          fillRect(buf, cx - 18 + ((rng() * 34) | 0), cy - 12 + ((rng() * 24) | 0), 2, 2, pDark);
        }
        // Intersecting quartz-sulfide veins
        drawLine(buf, cx - 19, cy - 9, cx + 18, cy + 10, white, 2);
        drawLine(buf, cx - 18, cy - 8, cx + 17, cy + 11, pHi, 1);
        drawLine(buf, cx - 15, cy + 12, cx + 16, cy - 11, white, 2);
        drawLine(buf, cx - 14, cy + 12, cx + 15, cy - 10, pAcc, 1);
        drawLine(buf, cx - 3, cy - 14, cx + 4, cy + 15, pHi, 2);
        break;
      }
      case 'skarn_greisen': {
        // Coarse crystalline skarn/carbonatite/breccia cluster
        for (let y = -14; y <= 16; y++) {
          const hw = 21 - (Math.abs(y) >> 2);
          fillRect(buf, cx - hw - 1, cy + y, hw * 2 + 2, 1, pDark);
          fillRect(buf, cx - hw, cy + y, hw * 2, 1, pMid);
        }
        const clasts = [[-13,-8,8,7,pHi],[2,-10,11,8,pAcc],[-15,2,10,9,pAcc],[4,1,12,10,pHi],[-4,-3,8,8,white]];
        clasts.forEach(([dx, dy, cw, ch, c]) => {
          fillRect(buf, cx + dx - 1, cy + dy - 1, cw + 2, ch + 2, pDark);
          fillRect(buf, cx + dx, cy + dy, cw, ch, c);
        });
        break;
      }
      case 'magmatic_sulfide': {
        // Dark cumulate silicate matrix gleaming with rich metallic Ni-Cu-PGE pools
        for (let y = -15; y <= 16; y++) {
          const hw = Math.round(Math.sqrt(Math.max(0, 280 - y * y)) * 1.35);
          fillRect(buf, cx - hw - 1, cy + y, hw * 2 + 2, 1, pDark);
          fillRect(buf, cx - hw, cy + y, hw * 2, 1, pHi);
        }
        // Rounded dark silicate cumulates inside bright net-textured sulfide sea!
        const olivines = [[-12,-6,4],[-2,-8,5],[9,-5,4],[-13,4,5],[-2,3,5],[10,5,4],[4,-1,3]];
        olivines.forEach(([ox, oy, or]) => {
          fillCircle(buf, cx + ox, cy + oy, or, pMid);
          fillRect(buf, cx + ox - 1, cy + oy - 1, 2, 2, pAcc);
        });
        fillRect(buf, cx - 6, cy - 2, 2, 2, white);
        fillRect(buf, cx + 5, cy + 1, 2, 2, white);
        break;
      }
      case 'hex_prism': {
        // Multi-crystal hexagonal prism cluster
        fillRect(buf, cx - 19, cy - 2, 9, 20, pDark);
        fillRect(buf, cx - 18, cy - 4, 7, 21, pMid);
        fillRect(buf, cx - 17, cy - 6, 4, 20, pHi);

        fillRect(buf, cx + 9, cy + 1, 9, 17, pDark);
        fillRect(buf, cx + 10, cy - 1, 7, 18, pMid);
        fillRect(buf, cx + 13, cy - 1, 3, 16, pAcc);

        fillRect(buf, cx - 8, cy - 18, 16, 36, pDark);
        fillRect(buf, cx - 6, cy - 21, 12, 3, pDark);
        fillRect(buf, cx - 3, cy - 23, 6, 2, pHi);
        fillRect(buf, cx - 7, cy - 17, 14, 34, pMid);
        fillRect(buf, cx - 6, cy - 20, 6, 35, pHi);
        fillRect(buf, cx + 2, cy - 15, 4, 30, pAcc);
        fillRect(buf, cx - 3, cy - 18, 2, 14, white);
        break;
      }
      case 'cube_twin': {
        // Penetration-twinned isometric cubes on matrix
        fillRect(buf, cx - 20, cy + 8, 40, 10, pDark);
        // Left tilted cube
        fillRect(buf, cx - 17, cy - 4, 15, 16, pDark);
        fillRect(buf, cx - 16, cy - 3, 13, 14, pMid);
        fillRect(buf, cx - 16, cy - 3, 13, 4, pHi);
        fillRect(buf, cx - 16, cy - 3, 4, 14, pAcc);
        // Main large cube
        fillRect(buf, cx - 6, cy - 15, 22, 26, pDark);
        fillRect(buf, cx - 5, cy - 14, 20, 24, pMid);
        fillRect(buf, cx - 5, cy - 14, 20, 7, pHi);
        fillRect(buf, cx + 9, cy - 7, 6, 17, pAcc);
        drawLine(buf, cx - 3, cy - 12, cx + 7, cy + 4, white, 2);
        break;
      }
      case 'octa_gem': {
        // Faceted octahedron crystal
        for (let i = 0; i < 17; i++) {
          const w = 2 + i * 2;
          fillRect(buf, cx - i - 1, cy - 19 + i, w + 2, 1, pDark);
          fillRect(buf, cx - i, cy - 18 + i, w, 1, i < 8 ? pHi : pMid);
        }
        for (let i = 0; i < 17; i++) {
          const w = 34 - i * 2;
          fillRect(buf, cx - (17 - i) - 1, cy - 2 + i, w + 2, 1, pDark);
          fillRect(buf, cx - (17 - i), cy - 2 + i, w, 1, i < 7 ? pMid : pDark);
        }
        fillRect(buf, cx - 8, cy - 9, 8, 12, pHi);
        fillRect(buf, cx, cy - 9, 8, 12, pAcc);
        fillRect(buf, cx - 5, cy - 13, 4, 5, white);
        break;
      }
      case 'layered_sed': {
        // Stratified shale / unconformity / evaporite block
        fillRect(buf, cx - 22, cy - 12, 44, 29, pDark);
        fillRect(buf, cx - 21, cy - 14, 42, 4, pHi);
        const layers = [[-10,5,pMid],[-5,4,pAcc],[-1,5,pHi],[4,5,pDark],[9,6,pMid]];
        layers.forEach(([dy, lh, col]) => {
          fillRect(buf, cx - 21, cy + dy, 42, lh, col);
        });
        // Unconformity / redox diagonal cut
        drawLine(buf, cx - 20, cy + 4, cx + 20, cy - 4, white, 1);
        break;
      }
      case 'komatiite_spinifex': {
        // Dark ultramafic / boninite / pillow rock with radiating spinifex needles
        for (let y = -14; y <= 16; y++) {
          const hw = 22 - (Math.abs(y) >> 2);
          fillRect(buf, cx - hw - 1, cy + y, hw * 2 + 2, 1, pDark);
          fillRect(buf, cx - hw, cy + y, hw * 2, 1, pMid);
        }
        const blades = [
          [-16,-11,-2,8], [-8,-12,4,10], [2,-12,15,6],
          [-15,4,3,-9], [-4,12,12,-8], [-12,12,14,10]
        ];
        blades.forEach(([x0, y0, x1, y1], idx) => {
          drawLine(buf, cx + x0, cy + y0, cx + x1, cy + y1, idx % 2 === 0 ? pHi : pAcc, 1);
        });
        break;
      }
      case 'black_smoker': {
        // Seafloor hydrothermal sulfide chimney venting mineral plumes
        for (let i = 0; i < 6; i++) {
          fillCircle(buf, cx + ((i % 2 ? 3 : -2)), cy - 22 - i * 2, 5 + (i % 3), pDark);
        }
        fillRect(buf, cx - 12, cy - 12, 24, 30, pDark);
        fillRect(buf, cx - 10, cy - 10, 20, 27, pMid);
        fillRect(buf, cx - 5, cy - 13, 10, 5, pHi);
        fillRect(buf, cx - 3, cy - 15, 6, 3, pAcc);
        // Glowing sulfide bands along chimney wall
        fillRect(buf, cx - 8, cy - 4, 16, 3, pHi);
        fillRect(buf, cx - 9, cy + 5, 18, 3, pAcc);
        break;
      }
      case 'botryoidal_ore': {
        // Glossy grape-like botryoidal pitchblende / Mn nodule / bauxite / Hg
        const spheres = [[-11,4,9],[11,5,9],[-6,-6,9],[7,-5,9],[0,3,11]];
        spheres.forEach(([sx, sy, sr]) => {
          fillCircle(buf, cx + sx, cy + sy, sr + 1, pDark);
          fillCircle(buf, cx + sx, cy + sy, sr, pMid);
          fillCircle(buf, cx + sx - 2, cy + sy - 2, (sr * 0.5) | 0, pHi);
          fillRect(buf, cx + sx - 3, cy + sy - 4, 2, 2, white);
          fillRect(buf, cx + sx + 2, cy + sy + 2, 2, 2, pAcc);
        });
        break;
      }
      case 'gold_vein': {
        // Quartz/conglomerate host blazing with dendritic native gold/copper
        for (let y = -14; y <= 16; y++) {
          const hw = 21 - (Math.abs(y) >> 2);
          fillRect(buf, cx - hw - 1, cy + y, hw * 2 + 2, 1, pDark);
          fillRect(buf, cx - hw, cy + y, hw * 2, 1, pMid);
        }
        // Rich dendritic bright gold/electrum ribbons
        drawLine(buf, cx - 14, cy + 9, cx + 12, cy - 10, pHi, 3);
        drawLine(buf, cx - 13, cy + 9, cx + 12, cy - 9, pAcc, 2);
        drawLine(buf, cx - 4, cy - 1, cx + 13, cy + 9, pHi, 3);
        drawLine(buf, cx - 12, cy - 8, cx + 1, cy + 1, pHi, 2);
        fillRect(buf, cx - 1, cy - 3, 4, 4, white);
        fillRect(buf, cx + 6, cy - 7, 3, 3, white);
        break;
      }
      case 'fossil_slab': {
        // Matrix slab with detailed segmented Cambrian arthropod fossil
        fillRect(buf, cx - 22, cy - 14, 44, 31, pDark);
        fillRect(buf, cx - 20, cy - 12, 40, 27, pMid);
        // Head shield & calcite eyes
        fillCircle(buf, cx, cy - 5, 9, pDark);
        fillRect(buf, cx - 8, cy - 8, 16, 6, pHi);
        fillRect(buf, cx - 6, cy - 6, 2, 2, pAcc);
        fillRect(buf, cx + 4, cy - 6, 2, 2, pAcc);
        // Segmented thoracic lobes
        for (let s = 0; s < 7; s++) {
          const rw = 18 - s * 2;
          const ry = cy - 1 + s * 2;
          fillRect(buf, cx - (rw >> 1), ry, rw, 2, pDark);
          fillRect(buf, cx - (rw >> 1) + 1, ry, rw - 2, 1, pHi);
          fillRect(buf, cx - 2, ry, 4, 1, pAcc);
        }
        break;
      }
      case 'impact_shatter':
      default: {
        // Radiating conical Shatter Cone & glowing impact melt veins
        for (let y = -16; y <= 16; y++) {
          const hw = 6 + ((y + 16) * 0.52) | 0;
          fillRect(buf, cx - hw - 1, cy + y, hw * 2 + 2, 1, pDark);
          fillRect(buf, cx - hw, cy + y, hw * 2, 1, pMid);
        }
        // Radiating horsetail striations from apex!
        for (let a = -5; a <= 5; a++) {
          drawLine(buf, cx, cy - 15, cx + a * 4, cy + 15, a % 2 === 0 ? pHi : pAcc, 1);
        }
        fillRect(buf, cx - 2, cy - 15, 4, 3, white);
        break;
      }
    }

    // Rarity pixel sparkles
    if (rarity !== 'N') {
      const count = rarity === 'UR' ? 14 : rarity === 'SSR' ? 10 : rarity === 'SR' ? 6 : 3;
      const sparkCols = {
        R: [hex('#93c5fd'), white],
        SR: [hex('#d8b4fe'), hex('#c084fc'), white],
        SSR: [hex('#fde047'), hex('#fbbf24'), white],
        UR: [hex('#ff3e7f'), hex('#fde047'), hex('#38bdf8'), hex('#c084fc'), hex('#34d399'), white]
      }[rarity] || [white];

      for (let i = 0; i < count; i++) {
        const sx = 6 + ((rng() * (W - 12)) | 0);
        const sy = 5 + ((rng() * (H - 16)) | 0);
        const sc = sparkCols[i % sparkCols.length];
        fillRect(buf, sx - 1, sy, 3, 1, sc);
        fillRect(buf, sx, sy - 1, 1, 3, sc);
        buf[sy * W + sx] = white;
      }
    }
  }

  // ---------- 🔬 12 Reflected-Light Ore Microscopy Ocular Views (128x76) ----------
  function drawOreMicroscope(buf, spec, seed) {
    const housing = hex('#090d16');
    const bezel = hex('#334155');
    const bezelHi = hex('#64748b');
    const crossCol = hex('#475569');
    const white = hex('#f8fafc');
    const [mBg, mP1, mP2, mGlow] = (spec.microColors || ['#1e293b','#94a3b8','#facc15','#ef4444']).map(hex);

    buf.fill(housing);

    const cx = 64, cy = 38, R = 33;
    fillCircle(buf, cx, cy, R + 2, bezelHi);
    fillCircle(buf, cx, cy, R + 1, bezel);
    fillCircle(buf, cx, cy, R, mBg);

    const rng = makeRng(seed + spec.idx * 53);
    const r2 = (R - 1) * (R - 1);

    function inLens(x, y) {
      const dx = x - cx, dy = y - cy;
      return dx * dx + dy * dy <= r2;
    }

    function lensPx(x, y, col, s = 1) {
      for (let dy = 0; dy < s; dy++) {
        for (let dx = 0; dx < s; dx++) {
          const px = (x | 0) + dx, py = (y | 0) + dy;
          if (px >= 0 && px < W && py >= 0 && py < H && inLens(px, py)) {
            buf[py * W + px] = col;
          }
        }
      }
    }

    function lensLine(x0, y0, x1, y1, col, w = 1) {
      let ix0 = x0 | 0, iy0 = y0 | 0;
      const ix1 = x1 | 0, iy1 = y1 | 0;
      const dx = Math.abs(ix1 - ix0), dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1, sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;
      while (true) {
        lensPx(ix0, iy0, col, w);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; ix0 += sx; }
        if (e2 < dx) { err += dx; iy0 += sy; }
      }
    }

    switch (spec.micro) {
      case 'martite_111': {
        // Magnetite grain replaced along (111) octahedral planes by bright hematite
        for (let y = cy - R; y <= cy + R; y++) {
          for (let x = cx - R; x <= cx + R; x++) {
            if (!inLens(x, y)) continue;
            if (Math.abs(x - cx) + Math.abs(y - cy) < 36) buf[y * W + x] = mP1;
          }
        }
        for (let k = -24; k <= 24; k += 6) {
          lensLine(cx - 26, cy + k - 14, cx + 26, cy + k + 14, mP2, 2);
          lensLine(cx - 26, cy + k + 14, cx + 26, cy + k - 14, mP2, 1);
          lensLine(cx + k, cy - 28, cx + k, cy + 28, mGlow, 1);
        }
        break;
      }
      case 'gold_fracture': {
        // Cataclastic pyrite/arsenopyrite host cut by blazing bright native gold veins
        const blocks = [[-22,-20,19,17],[1,-22,20,18],[-24,1,21,19],[2,0,22,20],[-8,-8,14,14]];
        blocks.forEach(([bx, by, bw, bh]) => {
          for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) lensPx(cx + bx + x, cy + by + y, mP1);
        });
        // Bright gold filling fractures
        lensLine(cx - 28, cy - 3, cx + 28, cy + 2, mP2, 3);
        lensLine(cx - 2, cy - 28, cx + 3, cy + 28, mP2, 3);
        lensLine(cx - 18, cy + 16, cx + 18, cy - 16, mP2, 2);
        lensPx(cx - 1, cy - 1, mGlow, 4);
        break;
      }
      case 'rutile_red': {
        // Twinned plates flooded with glowing crimson/ruby internal reflections
        for (let y = cy - R; y <= cy + R; y++) {
          for (let x = cx - R; x <= cx + R; x++) {
            if (!inLens(x, y)) continue;
            const band = ((x + y * 2) >> 3) & 1;
            buf[y * W + x] = band ? mP1 : mP2;
          }
        }
        for (let i = 0; i < 16; i++) {
          const gx = cx - 22 + ((rng() * 44) | 0);
          const gy = cy - 22 + ((rng() * 44) | 0);
          lensPx(gx, gy, mGlow, 4 + ((rng() * 5) | 0));
        }
        break;
      }
      case 'moly_flakes': {
        // Curved strongly bireflectant (bright white vs slate gray) foliated blades
        for (let i = -3; i <= 3; i++) {
          const baseCol = (i & 1) === 0 ? mP2 : mP1;
          for (let x = -30; x <= 30; x++) {
            const waveY = cy + i * 7 + Math.round(Math.sin((x + i * 5) * 0.13) * 5);
            lensPx(cx + x, waveY, baseCol, 3);
            if (i === 0 && x % 4 === 0) lensPx(cx + x, waveY, mGlow, 2);
          }
        }
        break;
      }
      case 'chalco_disease': {
        // Sphalerite host dusted with micron chalcopyrite blebs + framboidal pyrite spheres
        for (let y = cy - R; y <= cy + R; y++) {
          for (let x = cx - R; x <= cx + R; x++) {
            if (inLens(x, y)) buf[y * W + x] = mP1;
          }
        }
        // Framboidal raspberry clusters
        [[-12,-10],[13,-8],[-8,13],[12,11]].forEach(([fx, fy]) => {
          for (let dy = -5; dy <= 5; dy += 2) {
            for (let dx = -5; dx <= 5; dx += 2) {
              if (dx * dx + dy * dy <= 28) lensPx(cx + fx + dx, cy + fy + dy, mP2, 2);
            }
          }
        });
        // Micron chalcopyrite disease blebs
        for (let i = 0; i < 55; i++) {
          lensPx(cx - 26 + rng() * 52, cy - 26 + rng() * 52, mGlow, 1);
        }
        break;
      }
      case 'flame_exsolution': {
        // Pyrrhotite host with jagged flame-like pentlandite exsolution + rounded cumulates
        for (let y = cy - R; y <= cy + R; y++) {
          for (let x = cx - R; x <= cx + R; x++) {
            if (inLens(x, y)) buf[y * W + x] = mP1;
          }
        }
        // Rounded dark silicate cumulates
        [[-16,-12,8],[16,-10,7],[-14,15,7],[15,14,8]].forEach(([ox, oy, or]) => {
          for (let y = -or; y <= or; y++) for (let x = -or; x <= or; x++) {
            if (x * x + y * y <= or * or) lensPx(cx + ox + x, cy + oy + y, mBg);
          }
        });
        // Jagged pentlandite flames sprouting from central grain boundary!
        lensLine(cx - 28, cy, cx + 28, cy, mGlow, 1);
        for (let x = -22; x <= 22; x += 5) {
          const fh = 6 + ((rng() * 9) | 0);
          lensLine(cx + x, cy, cx + x + 2, cy - fh, mP2, 2);
          lensLine(cx + x, cy, cx + x - 2, cy + fh, mP2, 2);
        }
        break;
      }
      case 'covellite_rim': {
        // Brassy chalcopyrite core rimmed by indigo + fiery-orange anisotropic covellite!
        for (let y = -18; y <= 18; y++) {
          for (let x = -20; x <= 20; x++) {
            const d = Math.sqrt(x * x + y * y);
            if (d < 12) lensPx(cx + x, cy + y, mP1);
            else if (d < 17) lensPx(cx + x, cy + y, ((x + y) & 2) ? mGlow : mP2);
            else if (d < 21) lensPx(cx + x, cy + y, mP2);
          }
        }
        break;
      }
      case 'galena_pits': {
        // Mirror-white galena stamped with crisp black equilateral triangular cleavage pits!
        for (let y = cy - R; y <= cy + R; y++) {
          for (let x = cx - R; x <= cx + R; x++) {
            if (inLens(x, y)) buf[y * W + x] = (x > cx + 10) ? mP2 : mP1;
          }
        }
        const pits = [[-14,-12,7],[-2,-4,8],[-16,8,6],[-3,13,7],[4,-16,5]];
        pits.forEach(([px, py, sz]) => {
          for (let row = 0; row < sz; row++) {
            const w = sz - row;
            for (let col = 0; col < w; col++) {
              lensPx(cx + px + col + (row >> 1), cy + py + row, housing);
            }
          }
        });
        break;
      }
      case 'ilmenite_trellis': {
        // Dense 60-degree intersecting ilmenite trellis lamellae in titanomagnetite
        for (let y = cy - R; y <= cy + R; y++) {
          for (let x = cx - R; x <= cx + R; x++) {
            if (inLens(x, y)) buf[y * W + x] = mP1;
          }
        }
        for (let k = -32; k <= 32; k += 7) {
          lensLine(cx - 28, cy + k - 16, cx + 28, cy + k + 16, mP2, 1);
          lensLine(cx - 28, cy + k + 16, cx + 28, cy + k - 16, mGlow, 1);
        }
        break;
      }
      case 'pitchblende_botry': {
        // Concentric colloform botryoidal rings cut by radial shrinkage cracks
        for (let y = cy - R; y <= cy + R; y++) {
          for (let x = cx - R; x <= cx + R; x++) {
            if (!inLens(x, y)) continue;
            const d = Math.sqrt((x - cx + 6) ** 2 + (y - cy - 4) ** 2);
            const ring = (d / 3.5) | 0;
            buf[y * W + x] = ring % 3 === 0 ? mP1 : ring % 3 === 1 ? mP2 : mBg;
          }
        }
        // Radial syneresis cracks
        for (let a = 0; a < 6; a++) {
          const ang = a * 1.05;
          lensLine(cx - 6, cy + 4, cx - 6 + Math.cos(ang) * 28, cy + 4 + Math.sin(ang) * 28, mGlow, 1);
        }
        break;
      }
      case 'carlin_rim': {
        // Barren euhedral pyrite cores overgrown by fuzzy Au-rich arsenian rims
        const crystals = [[-13,-9,9],[11,-8,8],[-2,10,10]];
        crystals.forEach(([px, py, sz]) => {
          for (let y = -sz - 3; y <= sz + 3; y++) {
            for (let x = -sz - 3; x <= sz + 3; x++) {
              const ad = Math.max(Math.abs(x), Math.abs(y));
              if (ad <= sz - 2) lensPx(cx + px + x, cy + py + y, mP1);
              else if (ad <= sz + 2) lensPx(cx + px + x, cy + py + y, ((x + y) & 1) ? mP2 : mGlow);
            }
          }
        });
        break;
      }
      case 'granoblastic_120':
      default: {
        // Voronoi polygonal mosaic with crisp 120-degree annealed triple junctions!
        const seeds = [
          [-16,-14,mP1],[4,-17,mP2],[18,-8,mP1],
          [-19,6,mP2],[-1,0,mGlow],[16,11,mP2],
          [-9,19,mP1],[8,20,mP1]
        ];
        for (let y = cy - R; y <= cy + R; y++) {
          for (let x = cx - R; x <= cx + R; x++) {
            if (!inLens(x, y)) continue;
            let d1 = 99999, d2 = 99999, col = mP1;
            for (let i = 0; i < seeds.length; i++) {
              const s = seeds[i];
              const d = (x - (cx + s[0])) ** 2 + (y - (cy + s[1])) ** 2;
              if (d < d1) { d2 = d1; d1 = d; col = s[2]; }
              else if (d < d2) { d2 = d; }
            }
            buf[y * W + x] = (Math.sqrt(d2) - Math.sqrt(d1) < 1.3) ? mBg : col;
          }
        }
        break;
      }
    }

    // Polarized ocular micrometer crosshairs (subtle dashed) & 200 μm scale bar
    for (let x = cx - R + 2; x <= cx + R - 2; x += 3) buf[cy * W + x] = crossCol;
    for (let y = cy - R + 2; y <= cy + R - 2; y += 3) buf[y * W + cx] = crossCol;

    // Bottom-right scale bar
    fillRect(buf, 102, 68, 20, 2, white);
    fillRect(buf, 102, 66, 1, 5, white);
    fillRect(buf, 121, 66, 1, 5, white);
    // Top-left XPL optical indicator pips
    fillRect(buf, 6, 6, 4, 4, hex('#f59e0b'));
    fillRect(buf, 12, 6, 4, 4, hex('#38bdf8'));
  }

  // ---------- Curated Nano Banana 2.1 HD Specimen & Ore Microscopy Assets (WebP Dual-Tier) ----------
  const HD_HAND_IDS = [
    'bayan_obo_ree', 'jiaodong_gold', 'dabie_eclogite', 'qinling_moly',
    'dexing_porphyry', 'daye_skarn', 'nanling_wolframite', 'gannan_hree',
    'panzhihua_vti', 'wanshan_cinnabar', 'qulong_adakite', 'luobusa_chromite',
    'jinchuan_ni', 'qarhan_carnallite', 'koktokay_pegmatite', 'tarim_basalt',
    'hokuroku_kuroko', 'hishikari_electrum', 'mogok_painite', 'hpakan_jadeite',
    'norilsk_pge', 'siberian_traps', 'urals_platinum', 'urals_demantoid',
    'muruntau_gold', 'kazakh_uranium', 'semail_ophiolite', 'sar_cheshmeh_cu',
    'kiruna_ioa', 'kola_loparite', 'bor_enargite', 'alpine_blueschist',
    'lubin_kupferschiefer', 'erzgebirge_greisen', 'rio_tinto_vms', 'almaden_mercury',
    'cornwall_cassiterite', 'siccar_unconformity', 'iceland_spar', 'tag_black_smoker',
    'bushveld_merensky', 'witwatersrand_banket', 'rossing_alaskite', 'tsumeb_dioptase',
    'katanga_carrollite', 'kamoa_chalcocite', 'lengai_carbonatite', 'merelani_tanzanite',
    'obuasi_gold', 'guinea_bauxite', 'bou_azzer_cobalt',
    'sudbury_shatter', 'athabasca_pitchblende', 'viburnum_mvt', 'keweenaw_copper',
    'red_dog_sedex', 'burgess_anomalocaris', 'carlin_jasperoid', 'bingham_porphyry',
    'chicxulub_kp', 'fresnillo_ruby_silver', 'muzo_trapiche', 'fruta_del_norte_au',
    'escondida_covellite', 'atacama_li_brine', 'carajas_specularite', 'araxa_pyrochlore',
    'jack_hills_zircon', 'kambalda_komatiite', 'olympic_dam_iocg', 'broken_hill_pbzn',
    'grasberg_cuau', 'new_caledonia_garnierite', 'taupo_sinter', 'alpine_pseudotachylyte',
    'mariana_boninite', 'okinawa_chimney', 'ccz_mn_nodule', 'epr_pillow_vent'
  ];

  const HD_MICRO_IDS = [
    'bayan_obo_ree', 'jiaodong_gold', 'dabie_eclogite', 'qinling_moly',
    'dexing_porphyry', 'daye_skarn', 'nanling_wolframite', 'gannan_hree',
    'panzhihua_vti', 'wanshan_cinnabar', 'qulong_adakite', 'luobusa_chromite',
    'jinchuan_ni', 'qarhan_carnallite', 'koktokay_pegmatite', 'tarim_basalt',
    'hokuroku_kuroko', 'hishikari_electrum', 'mogok_painite', 'hpakan_jadeite',
    'norilsk_pge', 'siberian_traps', 'urals_platinum', 'urals_demantoid',
    'muruntau_gold', 'kazakh_uranium', 'semail_ophiolite', 'sar_cheshmeh_cu',
    'kiruna_ioa', 'kola_loparite', 'bor_enargite', 'alpine_blueschist',
    'lubin_kupferschiefer', 'erzgebirge_greisen', 'rio_tinto_vms', 'almaden_mercury',
    'cornwall_cassiterite', 'siccar_unconformity', 'iceland_spar', 'tag_black_smoker',
    'bushveld_merensky', 'witwatersrand_banket', 'rossing_alaskite', 'tsumeb_dioptase',
    'katanga_carrollite', 'kamoa_chalcocite', 'lengai_carbonatite', 'merelani_tanzanite',
    'obuasi_gold', 'guinea_bauxite', 'bou_azzer_cobalt', 'sudbury_shatter',
    'athabasca_pitchblende', 'viburnum_mvt', 'keweenaw_copper', 'red_dog_sedex',
    'burgess_anomalocaris', 'carlin_jasperoid', 'bingham_porphyry', 'chicxulub_kp',
    'fresnillo_ruby_silver', 'muzo_trapiche', 'fruta_del_norte_au', 'escondida_covellite',
    'atacama_li_brine', 'carajas_specularite', 'araxa_pyrochlore', 'jack_hills_zircon',
    'kambalda_komatiite', 'olympic_dam_iocg', 'broken_hill_pbzn', 'grasberg_cuau',
    'new_caledonia_garnierite', 'taupo_sinter', 'alpine_pseudotachylyte', 'mariana_boninite',
    'okinawa_chimney', 'ccz_mn_nodule', 'epr_pillow_vent'
  ];

  const PACK_ART_IDS = [
    'basic', 'china', 'golden', 'soul', 'craton',
    'subduction', 'collision', 'rift', 'basin', 'ocean'
  ];

  const HD_CARD_ART = { hand: Object.create(null), thumb: Object.create(null), micro: Object.create(null), packs: Object.create(null) };
  for (let i = 0; i < HD_HAND_IDS.length; i++) {
    const id = HD_HAND_IDS[i];
    HD_CARD_ART.hand[id] = `assets/cards/hand/${id}.webp`;
    HD_CARD_ART.thumb[id] = `assets/cards/thumb/${id}.webp`;
  }
  for (let i = 0; i < HD_MICRO_IDS.length; i++) {
    const id = HD_MICRO_IDS[i];
    HD_CARD_ART.micro[id] = `assets/cards/micro/${id}.webp`;
  }
  for (let i = 0; i < PACK_ART_IDS.length; i++) {
    const pid = PACK_ART_IDS[i];
    HD_CARD_ART.packs[pid] = `assets/packs/${pid}.webp`;
  }

  function getPackArtUrl(packId) {
    if (!packId) return null;
    if (packId === 'basic10') return HD_CARD_ART.packs.basic || null;
    return HD_CARD_ART.packs[packId] || null;
  }

  function getHdArtUrl(specOrId, isMicro = false, size = 'full') {
    const id = typeof specOrId === 'string' ? specOrId : (specOrId && specOrId.id);
    if (!id) return null;
    if (isMicro) return HD_CARD_ART.micro[id] || null;
    if (size === 'thumb') return HD_CARD_ART.thumb[id] || HD_CARD_ART.hand[id] || null;
    return HD_CARD_ART.hand[id] || null;
  }

  function hasHdArt(specOrId, isMicro = false) {
    return !!getHdArtUrl(specOrId, isMicro, 'full');
  }

  // ---------- Public Fast Renderer (Nano Banana WebP Dual-Tier + Procedural Pixel Fallback) ----------
  function renderCardArt(spec, rarity, seed, isMicro = false, size = 'full') {
    const hdUrl = getHdArtUrl(spec, isMicro, size);
    if (hdUrl) return hdUrl;

    const bucket = (seed || 0) & 3;
    const key = isMicro ? `M_${spec.id}_${bucket}` : `H_${spec.id}_${rarity}_${bucket}`;
    const hit = urlCache.get(key);
    if (hit) return hit;

    if (!ensureCanvas()) return '';

    if (isMicro) {
      drawOreMicroscope(sharedBuf, spec, bucket);
    } else {
      const bg = getBiomeBuffer(spec.biome, bucket);
      sharedBuf.set(bg);
      drawHandSpecimen(sharedBuf, spec, rarity, bucket);
    }

    sharedCtx.putImageData(sharedImgData, 0, 0);
    const url = sharedCanvas.toDataURL('image/png');

    if (urlCache.size >= MAX_URL_CACHE) {
      const oldestKey = urlCache.keys().next().value;
      urlCache.delete(oldestKey);
    }
    urlCache.set(key, url);
    return url;
  }

  // ---------- 6-Axis Clickable SVG Radar Chart ----------
  function buildRadarSVG(stats, rarity, lang) {
    const T = window.GEO_DATA.I18N[lang] || window.GEO_DATA.I18N.zh;
    const keys = [
      { key: 'hardness', label: T.statHardness },
      { key: 'depth', label: T.statDepth },
      { key: 'age', label: T.statAge },
      { key: 'luster', label: T.statLuster },
      { key: 'rarity', label: T.statRarity },
      { key: 'science', label: T.statScience }
    ];

    const cx = 135, cy = 86, maxR = 54, scaleMax = 150;
    const fillColors = {
      N: 'rgba(100,116,139,0.28)', R: 'rgba(59,130,246,0.32)',
      SR: 'rgba(168,85,247,0.34)', SSR: 'rgba(245,158,11,0.36)', UR: 'rgba(236,72,153,0.36)'
    };
    const strokeColors = {
      N: '#64748b', R: '#3b82f6', SR: '#a855f7', SSR: '#f59e0b', UR: '#ec4899'
    };

    function pt(i, frac) {
      const a = (-Math.PI / 2) + (i * Math.PI) / 3;
      return [cx + Math.cos(a) * maxR * frac, cy + Math.sin(a) * maxR * frac];
    }

    let webs = '';
    [0.34, 0.67, 1.0].forEach(f => {
      const p = keys.map((_, i) => pt(i, f).map(n => n.toFixed(1)).join(',')).join(' ');
      webs += `<polygon points="${p}" fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="1"/>`;
    });

    let spokes = '';
    for (let i = 0; i < 6; i++) {
      const [x, y] = pt(i, 1);
      spokes += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.24)" stroke-width="1"/>`;
    }

    const dataPts = keys.map((k, i) => {
      const v = Math.min(scaleMax, Math.max(10, stats[k.key] || 0));
      return pt(i, v / scaleMax).map(n => n.toFixed(1)).join(',');
    }).join(' ');

    let dots = '', labels = '';
    keys.forEach((k, i) => {
      const val = stats[k.key] || 0;
      const tier = window.GEO_DATA.statTier(val);
      const [dx, dy] = pt(i, Math.min(scaleMax, Math.max(10, val)) / scaleMax);
      dots += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="3" fill="${strokeColors[rarity] || '#3b82f6'}" stroke="#fff" stroke-width="1"/>`;

      const [lx, ly] = pt(i, 1.35);
      const anchor = Math.abs(lx - cx) < 6 ? 'middle' : lx < cx ? 'end' : 'start';
      const tc = tier === 'UR' ? '#ec4899' : tier === 'SSR' ? '#d97706' : tier === 'SR' ? '#9333ea' : tier === 'R' ? '#2563eb' : '#475569';
      labels += `<g class="radar-label-btn" data-stat="${k.key}" style="cursor:pointer"><text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="${anchor}" class="radar-name">${k.label}</text><text x="${lx.toFixed(1)}" y="${(ly + 10).toFixed(1)}" text-anchor="${anchor}" class="radar-val" fill="${tc}">${val}${tier ? ' ' + tier : ''}</text></g>`;
    });

    return `<svg viewBox="0 0 270 172" class="radar-svg" role="img">${webs}${spokes}<polygon points="${dataPts}" fill="${fillColors[rarity] || fillColors.N}" stroke="${strokeColors[rarity] || strokeColors.N}" stroke-width="2" stroke-linejoin="round"/>${dots}${labels}</svg>`;
  }

  return {
    HD_CARD_ART,
    getHdArtUrl,
    hasHdArt,
    getPackArtUrl,
    renderCardArt,
    renderSpecimenToDataURL: renderCardArt,
    buildRadarSVG
  };
})();
