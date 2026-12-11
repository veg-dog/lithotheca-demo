import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Rarity } from '@/data/types';
import type { PackDef } from '@/lib/gacha';
import { asset, fnv } from '@/lib/format';
import { usePageVisible } from '@/lib/hooks';

/* ==========================================================================
   3D Foil Booster Pack — Procedural pillow pouch + crimped heat-seals +
   separable top tear-strip + front/back archival foil canvas textures +
   volumetric rarity light surge.
   ========================================================================== */

const PACK_W = 2.18;
const PACK_H = 3.16;
const TEAR_Y = 1.12; // y coordinate of the perforation seam (in [-1.58, 1.58])

export const RARITY_BEAM: Record<Rarity, { hex: string; core: string; intensity: number }> = {
  N: { hex: '#e8e0cf', core: '#ffffff', intensity: 1.6 },
  R: { hex: '#cfdbe8', core: '#f4f8ff', intensity: 2.2 },
  SR: { hex: '#dfb468', core: '#fff2d2', intensity: 3.4 },
  SSR: { hex: '#9ad8ff', core: '#f2e6ff', intensity: 4.8 },
  UR: { hex: '#fff0c2', core: '#ffffff', intensity: 6.5 },
};

/** Deforms a PlaneGeometry into a realistic double-sided or half-shell foil pillow pouch. */
function buildPouchHalfGeometry(isBack: boolean, part: 'body' | 'strip'): THREE.BufferGeometry {
  const segX = 56;
  const segY = part === 'body' ? 68 : 20;
  const yMin = part === 'body' ? -PACK_H / 2 : TEAR_Y;
  const yMax = part === 'body' ? TEAR_Y : PACK_H / 2;
  const hSpan = yMax - yMin;

  const geo = new THREE.PlaneGeometry(PACK_W, hSpan, segX, segY);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const sign = isBack ? -1 : 1;

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i) + (yMin + yMax) / 2; // world-local y in [-PACK_H/2, PACK_H/2]

    // Remap UV so body + strip seamlessly share the full [0,1]x[0,1] pack artwork
    const uRaw = lx / PACK_W + 0.5;
    const vRaw = ly / PACK_H + 0.5;
    uv.setXY(i, isBack ? 1 - uRaw : uRaw, vRaw);

    const nx = lx / (PACK_W / 2); // [-1, 1]
    const ny = ly / (PACK_H / 2); // [-1, 1]

    // Smooth pillow inflation: zero at all four sealed edges, plump in center
    const ex = Math.max(0, 1 - Math.pow(Math.abs(nx), 2.35));
    const ey = Math.max(0, 1 - Math.pow(Math.abs(ny), 2.05));
    const sealBand = Math.abs(ny) > 0.87;

    let z = 0.255 * Math.pow(ex * ey, 0.68);

    // Subtle inward pinch along side gussets & subtle organic foil crinkles
    const crinkle =
      0.0045 * Math.sin(nx * 9.5 + ny * 6.2) * Math.cos(ny * 11.0 - nx * 4.0) * ex * (1 - Math.abs(ny) * 0.5) +
      0.0025 * Math.sin(nx * 19.0 - ny * 14.0) * (1 - ex * 0.6) * ey;

    // Crimped heat-seal teeth at top & bottom seal margins
    let crimp = 0;
    if (sealBand) {
      const tSeal = (Math.abs(ny) - 0.87) / 0.13;
      z *= Math.max(0.03, 1 - tSeal * 0.96);
      crimp = 0.012 * Math.sin(lx * 68.0) * Math.min(1, tSeal * 2.2) + 0.004 * Math.sin(ly * 140.0);
    }

    // Center vertical fin-seal ridge on the back face
    const backFin = isBack && !sealBand && Math.abs(nx) < 0.055 ? 0.016 * Math.cos((nx / 0.055) * (Math.PI / 2)) : 0;

    // Slight taper near corners so silhouette feels tactile & heat-pressed
    const pinchX = lx * (1 - 0.022 * Math.pow(Math.abs(ny), 3));

    pos.setXYZ(i, pinchX, ly, sign * (z + crimp + backFin) + crinkle);
  }

  if (isBack) {
    // Flip winding order for back shell
    const index = geo.getIndex();
    if (index) {
      const arr = index.array as Uint16Array | Uint32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const tmp = arr[i + 1];
        arr[i + 1] = arr[i + 2];
        arr[i + 2] = tmp;
      }
      index.needsUpdate = true;
    }
  }

  geo.computeVertexNormals();
  return geo;
}

/** Procedural brushed-foil normal / roughness bump map for micro-anisotropy. */
function createFoilRoughnessTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6e6e6e';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 95 + Math.floor(Math.random() * 42);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.strokeStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.06})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 28);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  return tex;
}

/** Renders the front museum-edition foil artwork canvas (compositing the HD WebP pack illustration). */
function createFrontTexture(pack: PackDef, img: HTMLImageElement | null): THREE.CanvasTexture {
  const W = 720;
  const H = 1040;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;

  const isGold = pack.id === 'golden';
  const isSoul = pack.id === 'soul';
  const baseA = isGold ? '#281f10' : isSoul ? '#191622' : '#131316';
  const baseB = isGold ? '#130e06' : isSoul ? '#0d0c12' : '#09090b';
  const accent = isGold ? '#ebd094' : isSoul ? '#c9bce6' : '#c7a467';

  // Brushed dark metallic base
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, baseA);
  bg.addColorStop(0.5, baseB);
  bg.addColorStop(1, baseA);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Top & bottom heat-seal crimp bands
  ctx.fillStyle = isGold ? 'rgba(235,208,148,0.16)' : 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, 0, W, 72);
  ctx.fillRect(0, H - 72, W, 72);
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x, 4);
    ctx.lineTo(x, 66);
    ctx.moveTo(x, H - 66);
    ctx.lineTo(x, H - 4);
    ctx.stroke();
  }

  // Illustration window
  const padX = 52;
  const artY = 178;
  const artW = W - padX * 2;
  const artH = 620;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(padX, artY, artW, artH, 16);
  ctx.clip();
  if (img && img.complete && img.naturalWidth > 0) {
    const scale = Math.max(artW / img.naturalWidth, artH / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, padX + (artW - dw) / 2, artY + (artH - dh) / 2, dw, dh);
    const vig = ctx.createLinearGradient(0, artY, 0, artY + artH);
    vig.addColorStop(0, 'rgba(10,10,12,0.28)');
    vig.addColorStop(0.3, 'rgba(10,10,12,0)');
    vig.addColorStop(0.75, 'rgba(10,10,12,0.08)');
    vig.addColorStop(1, 'rgba(10,10,12,0.68)');
    ctx.fillStyle = vig;
    ctx.fillRect(padX, artY, artW, artH);
  } else {
    const g = ctx.createRadialGradient(W / 2, artY + artH / 2, 20, W / 2, artY + artH / 2, 340);
    g.addColorStop(0, '#32291c');
    g.addColorStop(1, '#121216');
    ctx.fillStyle = g;
    ctx.fillRect(padX, artY, artW, artH);
  }
  ctx.restore();

  // Double metallic frame around artwork & outer card
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(padX, artY, artW, artH, 16);
  ctx.stroke();
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(30, 88, W - 60, H - 176, 20);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Tear notch & dashed perforation guide at TEAR_Y
  const tearPx = H * (1 - (TEAR_Y / PACK_H + 0.5));
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.72;
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, tearPx);
  ctx.lineTo(W - 28, tearPx);
  ctx.stroke();
  ctx.setLineDash([]);
  // Small V-notches on left and right edges
  ctx.fillStyle = '#050506';
  ctx.beginPath();
  ctx.moveTo(0, tearPx - 9);
  ctx.lineTo(16, tearPx);
  ctx.lineTo(0, tearPx + 9);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, tearPx - 9);
  ctx.lineTo(W - 16, tearPx);
  ctx.lineTo(W, tearPx + 9);
  ctx.fill();
  ctx.restore();

  // Top header typography (above artwork)
  ctx.fillStyle = accent;
  ctx.font = '600 17px "Inter Variable", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('L I T H O T H E C A   ·   F I E L D   F O L I O', W / 2, 122);

  // Bottom title block
  ctx.fillStyle = '#f3eee4';
  ctx.font = '500 44px "Noto Serif SC", "Songti SC", Georgia, serif';
  ctx.fillText(pack.nameZh, W / 2, 858);

  ctx.fillStyle = accent;
  ctx.font = 'italic 23px Georgia, serif';
  ctx.fillText(pack.nameEn, W / 2, 894);

  ctx.fillStyle = 'rgba(236,231,221,0.56)';
  ctx.font = '400 18px "Inter Variable", sans-serif';
  ctx.fillText(pack.taglineZh, W / 2, 930);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Renders the reverse foil face (archival metadata, odds table, barcode, fin-seal seam). */
function createBackTexture(pack: PackDef): THREE.CanvasTexture {
  const W = 720;
  const H = 1040;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const isGold = pack.id === 'golden';
  const accent = isGold ? '#ebd094' : '#c7a467';

  ctx.fillStyle = isGold ? '#1b150b' : '#101013';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(236,231,221,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(42, 94, W - 84, H - 188, 18);
  ctx.stroke();

  // Center fin-seal subtle shadow band
  const fin = ctx.createLinearGradient(W / 2 - 26, 0, W / 2 + 26, 0);
  fin.addColorStop(0, 'rgba(0,0,0,0)');
  fin.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  fin.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fin;
  ctx.fillRect(W / 2 - 26, 72, 52, H - 144);

  ctx.fillStyle = accent;
  ctx.textAlign = 'left';
  ctx.font = '600 16px monospace';
  ctx.fillText(`EDITION · LT-${fnv(pack.id).slice(0, 6)}`, 76, 150);
  ctx.textAlign = 'right';
  ctx.fillText(`COST · ${pack.cost} TICKET${pack.cost > 1 ? 'S' : ''}`, W - 76, 150);

  ctx.strokeStyle = 'rgba(236,231,221,0.14)';
  ctx.beginPath();
  ctx.moveTo(76, 174);
  ctx.lineTo(W - 76, 174);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ece7dd';
  ctx.font = '500 30px "Noto Serif SC", Georgia, serif';
  ctx.fillText(`${pack.nameZh} · ${pack.nameEn}`, 76, 226);

  ctx.fillStyle = 'rgba(236,231,221,0.62)';
  ctx.font = '400 18px sans-serif';
  ctx.fillText(pack.taglineEn, 76, 262);
  ctx.fillText('Curated petrological & metallogenic specimen archive.', 76, 290);

  // Rarity distribution table
  ctx.fillStyle = accent;
  ctx.font = '600 15px monospace';
  ctx.fillText('ASSAY DISTRIBUTION / 稀缺度配比', 76, 358);

  const rows: [Rarity, string][] = [
    ['UR', 'Singularity · 衍射孤品'],
    ['SSR', 'Lattice Holo · 晶格典藏'],
    ['SR', 'Etched Brass · 黄铜珍稀'],
    ['R', 'Silver Foil · 银箔稀有'],
    ['N', 'Monograph Stock · 馆藏常备'],
  ];
  rows.forEach(([r, desc], idx) => {
    const y = 406 + idx * 54;
    ctx.fillStyle = 'rgba(236,231,221,0.06)';
    ctx.fillRect(76, y - 28, W - 152, 42);
    ctx.fillStyle = '#ece7dd';
    ctx.font = '700 18px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(r, 94, y);
    ctx.fillStyle = 'rgba(236,231,221,0.65)';
    ctx.font = '400 17px sans-serif';
    ctx.fillText(desc, 168, y);
    ctx.fillStyle = accent;
    ctx.font = '600 18px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${(pack.rates[r] * 100).toFixed(0)}%`, W - 94, y);
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(236,231,221,0.48)';
  ctx.font = '400 16px monospace';
  ctx.fillText('HARD PITY: SSR+ GUARANTEED WITHIN 40 DRAWS', 76, 720);
  ctx.fillText('10-DRAW FOLIO: AT LEAST ONE SR+ GUARANTEED', 76, 748);

  // Archival barcode block at bottom
  const hash = fnv(pack.id + ':LITHOTHECA');
  let bx = 76;
  ctx.fillStyle = 'rgba(236,231,221,0.78)';
  for (let i = 0; i < 54; i++) {
    const code = hash.charCodeAt(i % hash.length) + i * 17;
    const w = (code % 3) * 2 + 2;
    if (code % 2 === 0) ctx.fillRect(bx, 810, w, 74);
    bx += w + ((code >> 1) % 3) * 2 + 2;
    if (bx > W - 84) break;
  }
  ctx.font = '500 14px monospace';
  ctx.fillStyle = 'rgba(236,231,221,0.5)';
  ctx.fillText(`ARCHIVE REF // 4.567 GA · ${hash} · 30 µm STANDARD`, 76, 912);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function StudioEnv() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

interface PackMeshProps {
  pack: PackDef;
  rotTarget: React.MutableRefObject<{ x: number; y: number; vx: number; vy: number; dragging: boolean }>;
  tear: number; // 0..1
  opened: boolean;
  topRarity: Rarity;
}

function FoilPackMesh({ pack, rotTarget, tear, opened, topRarity }: PackMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const stripRef = useRef<THREE.Group>(null);
  const beamMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const slitLightRef = useRef<THREE.PointLight>(null);

  const geos = useMemo(() => {
    const bodyFront = buildPouchHalfGeometry(false, 'body');
    const bodyBack = buildPouchHalfGeometry(true, 'body');
    const stripFront = buildPouchHalfGeometry(false, 'strip');
    const stripBack = buildPouchHalfGeometry(true, 'strip');
    return { bodyFront, bodyBack, stripFront, stripBack };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  const roughTex = useMemo(() => createFoilRoughnessTexture(), []);
  useEffect(() => () => roughTex.dispose(), [roughTex]);

  const frontMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const stripFrontMatRef = useRef<THREE.MeshPhysicalMaterial>(null);

  const { frontTex, backTex } = useMemo(() => {
    const f = createFrontTexture(pack, null);
    const b = createBackTexture(pack);
    return { frontTex: f, backTex: b };
  }, [pack]);

  // Load actual WebP cover artwork and refresh front canvas texture seamlessly
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!alive) return;
      const upgraded = createFrontTexture(pack, img);
      if (frontMatRef.current) {
        frontMatRef.current.map = upgraded;
        frontMatRef.current.needsUpdate = true;
      }
      if (stripFrontMatRef.current) {
        stripFrontMatRef.current.map = upgraded;
        stripFrontMatRef.current.needsUpdate = true;
      }
    };
    img.src = asset(pack.cover);
    return () => {
      alive = false;
      frontTex.dispose();
      backTex.dispose();
    };
  }, [pack, frontTex, backTex]);

  const isGold = pack.id === 'golden';
  const beam = RARITY_BEAM[topRarity];
  const openBurst = useRef(0);

  useEffect(() => {
    if (!opened) openBurst.current = 0;
  }, [opened, pack.id]);

  useFrame(({ clock }, dt) => {
    const g = groupRef.current;
    if (!g) return;
    const st = rotTarget.current;
    const clampedDt = Math.min(0.05, dt);

    if (!st.dragging) {
      // Inertia + gentle spring return on X tilt
      st.y += st.vy * clampedDt;
      st.x += st.vx * clampedDt;
      st.vy *= Math.pow(0.06, clampedDt);
      st.vx *= Math.pow(0.04, clampedDt);
      st.x = THREE.MathUtils.lerp(st.x, 0, clampedDt * 2.6);
    }
    st.x = THREE.MathUtils.clamp(st.x, -0.75, 0.75);

    const t = clock.getElapsedTime();
    const idleY = opened ? -0.35 : Math.sin(t * 1.45) * 0.045;
    const idleTiltZ = opened ? 0 : Math.cos(t * 1.1) * 0.018;

    if (opened) {
      openBurst.current = Math.min(1, openBurst.current + clampedDt * 2.2);
      st.y = THREE.MathUtils.lerp(st.y, 0, clampedDt * 6);
      st.x = THREE.MathUtils.lerp(st.x, 0.14, clampedDt * 5);
    }

    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, st.y, 0.22);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, st.x, 0.22);
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, idleTiltZ, 0.14);
    g.position.y = THREE.MathUtils.lerp(g.position.y, idleY - openBurst.current * 0.55, 0.14);
    const s = 1 - openBurst.current * 0.06;
    g.scale.setScalar(s);

    // Tear strip peel & fly-off kinematics
    if (stripRef.current) {
      const p = opened ? 1 : tear;
      const fly = opened ? openBurst.current : 0;
      stripRef.current.position.x = p * 0.42 + fly * 2.2;
      stripRef.current.position.y = p * 0.16 + fly * 1.05;
      stripRef.current.position.z = p * 0.12 + fly * 0.5;
      stripRef.current.rotation.z = -p * 0.34 - fly * 1.6;
      stripRef.current.rotation.x = -p * 0.28 - fly * 0.9;
      stripRef.current.rotation.y = p * 0.22 + fly * 1.1;
    }

    // Inner rarity glow surge along the torn seam
    const glowProgress = opened ? Math.min(1, 0.45 + openBurst.current * 0.85) : Math.max(0, (tear - 0.05) / 0.95);
    if (beamMatRef.current) {
      beamMatRef.current.opacity = glowProgress * (topRarity === 'UR' ? 0.95 : 0.78);
    }
    if (slitLightRef.current) {
      slitLightRef.current.intensity = glowProgress * beam.intensity * (opened ? 1.8 : 1);
    }
  });

  const matProps = {
    metalness: isGold ? 0.86 : 0.78,
    roughness: isGold ? 0.24 : 0.28,
    roughnessMap: roughTex,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    iridescence: pack.id === 'soul' || pack.id === 'golden' ? 0.55 : 0.28,
    iridescenceIOR: 1.32,
    envMapIntensity: 1.35,
  };

  const glowActive = tear > 0.02 || opened;

  return (
    <group ref={groupRef}>
      {/* Main lower foil pouch body */}
      <mesh geometry={geos.bodyFront} castShadow>
        <meshPhysicalMaterial ref={frontMatRef} map={frontTex} {...matProps} />
      </mesh>
      <mesh geometry={geos.bodyBack} castShadow>
        <meshPhysicalMaterial map={backTex} {...matProps} />
      </mesh>

      {/* Dark inner pouch cavity visible when torn */}
      <mesh position={[0, TEAR_Y - 0.04, 0]}>
        <boxGeometry args={[PACK_W * 0.86, 0.09, 0.16]} />
        <meshBasicMaterial color={glowActive ? beam.core : '#09090b'} />
      </mesh>

      {/* Separable top crimp tear-strip */}
      <group ref={stripRef}>
        <mesh geometry={geos.stripFront}>
          <meshPhysicalMaterial ref={stripFrontMatRef} map={frontTex} {...matProps} />
        </mesh>
        <mesh geometry={geos.stripBack}>
          <meshPhysicalMaterial map={backTex} {...matProps} />
        </mesh>
      </group>

      {/* Volumetric light surge emerging from the torn mouth */}
      <pointLight ref={slitLightRef} position={[0, TEAR_Y + 0.08, 0.24]} color={beam.hex} intensity={0} distance={5.5} decay={1.6} />
      <mesh position={[0, TEAR_Y + 0.75, 0.02]} scale={[0.9 + tear * 0.45, 0.35 + (opened ? 1.4 : tear * 0.9), 1]}>
        <planeGeometry args={[PACK_W * 0.92, 1.8]} />
        <meshBasicMaterial
          ref={beamMatRef}
          color={beam.hex}
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

export interface Pack3DStageProps {
  pack: PackDef;
  tear: number;
  opened: boolean;
  topRarity: Rarity;
  onTearChange: (v: number) => void;
  onTearCommit: () => void;
}

export function Pack3DStage({ pack, tear, opened, topRarity, onTearChange, onTearCommit }: Pack3DStageProps) {
  const visible = usePageVisible();
  const stageRef = useRef<HTMLDivElement>(null);
  const rot = useRef({ x: 0.04, y: -0.18, vx: 0, vy: 0, dragging: false });
  const gesture = useRef<{ mode: 'none' | 'rotate' | 'tear'; sx: number; sy: number; lx: number; ly: number; lt: number; startTear: number }>({
    mode: 'none',
    sx: 0,
    sy: 0,
    lx: 0,
    ly: 0,
    lt: 0,
    startTear: 0,
  });

  useEffect(() => {
    // Subtle welcoming spin when switching pack designs
    rot.current.vy = 1.1;
  }, [pack.id]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (opened) return;
    const el = stageRef.current;
    if (!el) return;
    el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    const relY = (e.clientY - r.top) / r.height;
    // Top 31% of viewport corresponds to the crimp tear zone (when facing front)
    const facingFront = Math.cos(rot.current.y) > 0.35;
    const inTearBand = facingFront && relY >= 0.08 && relY <= 0.34;

    gesture.current = {
      mode: inTearBand ? 'tear' : 'rotate',
      sx: e.clientX,
      sy: e.clientY,
      lx: e.clientX,
      ly: e.clientY,
      lt: performance.now(),
      startTear: tear,
    };
    if (!inTearBand) {
      rot.current.dragging = true;
      rot.current.vx = 0;
      rot.current.vy = 0;
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (g.mode === 'none' || opened) return;
    const el = stageRef.current;
    if (!el) return;
    const now = performance.now();
    const dt = Math.max(8, now - g.lt) / 1000;

    if (g.mode === 'tear') {
      const r = el.getBoundingClientRect();
      const span = Math.min(260, r.width * 0.52);
      const delta = Math.abs(e.clientX - g.sx) / span;
      const next = Math.min(1, Math.max(0, g.startTear + delta));
      onTearChange(next);
      if (next >= 0.66) {
        g.mode = 'none';
        if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([14, 24, 32]);
        onTearCommit();
      }
    } else {
      const dx = e.clientX - g.lx;
      const dy = e.clientY - g.ly;
      rot.current.y += dx * 0.0095;
      rot.current.x = THREE.MathUtils.clamp(rot.current.x + dy * 0.006, -0.68, 0.68);
      rot.current.vy = (dx * 0.0095) / dt * 0.35;
      rot.current.vx = (dy * 0.006) / dt * 0.25;
    }
    g.lx = e.clientX;
    g.ly = e.clientY;
    g.lt = now;
  };

  const onPointerUp = () => {
    const g = gesture.current;
    if (g.mode === 'tear' && !opened) {
      if (tear >= 0.58) {
        if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([14, 24, 32]);
        onTearCommit();
      } else {
        onTearChange(0);
      }
    }
    g.mode = 'none';
    rot.current.dragging = false;
  };

  return (
    <div
      ref={stageRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className="relative h-full w-full touch-none select-none"
      style={{ cursor: opened ? 'default' : 'grab' }}
    >
      <Canvas
        frameloop={visible ? 'always' : 'never'}
        dpr={[1, 2]}
        camera={{ position: [0, 0.04, 5.15], fov: 36 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <Suspense fallback={null}>
          <StudioEnv />
          <ambientLight intensity={0.35} />
          <directionalLight position={[3.6, 4.8, 4.2]} intensity={1.45} color="#fff7e8" />
          <directionalLight position={[-4.2, -2.0, 2.5]} intensity={0.75} color="#c5d6eb" />
          <spotLight position={[0, 4.5, -3.5]} intensity={1.3} angle={0.6} penumbra={0.9} color="#d9bb80" />
          <FoilPackMesh pack={pack} rotTarget={rot} tear={tear} opened={opened} topRarity={topRarity} />
        </Suspense>
      </Canvas>
    </div>
  );
}
