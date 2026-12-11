/* ==========================================================================
   1 in 4.6 Billion v3.2 — Real-Time 3D WebGL Foil Booster Pack Engine
   Inspired by PB-193/Mukumuku & Pokémon TCG Pocket 3D pack mechanics.
   Built on vendored Three.js (MIT) with procedural 3D pillow-pouch geometry,
   corrugated foil crimps, 3D back fin-seal flap, PBR iridescent foil material,
   360° interactive orbit, and real-time 3D top-cap peel & particle rip burst.
   ========================================================================== */
(function (global) {
  'use strict';

  const PACK_W = 2.06;
  const PACK_H = 3.12;
  const V_TEAR = 0.805; // Normalized height where top foil strip separates
  const MAX_PUFF = 0.21; // Half-thickness at pillow center (total thickness ~0.44)

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function hexToRgb(hex) {
    const m = String(hex || '#e2b857').replace('#', '');
    const full = m.length === 3 ? m.split('').map(c => c + c).join('') : m;
    const n = parseInt(full, 16);
    if (Number.isNaN(n)) return { r: 226, g: 184, b: 87 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  // Exact pillow pouch 3D profile at normalized (u, v) in [0, 1] x [0, 1]
  function evalPouchSurface(u, v) {
    const x = (u - 0.5) * PACK_W;
    let y = (v - 0.5) * PACK_H;

    // Serrated zigzag foil teeth along very top and bottom edges
    const teethPhase = Math.abs(((u * 28) % 1) - 0.5) * 2; // 0..1
    if (v <= 0.004) y -= teethPhase * 0.036;
    else if (v >= 0.996) y += teethPhase * 0.036;

    // Horizontal pillow arch: tight sealed side edges, plump center
    const sx = Math.max(0, Math.sin(Math.PI * u));
    const hx = Math.pow(sx, 0.54);

    // Vertical pillow envelope: flat at crimps, puffed across card cavity
    const botRamp = smoothstep(0.082, 0.175, v);
    const topRamp = 1 - smoothstep(0.818, 0.908, v);
    const vy = Math.max(0, botRamp * topRamp);

    // Real 3D corrugated heat-seal crimp ribs at top and bottom bands
    const inBotCrimp = 1 - smoothstep(0.068, 0.088, v);
    const inTopCrimp = smoothstep(0.902, 0.922, v);
    const crimpMask = Math.max(inBotCrimp, inTopCrimp);
    const crimpWave = Math.sin(u * 40 * Math.PI * 2) * 0.0115 * crimpMask;

    // Subtle horizontal foil-tension creases near crimp transitions
    const botCrease = Math.exp(-Math.pow((v - 0.115) / 0.032, 2));
    const topCrease = Math.exp(-Math.pow((v - 0.875) / 0.032, 2));
    const wrinkle = (botCrease + topCrease) * Math.sin(u * 11 * Math.PI) * Math.sin(u * Math.PI) * 0.0075;

    // Subtle side edge gusset pinch
    const edgeThick = 0.014;
    const zHalf = edgeThick + MAX_PUFF * hx * vy + crimpWave + wrinkle;
    return { x, y, zHalf: Math.max(0.011, zHalf) };
  }

  // Build front OR back curved face BufferGeometry for v in [vMin, vMax]
  function createFaceGeometry(THREE, vMin, vMax, segX, segY, isBack) {
    const cols = segX + 1;
    const rows = segY + 1;
    const positions = new Float32Array(cols * rows * 3);
    const uvs = new Float32Array(cols * rows * 2);
    const indices = [];

    let p = 0, t = 0;
    for (let iy = 0; iy < rows; iy++) {
      const fy = iy / segY;
      const v = vMin + (vMax - vMin) * fy;
      for (let ix = 0; ix < cols; ix++) {
        const u = ix / segX;
        const pt = evalPouchSurface(u, v);
        positions[p++] = pt.x;
        positions[p++] = pt.y;
        positions[p++] = isBack ? -pt.zHalf : pt.zHalf;
        // Mirror U on back so typography reads left-to-right when rotated 180 deg
        uvs[t++] = isBack ? (1 - u) : u;
        uvs[t++] = v;
      }
    }

    for (let iy = 0; iy < segY; iy++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = iy * cols + ix;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        if (!isBack) {
          indices.push(a, b, d, a, d, c);
        } else {
          indices.push(a, d, b, a, c, d);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // Build watertight stitched metallic side walls + top/bottom crimp seams
  function createRimGeometry(THREE, vMin, vMax, segX, segY, capBottom, capTop) {
    const pos = [];
    const uvs = [];
    const idx = [];

    function addStrip(pointsA, pointsB, reverse) {
      const base = pos.length / 3;
      const n = pointsA.length;
      for (let i = 0; i < n; i++) {
        const a = pointsA[i];
        const b = pointsB[i];
        pos.push(a.x, a.y, a.z);
        uvs.push(i / (n - 1), 0);
        pos.push(b.x, b.y, b.z);
        uvs.push(i / (n - 1), 1);
      }
      for (let i = 0; i < n - 1; i++) {
        const i0 = base + i * 2;
        const i1 = i0 + 1;
        const i2 = i0 + 2;
        const i3 = i0 + 3;
        if (!reverse) {
          idx.push(i0, i2, i3, i0, i3, i1);
        } else {
          idx.push(i0, i3, i2, i0, i1, i3);
        }
      }
    }

    // Left edge (u = 0) & Right edge (u = 1)
    const leftF = [], leftB = [], rightF = [], rightB = [];
    for (let iy = 0; iy <= segY; iy++) {
      const v = vMin + (vMax - vMin) * (iy / segY);
      const pl = evalPouchSurface(0, v);
      leftF.push({ x: pl.x, y: pl.y, z: pl.zHalf });
      leftB.push({ x: pl.x, y: pl.y, z: -pl.zHalf });
      const pr = evalPouchSurface(1, v);
      rightF.push({ x: pr.x, y: pr.y, z: pr.zHalf });
      rightB.push({ x: pr.x, y: pr.y, z: -pr.zHalf });
    }
    addStrip(leftF, leftB, true);
    addStrip(rightF, rightB, false);

    if (capBottom) {
      const bf = [], bb = [];
      for (let ix = 0; ix <= segX; ix++) {
        const u = ix / segX;
        const pt = evalPouchSurface(u, vMin);
        bf.push({ x: pt.x, y: pt.y, z: pt.zHalf });
        bb.push({ x: pt.x, y: pt.y, z: -pt.zHalf });
      }
      addStrip(bf, bb, false);
    }

    if (capTop) {
      const tf = [], tb = [];
      for (let ix = 0; ix <= segX; ix++) {
        const u = ix / segX;
        const pt = evalPouchSurface(u, vMax);
        tf.push({ x: pt.x, y: pt.y, z: pt.zHalf });
        tb.push({ x: pt.x, y: pt.y, z: -pt.zHalf });
      }
      addStrip(tf, tb, true);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  // Build authentic 3D folded center back fin-seal flap (just like physical TCG foil packs)
  function createBackFinSealGeometry(THREE, vMin, vMax, segY) {
    const flapW = 0.24;
    const rows = segY + 1;
    const positions = new Float32Array(rows * 2 * 3);
    const uvs = new Float32Array(rows * 2 * 2);
    const indices = [];

    let p = 0, t = 0;
    for (let iy = 0; iy < rows; iy++) {
      const fy = iy / segY;
      const v = vMin + (vMax - vMin) * fy;
      const center = evalPouchSurface(0.5, v);
      // Spine attachment slightly embedded on back surface
      const zRoot = -center.zHalf - 0.002;
      // Folded rightwards along back with slight 3D lift
      const zTip = -center.zHalf - 0.032 - 0.01 * Math.sin(v * Math.PI);
      positions[p++] = 0.0;
      positions[p++] = center.y;
      positions[p++] = zRoot;
      uvs[t++] = 0;
      uvs[t++] = fy;

      positions[p++] = flapW;
      positions[p++] = center.y;
      positions[p++] = zTip;
      uvs[t++] = 1;
      uvs[t++] = fy;
    }

    for (let iy = 0; iy < segY; iy++) {
      const a = iy * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, d, a, d, c);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // Procedural studio environment map via PMREMGenerator (zero external HDR files)
  function createStudioEnvMap(THREE, renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0c1322);

    const panels = [
      { pos: [4, 3.5, 4.5], rot: [0, -0.7, 0], size: [4.5, 6.0], color: 0xfff3d6, mult: 2.2 }, // Warm key softbox
      { pos: [-5, 1.5, 3.0], rot: [0, 1.0, 0], size: [3.2, 6.5], color: 0x7dd3fc, mult: 1.9 }, // Cool cyan rim strip
      { pos: [0, 6.0, 0.5], rot: [Math.PI / 2, 0, 0], size: [7.5, 4.0], color: 0xffffff, mult: 1.6 }, // Overhead gallery bar
      { pos: [3.5, -2.5, -4.0], rot: [0, Math.PI + 0.6, 0], size: [5.0, 4.0], color: 0xf472b6, mult: 1.3 }, // Back iridescence accent
      { pos: [-3.5, 2.0, -4.5], rot: [0, Math.PI - 0.5, 0], size: [4.5, 5.0], color: 0xfde047, mult: 1.5 }  // Back gold rim
    ];

    panels.forEach(cfg => {
      const mat = new THREE.MeshBasicMaterial({ color: cfg.color, side: THREE.DoubleSide });
      mat.color.multiplyScalar(cfg.mult);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cfg.size[0], cfg.size[1]), mat);
      mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      mesh.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
      envScene.add(mesh);
    });

    const rt = pmrem.fromScene(envScene, 0.035);
    pmrem.dispose();
    return rt;
  }

  // Procedural bump + roughness maps for realistic flexible Mylar metallic foil
  function createFoilMicroMaps(THREE) {
    const size = 512;
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bctx = bumpCanvas.getContext('2d');

    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    // Fine vertical metallic brushing + diagonal foil tension sheen
    for (let x = 0; x < size; x += 2) {
      const v = 122 + Math.floor(Math.sin(x * 0.45) * 6 + Math.sin(x * 1.9) * 4);
      bctx.fillStyle = `rgb(${v},${v},${v})`;
      bctx.fillRect(x, 0, 2, size);
    }

    // Crisp corrugated ribs in top and bottom crimp zones (canvas Y=0 is top, v=1)
    const topCrimpPx = Math.floor(size * 0.095);
    const botCrimpStart = Math.floor(size * 0.915);
    for (let x = 0; x < size; x++) {
      const rib = Math.round(128 + Math.sin((x / size) * 40 * Math.PI * 2) * 98);
      bctx.fillStyle = `rgb(${rib},${rib},${rib})`;
      bctx.fillRect(x, 0, 1, topCrimpPx);
      bctx.fillRect(x, botCrimpStart, 1, size - botCrimpStart);
    }

    // Horizontal heat-seal seam line right below top crimp & above bottom crimp
    bctx.fillStyle = '#d8d8d8';
    bctx.fillRect(0, topCrimpPx, size, 3);
    bctx.fillRect(0, botCrimpStart - 3, size, 3);

    // Tear guide subtle emboss at v = V_TEAR -> canvas y = (1 - V_TEAR) * size
    const tearY = Math.round((1 - V_TEAR) * size);
    bctx.strokeStyle = '#383838';
    bctx.lineWidth = 2;
    bctx.setLineDash([8, 6]);
    bctx.beginPath();
    bctx.moveTo(0, tearY);
    bctx.lineTo(size, tearY);
    bctx.stroke();

    // Roughness map: shinier metal in crimps & borders, velvety metallic satin over artwork
    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rctx = roughCanvas.getContext('2d');
    rctx.fillStyle = '#4a4a4a'; // ~0.29 roughness across artwork
    rctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#222222'; // ~0.13 mirror-like foil in crimps
    rctx.fillRect(0, 0, size, topCrimpPx + 4);
    rctx.fillRect(0, botCrimpStart - 4, size, size - botCrimpStart + 4);
    // Shiny holographic side bevels
    const gradL = rctx.createLinearGradient(0, 0, 38, 0);
    gradL.addColorStop(0, '#1e1e1e');
    gradL.addColorStop(1, 'rgba(74,74,74,0)');
    rctx.fillStyle = gradL;
    rctx.fillRect(0, 0, 38, size);
    const gradR = rctx.createLinearGradient(size - 38, 0, size, 0);
    gradR.addColorStop(0, 'rgba(74,74,74,0)');
    gradR.addColorStop(1, '#1e1e1e');
    rctx.fillStyle = gradR;
    rctx.fillRect(size - 38, 0, 38, size);

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = bumpMap.wrapT = THREE.ClampToEdgeWrapping;
    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
    return { bumpMap, roughnessMap };
  }

  // Draw crisp high-res front booster pack wrapper texture (art + typography + tear seal)
  function renderFrontCanvas(canvas, info, artImg) {
    const W = canvas.width;
    const H = canvas.height;
    const ctx = canvas.getContext('2d');
    const accent = info.accent || '#e2b857';
    const c1 = info.color1 || '#1e293b';
    const c2 = info.color2 || '#090d16';

    // Base rich gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, c1);
    bg.addColorStop(1, c2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const topCrimpH = Math.round(H * 0.09);
    const tearY = Math.round((1 - V_TEAR) * H);
    const botCrimpY = Math.round(H * 0.916);

    // Draw Nano Banana pack cover art full-bleed across pouch body
    if (artImg && artImg.complete && artImg.naturalWidth > 0) {
      const bodyTop = tearY - 8;
      const bodyH = botCrimpY - bodyTop + 10;
      const imgRatio = artImg.naturalWidth / artImg.naturalHeight;
      const boxRatio = W / bodyH;
      let sx = 0, sy = 0, sw = artImg.naturalWidth, sh = artImg.naturalHeight;
      if (imgRatio > boxRatio) {
        sw = artImg.naturalHeight * boxRatio;
        sx = (artImg.naturalWidth - sw) / 2;
      } else {
        sh = artImg.naturalWidth / boxRatio;
        sy = (artImg.naturalHeight - sh) / 2;
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, bodyTop, W, bodyH);
      ctx.clip();
      ctx.drawImage(artImg, sx, sy, sw, sh, 0, bodyTop, W, bodyH);
      ctx.restore();
    }

    // Vignette & metallic framing over artwork for crisp typography readability
    const vig = ctx.createLinearGradient(0, tearY, 0, botCrimpY);
    vig.addColorStop(0, 'rgba(6, 10, 18, 0.72)');
    vig.addColorStop(0.22, 'rgba(6, 10, 18, 0.06)');
    vig.addColorStop(0.56, 'rgba(6, 10, 18, 0.08)');
    vig.addColorStop(0.84, 'rgba(5, 8, 16, 0.88)');
    vig.addColorStop(1, 'rgba(5, 8, 16, 0.97)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, tearY, W, botCrimpY - tearY);

    // Subtle metallic edge highlight strips
    const sideL = ctx.createLinearGradient(0, 0, 56, 0);
    sideL.addColorStop(0, 'rgba(255,255,255,0.28)');
    sideL.addColorStop(0.4, 'rgba(255,255,255,0.06)');
    sideL.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sideL;
    ctx.fillRect(0, tearY, 56, botCrimpY - tearY);

    const sideR = ctx.createLinearGradient(W - 56, 0, W, 0);
    sideR.addColorStop(0, 'rgba(255,255,255,0)');
    sideR.addColorStop(0.6, 'rgba(255,255,255,0.06)');
    sideR.addColorStop(1, 'rgba(255,255,255,0.26)');
    ctx.fillStyle = sideR;
    ctx.fillRect(W - 56, tearY, 56, botCrimpY - tearY);

    // Top Foil Cap Header (above tear line)
    const capGrad = ctx.createLinearGradient(0, 0, W, tearY);
    capGrad.addColorStop(0, '#0f172a');
    capGrad.addColorStop(0.45, c1);
    capGrad.addColorStop(1, '#0b1120');
    ctx.fillStyle = capGrad;
    ctx.fillRect(0, 0, W, tearY);

    // Corrugated metallic top & bottom crimp bands
    function drawCrimpBand(yStart, bandH) {
      const cg = ctx.createLinearGradient(0, yStart, 0, yStart + bandH);
      cg.addColorStop(0, '#cbd5e1');
      cg.addColorStop(0.32, '#475569');
      cg.addColorStop(0.65, '#94a3b8');
      cg.addColorStop(1, '#1e293b');
      ctx.fillStyle = cg;
      ctx.fillRect(0, yStart, W, bandH);
      for (let x = 0; x < W; x += 14) {
        ctx.fillStyle = 'rgba(255,255,255,0.26)';
        ctx.fillRect(x, yStart, 5, bandH);
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(x + 5, yStart, 5, bandH);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(0, yStart + bandH - 3, W, 3);
    }
    drawCrimpBand(0, topCrimpH);
    drawCrimpBand(botCrimpY, H - botCrimpY);

    // Tear Strip Banner (between topCrimpH and tearY)
    const stripH = tearY - topCrimpH;
    ctx.fillStyle = 'rgba(8, 12, 22, 0.78)';
    ctx.fillRect(0, topCrimpH, W, stripH);

    // Gold scissor pill + Tear instruction
    const pillY = topCrimpH + stripH * 0.22;
    const pillH = stripH * 0.56;
    ctx.fillStyle = '#facc15';
    roundRect(ctx, 36, pillY, 82, pillH, 10);
    ctx.fill();
    ctx.fillStyle = '#1c1917';
    ctx.font = '900 32px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('✂', 62, pillY + pillH / 2 + 1);

    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 30px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText((info.tearText || 'SLIDE TO TEAR →').toUpperCase(), 134, pillY + pillH / 2 + 1);

    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = '800 24px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('4.6B · S01', W - 36, pillY + pillH / 2 + 1);
    ctx.textAlign = 'left';

    // Bright gold dashed tear line
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.moveTo(16, tearY - 2);
    ctx.lineTo(W - 16, tearY - 2);
    ctx.stroke();
    ctx.restore();

    // Inner Embossed Gold Corner Hairline Frame
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 3;
    roundRect(ctx, 28, tearY + 22, W - 56, botCrimpY - tearY - 44, 18);
    ctx.stroke();

    // Top-of-body series mark & tag badge
    ctx.fillStyle = 'rgba(254, 243, 199, 0.9)';
    ctx.font = '900 24px ui-monospace, Consolas, monospace';
    ctx.fillText('GEO ARCHIVE', 52, tearY + 62);

    const tagText = String(info.tag || 'STANDARD').toUpperCase();
    ctx.font = '900 24px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    const tagW = Math.min(340, ctx.measureText(tagText).width + 38);
    ctx.fillStyle = 'rgba(8, 12, 20, 0.78)';
    roundRect(ctx, W - 50 - tagW, tearY + 38, tagW, 46, 10);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    roundRect(ctx, W - 50 - tagW, tearY + 38, tagW, 46, 10);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.fillText(tagText, W - 50 - tagW / 2, tearY + 62);
    ctx.textAlign = 'left';

    // Bottom Typography Stack
    const footY = botCrimpY - 58;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(52, footY - 34);
    ctx.lineTo(W - 52, footY - 34);
    ctx.stroke();

    // Title
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 18;
    ctx.font = '900 50px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    const titleLines = wrapText(ctx, info.name || 'Specimen Pack', W - 104, 2);
    const titleBaseY = footY - 118 - (titleLines.length - 1) * 56;
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, 52, titleBaseY + idx * 56);
    });
    ctx.shadowBlur = 0;

    // Subtitle/desc (1 line clipped)
    ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
    ctx.font = '600 24px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    const descLine = wrapText(ctx, info.desc || '', W - 104, 1)[0] || '';
    ctx.fillText(descLine, 52, footY - 62);

    // Card count & Qty pill
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 28px ui-monospace, Consolas, "PingFang SC", sans-serif';
    ctx.fillText(info.cardsText || '1 SPECIMEN', 52, footY);

    const qtyStr = `×${info.qty || 1}`;
    const qw = Math.max(82, ctx.measureText(qtyStr).width + 34);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
    roundRect(ctx, W - 52 - qw, footY - 24, qw, 46, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, W - 52 - qw, footY - 24, qw, 46, 10);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText(qtyStr, W - 52 - qw / 2, footY);
    ctx.textAlign = 'left';
  }

  // Draw authentic metallic foil back wrapper texture (seen when rotating pack 180 deg!)
  function renderBackCanvas(canvas, info) {
    const W = canvas.width;
    const H = canvas.height;
    const ctx = canvas.getContext('2d');
    const accent = info.accent || '#e2b857';
    const c1 = info.color1 || '#1e293b';
    const c2 = info.color2 || '#090d16';

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, c2);
    bg.addColorStop(0.5, c1);
    bg.addColorStop(1, '#070b14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle geological contour grid watermark
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 2;
    for (let r = 80; r < 680; r += 58) {
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 0.45, r * 0.9, r * 1.25, 0.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    const topCrimpH = Math.round(H * 0.09);
    const botCrimpY = Math.round(H * 0.916);
    const tearY = Math.round((1 - V_TEAR) * H);

    // Metallic crimps
    for (const [y0, bh] of [[0, topCrimpH], [botCrimpY, H - botCrimpY]]) {
      const cg = ctx.createLinearGradient(0, y0, 0, y0 + bh);
      cg.addColorStop(0, '#cbd5e1');
      cg.addColorStop(0.5, '#475569');
      cg.addColorStop(1, '#1e293b');
      ctx.fillStyle = cg;
      ctx.fillRect(0, y0, W, bh);
      for (let x = 0; x < W; x += 14) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x, y0, 5, bh);
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(x + 5, y0, 5, bh);
      }
    }

    // Center spine shadow (underneath the 3D fin-seal flap)
    const spineGrad = ctx.createLinearGradient(W * 0.44, 0, W * 0.56, 0);
    spineGrad.addColorStop(0, 'rgba(0,0,0,0)');
    spineGrad.addColorStop(0.5, 'rgba(0,0,0,0.55)');
    spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(W * 0.44, topCrimpH, W * 0.12, botCrimpY - topCrimpH);

    // Tear line on back
    ctx.strokeStyle = 'rgba(253,224,71,0.5)';
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.moveTo(20, tearY);
    ctx.lineTo(W - 20, tearY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Left column (left of center fin-seal): Museum Archive Seal & Specs
    ctx.fillStyle = accent;
    ctx.font = '900 32px ui-monospace, Consolas, monospace';
    ctx.fillText('1 IN 4.6B', 56, tearY + 90);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '800 22px system-ui, "PingFang SC", sans-serif';
    ctx.fillText('GLOBAL GEOLOGY ARCHIVE', 56, tearY + 132);

    ctx.fillStyle = 'rgba(226,232,240,0.72)';
    ctx.font = '600 20px system-ui, "PingFang SC", sans-serif';
    const backLines = wrapText(ctx, info.desc || 'Authentic sealed geological specimen pack.', 340, 5);
    backLines.forEach((ln, idx) => {
      ctx.fillText(ln, 56, tearY + 195 + idx * 34);
    });

    // Specimen Grading Table
    const tblY = tearY + 410;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    roundRect(ctx, 52, tblY, 345, 250, 14);
    ctx.stroke();
    ctx.fillStyle = 'rgba(8,12,22,0.52)';
    roundRect(ctx, 52, tblY, 345, 250, 14);
    ctx.fill();

    ctx.fillStyle = accent;
    ctx.font = '900 20px ui-monospace, Consolas, monospace';
    ctx.fillText('GRADE SPECTRUM', 74, tblY + 38);
    const grades = [
      ['UR', 'HOLOTYPE · 0.6%', '#f43f5e'],
      ['SSR', 'MUSEUM · 4.0%', '#f59e0b'],
      ['SR', 'RARE ORE · 15.4%', '#a855f7'],
      ['R', 'FIELD · 32.0%', '#38bdf8'],
      ['N', 'SAMPLE · 48.0%', '#94a3b8']
    ];
    grades.forEach(([g, label, col], idx) => {
      const gy = tblY + 78 + idx * 36;
      ctx.fillStyle = col;
      ctx.font = '900 20px ui-monospace, monospace';
      ctx.fillText(g, 74, gy);
      ctx.fillStyle = 'rgba(226,232,240,0.82)';
      ctx.font = '600 18px ui-monospace, monospace';
      ctx.fillText(label, 144, gy);
    });

    // Right column (right of fin-seal): Holographic Seal Stamp + Barcode
    const rx = W * 0.61;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(rx + 120, tearY + 185, 84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rx + 120, tearY + 185, 70, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.font = '900 24px ui-monospace, monospace';
    ctx.fillText('VERIFIED', rx + 120, tearY + 178);
    ctx.font = '800 18px ui-monospace, monospace';
    ctx.fillText('4.60 Ga', rx + 120, tearY + 208);
    ctx.textAlign = 'left';

    // Synthetic Museum Barcode
    const bcY = botCrimpY - 210;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(ctx, rx, bcY, 270, 128, 10);
    ctx.fill();
    ctx.fillStyle = '#090d16';
    let bx = rx + 22;
    const seedStr = String(info.id || 'basic') + '4600000000';
    for (let i = 0; i < 36 && bx < rx + 246; i++) {
      const code = seedStr.charCodeAt(i % seedStr.length);
      const bw = (code % 3) * 2 + 2;
      if (i % 2 === 0) ctx.fillRect(bx, bcY + 18, bw, 74);
      bx += bw + ((code % 2) + 2);
    }
    ctx.font = '700 18px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`GEO-${String(info.id || 'PACK').toUpperCase().slice(0, 6)}-046B`, rx + 135, bcY + 114);
    ctx.textAlign = 'left';

    // Footer imprint
    ctx.fillStyle = 'rgba(148,163,184,0.72)';
    ctx.font = '700 18px ui-monospace, monospace';
    ctx.fillText('OPTICAL PETROLOGY & ORE MICROSCOPY EDITION', 56, botCrimpY - 40);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapText(ctx, text, maxW, maxLines) {
    const str = String(text || '');
    const lines = [];
    let cur = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ctx.measureText(cur + ch).width > maxW && cur.length > 0) {
        lines.push(cur);
        cur = ch;
        if (lines.length >= maxLines) break;
      } else {
        cur += ch;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    if (lines.length === maxLines && str.length > lines.join('').length) {
      const last = lines[maxLines - 1];
      lines[maxLines - 1] = last.slice(0, Math.max(1, last.length - 1)) + '…';
    }
    return lines;
  }

  // Soft glowing particle sprite texture
  function createSparkleTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.28, 'rgba(254,240,138,0.92)');
    g.addColorStop(0.6, 'rgba(251,191,36,0.34)');
    g.addColorStop(1, 'rgba(251,191,36,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  // ========================================================================
  // Main 3D Booster Pack Stage Controller (Singleton Reusable WebGL Stage)
  // ========================================================================
  let activeInstance = null;

  function createStage(container, info, callbacks) {
    const THREE = global.THREE;
    if (!THREE) return null;

    // Test WebGL support safely
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch (_) {
      return null;
    }

    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputEncoding = THREE.sRGBEncoding;

    const canvas = renderer.domElement;
    canvas.className = 'pack3d-canvas';
    canvas.setAttribute('aria-label', info.name || '3D Booster Pack');
    container.innerHTML = '';
    container.appendChild(canvas);

    // Tear Progress Overlay HUD Bar (shown during top-strip swipe)
    const tearHud = document.createElement('div');
    tearHud.className = 'pack3d-tear-hud';
    tearHud.innerHTML = '<div class="pack3d-tear-track"><div class="pack3d-tear-fill"></div></div>';
    container.appendChild(tearHud);
    const tearFillEl = tearHud.querySelector('.pack3d-tear-fill');

    // Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(0, 0.04, 6.2);

    // Procedural Studio HDRI Reflection Environment
    const envRT = createStudioEnvMap(THREE, renderer);
    scene.environment = envRT.texture;

    // Studio Museum Three-Point + Accent Lighting
    const ambLight = new THREE.AmbientLight(0xdbeafe, 0.42);
    scene.add(ambLight);

    const keyLight = new THREE.DirectionalLight(0xfff5dc, 1.35);
    keyLight.position.set(2.8, 3.6, 4.8);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x38bdf8, 1.8, 14);
    rimLight.position.set(-3.2, 1.2, 2.2);
    scene.add(rimLight);

    const accentRgb = hexToRgb(info.accent);
    const accentLight = new THREE.PointLight(new THREE.Color(accentRgb.r / 255, accentRgb.g / 255, accentRgb.b / 255), 1.6, 12);
    accentLight.position.set(2.4, -1.8, 2.6);
    scene.add(accentLight);

    // Foil micro-maps
    const { bumpMap, roughnessMap } = createFoilMicroMaps(THREE);

    // High-res Dynamic Front & Back Textures
    const frontCanvas = document.createElement('canvas');
    frontCanvas.width = 768;
    frontCanvas.height = 1152;
    const backCanvas = document.createElement('canvas');
    backCanvas.width = 768;
    backCanvas.height = 1152;

    renderFrontCanvas(frontCanvas, info, null);
    renderBackCanvas(backCanvas, info);

    const frontTex = new THREE.CanvasTexture(frontCanvas);
    frontTex.encoding = THREE.sRGBEncoding;
    frontTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const backTex = new THREE.CanvasTexture(backCanvas);
    backTex.encoding = THREE.sRGBEncoding;
    backTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // Load Nano Banana WebP artwork asynchronously and repaint front texture seamlessly
    let disposed = false;
    if (info.artUrl) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (disposed) return;
        renderFrontCanvas(frontCanvas, info, img);
        frontTex.needsUpdate = true;
      };
      img.src = info.artUrl;
    }

    // Materials: PBR Iridescent Metallic Foil
    const frontMat = new THREE.MeshPhysicalMaterial({
      map: frontTex,
      bumpMap,
      bumpScale: 0.018,
      roughnessMap,
      roughness: 0.34,
      metalness: 0.62,
      clearcoat: 0.92,
      clearcoatRoughness: 0.10,
      iridescence: 0.85,
      iridescenceIOR: 1.36,
      iridescenceThicknessRange: [130, 440],
      envMapIntensity: 1.45
    });

    const backMat = new THREE.MeshPhysicalMaterial({
      map: backTex,
      bumpMap,
      bumpScale: 0.018,
      roughnessMap,
      roughness: 0.30,
      metalness: 0.72,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
      iridescence: 0.72,
      iridescenceIOR: 1.34,
      iridescenceThicknessRange: [140, 400],
      envMapIntensity: 1.4
    });

    const foilMetalMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8dee9,
      roughness: 0.22,
      metalness: 0.92,
      clearcoat: 0.8,
      iridescence: 0.75,
      iridescenceIOR: 1.4,
      side: THREE.DoubleSide,
      envMapIntensity: 1.6
    });

    const innerFoilMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      metalness: 0.9,
      roughness: 0.28,
      side: THREE.BackSide
    });

    // Root Pack Group (handles float, orbit rotation, scale)
    const packRoot = new THREE.Group();
    scene.add(packRoot);

    // 1. Lower Main Pouch Body (v: 0 -> V_TEAR)
    const bodyGroup = new THREE.Group();
    packRoot.add(bodyGroup);

    const bodyFrontGeo = createFaceGeometry(THREE, 0, V_TEAR, 38, 44, false);
    const bodyBackGeo = createFaceGeometry(THREE, 0, V_TEAR, 38, 44, true);
    const bodyRimGeo = createRimGeometry(THREE, 0, V_TEAR, 38, 44, true, false);
    const bodyFinGeo = createBackFinSealGeometry(THREE, 0.045, V_TEAR, 32);

    bodyGroup.add(new THREE.Mesh(bodyFrontGeo, frontMat));
    bodyGroup.add(new THREE.Mesh(bodyBackGeo, backMat));
    bodyGroup.add(new THREE.Mesh(bodyRimGeo, foilMetalMat));
    bodyGroup.add(new THREE.Mesh(bodyFinGeo, foilMetalMat));

    // Metallic inner cavity shell (visible when top opens!)
    const innerFrontMesh = new THREE.Mesh(bodyFrontGeo, innerFoilMat);
    innerFrontMesh.scale.set(0.985, 0.995, 0.92);
    const innerBackMesh = new THREE.Mesh(bodyBackGeo, innerFoilMat);
    innerBackMesh.scale.set(0.985, 0.995, 0.92);
    bodyGroup.add(innerFrontMesh, innerBackMesh);

    // 2. Detachable 3D Top Foil Cap (v: V_TEAR -> 1.0)
    // Pivot around right/left edge at yTear so it curls & peels upward physically!
    const yTear = (V_TEAR - 0.5) * PACK_H;
    const topCapPivot = new THREE.Group();
    topCapPivot.position.set(PACK_W * 0.5, yTear, 0);
    packRoot.add(topCapPivot);

    const topCapInner = new THREE.Group();
    topCapInner.position.set(-PACK_W * 0.5, -yTear, 0);
    topCapPivot.add(topCapInner);

    const capFrontGeo = createFaceGeometry(THREE, V_TEAR, 1.0, 38, 16, false);
    const capBackGeo = createFaceGeometry(THREE, V_TEAR, 1.0, 38, 16, true);
    const capRimGeo = createRimGeometry(THREE, V_TEAR, 1.0, 38, 16, false, true);
    const capFinGeo = createBackFinSealGeometry(THREE, V_TEAR, 0.955, 10);

    topCapInner.add(new THREE.Mesh(capFrontGeo, frontMat));
    topCapInner.add(new THREE.Mesh(capBackGeo, backMat));
    topCapInner.add(new THREE.Mesh(capRimGeo, foilMetalMat));
    topCapInner.add(new THREE.Mesh(capFinGeo, foilMetalMat));

    // 3. Blazing Golden Tear Crack Light Beam inside the opening
    const crackMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const crackMesh = new THREE.Mesh(new THREE.PlaneGeometry(PACK_W * 0.94, 0.24), crackMat);
    crackMesh.position.set(0, yTear + 0.02, 0.01);
    packRoot.add(crackMesh);

    // 4. Inner Gilded Specimen Card Stack (rises out when pack rips!)
    const cardGeo = new THREE.BoxGeometry(PACK_W * 0.78, PACK_H * 0.64, 0.065);
    const cardEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.7,
      metalness: 0.95,
      roughness: 0.15
    });
    const cardFaceMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: new THREE.Color(accentRgb.r / 255, accentRgb.g / 255, accentRgb.b / 255),
      emissiveIntensity: 0.45,
      metalness: 0.7,
      roughness: 0.2
    });
    const innerCard = new THREE.Mesh(cardGeo, [
      cardEdgeMat, cardEdgeMat, cardEdgeMat, cardEdgeMat, cardFaceMat, cardFaceMat
    ]);
    innerCard.position.set(0, -0.22, 0);
    innerCard.visible = false;
    packRoot.add(innerCard);

    // 5. Soft Ground Contact Shadow Disc beneath floating 3D pack
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128; shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    const sg = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    sg.addColorStop(0, 'rgba(0,0,0,0.52)');
    sg.addColorStop(0.55, 'rgba(0,0,0,0.18)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 1.0),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, -1.86, 0);
    scene.add(shadowMesh);

    // 6. Ambient Floating Stardust + Explosive Rip Sparkle Particles
    const PARTICLE_COUNT = 110;
    const partPos = new Float32Array(PARTICLE_COUNT * 3);
    const partVel = new Float32Array(PARTICLE_COUNT * 3);
    const partBase = new Float32Array(PARTICLE_COUNT * 3);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = 1.15 + Math.random() * 1.1;
      const px = Math.cos(a) * rad;
      const py = (Math.random() - 0.5) * 3.4;
      const pz = Math.sin(a) * rad * 0.65 - 0.2;
      partBase[i * 3] = partPos[i * 3] = px;
      partBase[i * 3 + 1] = partPos[i * 3 + 1] = py;
      partBase[i * 3 + 2] = partPos[i * 3 + 2] = pz;
    }
    const partGeo = new THREE.BufferGeometry();
    partGeo.setAttribute('position', new THREE.BufferAttribute(partPos, 3));
    const sparkleTex = createSparkleTexture(THREE);
    const partMat = new THREE.PointsMaterial({
      map: sparkleTex,
      size: 0.14,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      color: 0xfef08a
    });
    const particles = new THREE.Points(partGeo, partMat);
    scene.add(particles);

    // ======================================================================
    // Interactive Physics State (Heroic 3/4 Idle, 360° Drag Orbit, Top Tear)
    // ======================================================================
    const reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let baseRotY = -0.26;      // Heroic 3/4 default angle so 3D depth is unmistakable immediately!
    let targetRotY = -0.26;
    let curRotY = -0.26 - 1.1; // Spin-in entrance!
    let targetRotX = 0.06;
    let curRotX = 0.18;
    let hoverX = 0, hoverY = 0, isHovering = false;
    let flipSide = 0;          // 0 = front, 1 = back (180 deg)

    let tearProgress = 0;      // 0..1 while swiping top foil strip
    let curTear = 0;
    let isRipping3D = false;
    let ripElapsed = 0;
    let burstTriggered = false;

    // Pointer interaction state
    let mode = null; // 'orbit' | 'tear'
    let downX = 0, downY = 0, lastX = 0, lastY = 0;
    let downTime = 0, movedDist = 0;
    let lastTickStep = 0;

    function isInTearZone(clientY) {
      const rect = canvas.getBoundingClientRect();
      const ny = (clientY - rect.top) / Math.max(1, rect.height);
      return ny <= 0.30;
    }

    function onPointerDown(e) {
      if (isRipping3D) return;
      downX = lastX = e.clientX;
      downY = lastY = e.clientY;
      downTime = performance.now();
      movedDist = 0;

      // Determine whether user grabbed top foil tear strip or pack body (for 360° orbit)
      mode = isInTearZone(e.clientY) ? 'tear' : 'orbit';
      canvas.classList.add(mode === 'tear' ? 'is-tearing' : 'is-grabbing');
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    }

    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;

      if (!mode) {
        if (e.pointerType !== 'touch') {
          isHovering = true;
          hoverX = Math.max(-1, Math.min(1, nx));
          hoverY = Math.max(-1, Math.min(1, ny));
          canvas.classList.toggle('in-tear-zone', isInTearZone(e.clientY));
        }
        return;
      }

      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDist += Math.hypot(dx, dy);

      if (mode === 'orbit') {
        targetRotY += dx * 0.0125;
        targetRotX = Math.max(-0.58, Math.min(0.58, targetRotX + dy * 0.0085));
        baseRotY = targetRotY;
      } else if (mode === 'tear') {
        const swipeDx = Math.max(0, e.clientX - downX);
        const needPx = Math.max(95, rect.width * 0.44);
        tearProgress = Math.max(0, Math.min(1, swipeDx / needPx));
        // Face front smoothly when tearing
        const nearestFront = Math.round(targetRotY / (Math.PI * 2)) * Math.PI * 2;
        targetRotY = nearestFront;
        targetRotX = 0.05;

        tearHud.classList.add('active');
        tearFillEl.style.width = `${Math.round(tearProgress * 100)}%`;

        const tickStep = Math.floor(tearProgress * 8);
        if (tickStep > lastTickStep) {
          lastTickStep = tickStep;
          if (callbacks && callbacks.onTearTick) callbacks.onTearTick(tearProgress);
        }

        if (tearProgress >= 0.84) {
          mode = null;
          canvas.classList.remove('is-tearing', 'is-grabbing');
          if (callbacks && callbacks.onOpenRequest) callbacks.onOpenRequest();
        }
      }
    }

    function onPointerUp(e) {
      if (!mode) return;
      const prevMode = mode;
      mode = null;
      canvas.classList.remove('is-tearing', 'is-grabbing');
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}

      const dt = performance.now() - downTime;
      const wasTap = movedDist < 10 && dt < 320;

      if (prevMode === 'tear') {
        if (wasTap) {
          if (callbacks && callbacks.onOpenRequest) callbacks.onOpenRequest();
        } else if (!isRipping3D) {
          tearProgress = 0;
          lastTickStep = 0;
          tearHud.classList.remove('active');
          tearFillEl.style.width = '0%';
        }
      } else if (prevMode === 'orbit' && wasTap) {
        if (callbacks && callbacks.onOpenRequest) callbacks.onOpenRequest();
      }
    }

    function onPointerLeave() {
      isHovering = false;
      hoverX = 0;
      hoverY = 0;
      canvas.classList.remove('in-tear-zone');
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerLeave);

    // Responsive canvas sizing via ResizeObserver
    function resize() {
      if (disposed) return;
      const w = Math.max(220, container.clientWidth || 320);
      const h = Math.max(300, container.clientHeight || 400);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Fit full 3D pack comfortably inside any portrait/square viewport
      camera.position.z = w < 270 ? 6.55 : 6.05;
      camera.updateProjectionMatrix();
    }
    resize();
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resize);
      ro.observe(container);
    }

    // Trigger dramatic 3D rip & card rise animation (called by app.js startOpenPack)
    function triggerRip() {
      if (isRipping3D) return;
      isRipping3D = true;
      ripElapsed = 0;
      tearProgress = 1;
      tearHud.classList.remove('active');
      innerCard.visible = true;
      innerCard.position.set(0, -0.18, 0);

      // Snap cleanly toward front view so user sees the dramatic opening
      const nearestFront = Math.round(curRotY / (Math.PI * 2)) * Math.PI * 2;
      targetRotY = nearestFront - 0.12;
      targetRotX = 0.08;

      // Launch explosive golden particle fountain from the tear seam!
      burstTriggered = true;
      const arr = partGeo.attributes.position.array;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        arr[i * 3] = (Math.random() - 0.5) * PACK_W * 0.9;
        arr[i * 3 + 1] = yTear + (Math.random() - 0.5) * 0.14;
        arr[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
        const angle = (Math.random() - 0.5) * Math.PI * 1.4;
        const speed = 1.8 + Math.random() * 4.4;
        partVel[i * 3] = Math.sin(angle) * speed * 1.15;
        partVel[i * 3 + 1] = 1.6 + Math.random() * 4.2;
        partVel[i * 3 + 2] = (Math.random() - 0.2) * 3.4;
      }
      partGeo.attributes.position.needsUpdate = true;
      partMat.size = 0.24;
      partMat.opacity = 1.0;
    }

    function flipBack() {
      if (isRipping3D) return;
      flipSide = flipSide === 0 ? 1 : 0;
      const baseTurn = Math.round(baseRotY / (Math.PI * 2)) * Math.PI * 2;
      targetRotY = flipSide === 1 ? (baseTurn + Math.PI - 0.22) : (baseTurn - 0.26);
      baseRotY = targetRotY;
      targetRotX = 0.06;
      return flipSide === 1;
    }

    // Animation loop
    let rafId = 0;
    let lastNow = performance.now();
    let elapsed = 0;

    function animate(now) {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsed += dt;

      if (!isRipping3D) {
        // Gentle idle breathing & heroic 3D showcase sway
        const idleSwayY = (!mode && !reducedMotion) ? Math.sin(elapsed * 1.15) * 0.16 : 0;
        const idleFloatY = reducedMotion ? 0 : Math.sin(elapsed * 1.8) * 0.075;
        const hRotY = (isHovering && !mode && !reducedMotion) ? hoverX * 0.36 : 0;
        const hRotX = (isHovering && !mode && !reducedMotion) ? hoverY * 0.22 : 0;

        curRotY += ((targetRotY + idleSwayY + hRotY) - curRotY) * Math.min(1, dt * 8.5);
        curRotX += ((targetRotX + hRotX) - curRotX) * Math.min(1, dt * 8.5);

        packRoot.rotation.set(curRotX, curRotY, 0);
        packRoot.position.y = idleFloatY;

        // Dynamic light sweeps across curved foil normals as you hover or orbit
        keyLight.position.x = 2.6 + hoverX * 2.4 + Math.sin(elapsed * 0.9) * 0.8;
        keyLight.position.y = 3.2 - hoverY * 1.8;
        rimLight.position.x = -3.0 + Math.cos(elapsed * 0.7) * 1.2;

        // Smooth top foil cap peel response during drag (negative Z lifts left edge UP!)
        curTear += (tearProgress - curTear) * Math.min(1, dt * 14);
        topCapPivot.rotation.z = -curTear * 0.44;
        topCapPivot.rotation.x = -curTear * 0.28;
        topCapPivot.position.y = yTear + curTear * 0.16;
        topCapPivot.position.z = curTear * 0.10;

        crackMat.opacity = Math.min(0.95, curTear * 1.25);
        crackMesh.scale.set(Math.max(0.05, curTear), 0.7 + curTear * 1.1, 1);

        // Ambient floating stardust gently orbits around the 3D pack
        if (!reducedMotion) {
          const arr = partGeo.attributes.position.array;
          for (let i = 0; i < PARTICLE_COUNT; i++) {
            const bx = partBase[i * 3];
            const by = partBase[i * 3 + 1];
            const bz = partBase[i * 3 + 2];
            const ang = elapsed * 0.22 + i * 0.09;
            arr[i * 3] = bx * Math.cos(ang * 0.25) - bz * Math.sin(ang * 0.25);
            arr[i * 3 + 1] = by + Math.sin(elapsed * 1.1 + i) * 0.14;
            arr[i * 3 + 2] = bx * Math.sin(ang * 0.25) + bz * Math.cos(ang * 0.25);
          }
          partGeo.attributes.position.needsUpdate = true;
        }
      } else {
        // Dramatic 3D Rip Sequence (~0.56s)
        ripElapsed += dt;
        const p = Math.min(1, ripElapsed / 0.56);
        const easeOut = 1 - Math.pow(1 - p, 3);

        curRotY += (targetRotY - curRotY) * Math.min(1, dt * 12);
        curRotX += (targetRotX - curRotX) * Math.min(1, dt * 12);
        packRoot.rotation.set(curRotX, curRotY, 0);

        // Top foil cap physically flips & flies upward-right off screen
        topCapPivot.position.x = PACK_W * 0.5 + easeOut * 1.6;
        topCapPivot.position.y = yTear + easeOut * 2.2;
        topCapPivot.position.z = easeOut * 0.95;
        topCapPivot.rotation.z = -0.45 - easeOut * 1.95;
        topCapPivot.rotation.x = -0.35 - easeOut * 1.3;

        // Pouch recoils downward slightly while golden light & card rise out!
        bodyGroup.position.y = -easeOut * 0.48;
        innerCard.position.y = -0.18 + easeOut * 1.55;
        innerCard.rotation.y = easeOut * 0.35;
        innerCard.scale.setScalar(1 + easeOut * 0.12);

        crackMat.opacity = Math.sin(p * Math.PI) * 1.0;
        crackMesh.scale.set(1.15 + easeOut * 0.5, 1.4 + easeOut * 4.2, 1);

        // Explosive sparkle particle physics
        if (burstTriggered) {
          const arr = partGeo.attributes.position.array;
          for (let i = 0; i < PARTICLE_COUNT; i++) {
            arr[i * 3] += partVel[i * 3] * dt;
            arr[i * 3 + 1] += partVel[i * 3 + 1] * dt;
            arr[i * 3 + 2] += partVel[i * 3 + 2] * dt;
            partVel[i * 3 + 1] -= 4.8 * dt; // gravity
          }
          partGeo.attributes.position.needsUpdate = true;
          partMat.opacity = Math.max(0, 1 - p * 0.85);
        }
      }

      // Shadow breathes softly with floating height
      const shadowScale = 1 - packRoot.position.y * 0.25;
      shadowMesh.scale.set(shadowScale, shadowScale, 1);

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(animate);

    function dispose() {
      if (disposed) return;
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);

      [bodyFrontGeo, bodyBackGeo, bodyRimGeo, bodyFinGeo, capFrontGeo, capBackGeo, capRimGeo, capFinGeo, cardGeo, partGeo, crackMesh.geometry, shadowMesh.geometry]
        .forEach(g => g && g.dispose());
      [frontMat, backMat, foilMetalMat, innerFoilMat, crackMat, cardEdgeMat, cardFaceMat, partMat, shadowMesh.material]
        .forEach(m => m && m.dispose());
      [frontTex, backTex, bumpMap, roughnessMap, sparkleTex, shadowTex]
        .forEach(tx => tx && tx.dispose());
      if (envRT) envRT.dispose();
      renderer.dispose();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }

    return {
      triggerRip,
      flipBack,
      dispose,
      isRipping: () => isRipping3D
    };
  }

  function mount(container, info, callbacks) {
    unmount();
    if (!container) return null;
    activeInstance = createStage(container, info, callbacks);
    return activeInstance;
  }

  function unmount() {
    if (activeInstance) {
      activeInstance.dispose();
      activeInstance = null;
    }
  }

  function triggerRip() {
    if (activeInstance) {
      activeInstance.triggerRip();
      return true;
    }
    return false;
  }

  function flipBack() {
    if (activeInstance) {
      return activeInstance.flipBack();
    }
    return false;
  }

  function isAvailable() {
    return typeof global.THREE === 'object' && global.THREE !== null;
  }

  global.GEO_PACK3D = {
    mount,
    unmount,
    triggerRip,
    flipBack,
    isAvailable
  };
})(typeof window !== 'undefined' ? window : globalThis);
