import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { PackDef } from '@/lib/gacha';
import { asset } from '@/lib/format';

/* ==========================================================================
   3D foil booster: pillow-bulged body, crimped heat seals, double-sided print,
   physical metallic/clearcoat/iridescent foil, tearable top strip.
   ========================================================================== */

export const PACK_W = 2.2;
export const PACK_H = 3.0;
const CRIMP = 0.2;
const BULGE = 0.17;
const TEAR_Y = PACK_H / 2 - CRIMP - 0.07;

export interface PackControl {
  /** target rotation (radians) driven by the DOM drag layer */
  rotY: number;
  rotX: number;
  velY: number;
  dragging: boolean;
  /** 0..1 tear progress along the seal; 'gone' once the strip flew off */
  tear: number;
  torn: boolean;
  glow: number;
  glowColor: string;
  pointer: [number, number];
}

function profileZ(x: number, y: number) {
  const nx = x / (PACK_W / 2);
  const ay = Math.abs(y);
  const inner = PACK_H / 2 - CRIMP;
  if (ay > inner) {
    // crimped heat-seal teeth
    return 0.006 + 0.01 * (0.5 + 0.5 * Math.sin(x * 64));
  }
  const ny = ay / inner;
  const side = Math.pow(Math.max(0, 1 - nx * nx), 0.42);
  const vert = Math.pow(Math.max(0, 1 - Math.pow(ny, 5)), 0.55);
  return 0.012 + BULGE * side * vert;
}

/** Build a section of the pillow between y0..y1 with UVs mapped to the whole pack. */
function pillowPart(y0: number, y1: number, segX = 56, segY = 48) {
  const g = new THREE.BufferGeometry();
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= segY; j++) {
    const y = y0 + ((y1 - y0) * j) / segY;
    for (let i = 0; i <= segX; i++) {
      const x = -PACK_W / 2 + (PACK_W * i) / segX;
      pos.push(x, y, profileZ(x, y));
      uv.push(i / segX, (y + PACK_H / 2) / PACK_H);
    }
  }
  for (let j = 0; j < segY; j++)
    for (let i = 0; i < segX; i++) {
      const a = j * (segX + 1) + i, b = a + 1, c = a + segX + 1, d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });

function crimpBand(ctx: CanvasRenderingContext2D, y: number, h: number, W: number) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#2a2216');
  g.addColorStop(0.5, '#a88a52');
  g.addColorStop(1, '#2a2216');
  ctx.fillStyle = g;
  ctx.fillRect(0, y, W, h);
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  for (let x = 0; x < W; x += 9) ctx.fillRect(x, y, 3, h);
}

async function drawFront(pack: PackDef): Promise<HTMLCanvasElement> {
  await (document as Document & { fonts?: FontFaceSet }).fonts?.ready;
  const W = 900, H = 1228;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0d0c0b';
  ctx.fillRect(0, 0, W, H);
  try {
    const img = await loadImage(asset(pack.cover));
    const s = Math.max(W / img.width, H / img.height);
    ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
  } catch { /* keep dark foil */ }
  // vignette + lower legend panel
  const v = ctx.createLinearGradient(0, H * 0.5, 0, H);
  v.addColorStop(0, 'rgba(8,8,9,0)');
  v.addColorStop(0.55, 'rgba(8,8,9,.82)');
  v.addColorStop(1, 'rgba(8,8,9,.96)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  const crimpPx = (CRIMP / PACK_H) * H;
  crimpBand(ctx, 0, crimpPx, W);
  crimpBand(ctx, H - crimpPx, crimpPx, W);
  // tear notch guide
  const tearPx = H - ((TEAR_Y + PACK_H / 2) / PACK_H) * H;
  ctx.setLineDash([10, 9]);
  ctx.strokeStyle = 'rgba(236,231,221,.45)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(34, tearPx); ctx.lineTo(W - 34, tearPx); ctx.stroke();
  ctx.setLineDash([]);
  // brass hairline frame
  ctx.strokeStyle = 'rgba(217,187,128,.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, crimpPx + 28, W - 72, H - crimpPx * 2 - 56);
  ctx.strokeStyle = 'rgba(217,187,128,.25)';
  ctx.strokeRect(46, crimpPx + 38, W - 92, H - crimpPx * 2 - 76);
  // typography
  const setLetterSpacing = (v: string) => {
    if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = v;
  };
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(217,187,128,.92)';
  ctx.font = '600 22px "Inter Variable", sans-serif';
  setLetterSpacing('10px');
  ctx.fillText('LITHOTHECA', W / 2, crimpPx + 92);
  setLetterSpacing('0px');
  ctx.fillStyle = '#f1ece2';
  ctx.font = '400 78px "Fraunces Variable", "Songti SC", "STSong", serif';
  ctx.fillText(pack.nameZh, W / 2, H - crimpPx - 210);
  ctx.fillStyle = 'rgba(236,231,221,.72)';
  ctx.font = 'italic 400 34px "Fraunces Variable", serif';
  ctx.fillText(pack.nameEn, W / 2, H - crimpPx - 158);
  ctx.fillStyle = 'rgba(236,231,221,.5)';
  ctx.font = '400 22px "JetBrains Mono Variable", monospace';
  setLetterSpacing('4px');
  ctx.fillText(`SPECIMEN BOOSTER · ${pack.cost} TICKET${pack.cost > 1 ? 'S' : ''}`, W / 2, H - crimpPx - 96);
  setLetterSpacing('0px');
  return c;
}

function drawBack(pack: PackDef): HTMLCanvasElement {
  const W = 900, H = 1228;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#1b1813');
  g.addColorStop(1, '#0d0c0a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // guilloché rosette
  ctx.strokeStyle = 'rgba(184,151,90,.12)';
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 36; k++) {
    ctx.beginPath();
    for (let t = 0; t <= Math.PI * 2 + 0.01; t += 0.02) {
      const r = 230 + 40 * Math.sin(7 * t + k * 0.17);
      const x = W / 2 + r * Math.cos(t + k * 0.05), y = H * 0.4 + r * Math.sin(t + k * 0.05);
      t === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const crimpPx = (CRIMP / PACK_H) * H;
  crimpBand(ctx, 0, crimpPx, W);
  crimpBand(ctx, H - crimpPx, crimpPx, W);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(236,231,221,.82)';
  ctx.font = '400 30px "Fraunces Variable", serif';
  ctx.fillText('Pull rates · 概率公示', 90, H * 0.66);
  ctx.font = '400 24px "JetBrains Mono Variable", monospace';
  const order = ['UR', 'SSR', 'SR', 'R', 'N'] as const;
  order.forEach((r, i) => {
    const y = H * 0.66 + 54 + i * 40;
    ctx.fillStyle = 'rgba(236,231,221,.55)';
    ctx.fillText(r.padEnd(4, ' '), 90, y);
    ctx.fillStyle = 'rgba(184,151,90,.6)';
    ctx.fillRect(200, y - 14, 420 * pack.rates[r] * 2, 10);
    ctx.fillStyle = 'rgba(236,231,221,.55)';
    ctx.fillText(`${(pack.rates[r] * 100).toFixed(0)}%`, 660, y);
  });
  ctx.fillStyle = 'rgba(236,231,221,.4)';
  ctx.font = '400 20px "JetBrains Mono Variable", monospace';
  ctx.fillText('SSR+ GUARANTEED WITHIN 40 PULLS · 10× INCLUDES SR+', 90, H - crimpPx - 120);
  // barcode
  for (let i = 0, x = W - 300; i < 46; i++) {
    const w = 2 + ((i * 7919) % 5);
    ctx.fillStyle = 'rgba(236,231,221,.6)';
    ctx.fillRect(x, H - crimpPx - 90, w, 54);
    x += w + 3;
  }
  return c;
}

function EnvironmentSetup({ onContextLost }: { onContextLost: () => void }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    const canvas = gl.domElement;
    const onLost = (e: Event) => {
      e.preventDefault();
      onContextLost();
    };
    canvas.addEventListener('webglcontextlost', onLost, false);
    return () => {
      canvas.removeEventListener('webglcontextlost', onLost, false);
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene, onContextLost]);
  return null;
}

/** Keep the 3D pack comfortably framed across ultra-narrow phones and short landscape viewports. */
function ResponsiveCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const z = aspect < 0.72 ? 6.4 * (0.76 / Math.max(0.45, aspect)) : 6.4;
    camera.position.z = Math.min(9.5, z);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function PackMesh({ pack, ctl, mobile }: { pack: PackDef; ctl: React.MutableRefObject<PackControl>; mobile: boolean }) {
  const group = useRef<THREE.Group>(null);
  const strip = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const spot = useRef<THREE.PointLight>(null);
  const fly = useRef({ t: 0 });

  const geo = useMemo(() => ({
    body: pillowPart(-PACK_H / 2, TEAR_Y, mobile ? 32 : 56, mobile ? 36 : 60),
    top: pillowPart(TEAR_Y, PACK_H / 2, mobile ? 32 : 56, mobile ? 6 : 10),
  }), [mobile]);
  const mats = useMemo(() => {
    const mk = () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.42, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.14, iridescence: 0.35, iridescenceIOR: 1.35, envMapIntensity: 1.15, side: THREE.FrontSide });
    return { front: mk(), back: mk() };
  }, []);
  const glowTex = useMemo(() => glowTexture(), []);

  useEffect(() => {
    let alive = true;
    drawFront(pack).then((cv) => {
      if (!alive) return;
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      mats.front.map?.dispose();
      mats.front.map = t;
      mats.front.needsUpdate = true;
    });
    const b = new THREE.CanvasTexture(drawBack(pack));
    b.colorSpace = THREE.SRGBColorSpace;
    mats.back.map?.dispose();
    mats.back.map = b;
    mats.back.needsUpdate = true;
    return () => { alive = false; };
  }, [pack, mats]);

  useEffect(() => () => { geo.body.dispose(); geo.top.dispose(); mats.front.dispose(); mats.back.dispose(); glowTex.dispose(); }, [geo, mats, glowTex]);

  useFrame((state, dt) => {
    const c = ctl.current;
    const g = group.current!;
    const t = state.clock.elapsedTime;
    if (!c.dragging) {
      c.rotY += c.velY * dt * 60;
      c.velY *= Math.pow(0.92, dt * 60);
      if (Math.abs(c.velY) < 0.0005 && !c.torn) {
        // ease back to a presentational angle, gently breathing
        const target = Math.round(c.rotY / (Math.PI * 2)) * Math.PI * 2;
        c.rotY += (target + Math.sin(t * 0.6) * 0.12 - c.rotY) * 0.03;
        c.rotX += (Math.sin(t * 0.8) * 0.05 - c.rotX) * 0.04;
      }
    }
    g.rotation.y += (c.rotY - g.rotation.y) * 0.18;
    g.rotation.x += (c.rotX - g.rotation.x) * 0.18;
    g.position.y = Math.sin(t * 1.1) * 0.04 - (c.torn ? Math.min(1, fly.current.t) * 0.25 : 0);

    // pointer-following glint light
    if (spot.current) {
      spot.current.position.set(c.pointer[0] * 3, c.pointer[1] * 2.5, 3.2);
    }

    // tear: pivot at right end, left side peels up
    const s = strip.current!;
    if (c.torn) {
      fly.current.t += dt * 1.4;
      const k = fly.current.t;
      s.rotation.z = -0.35 - k * 1.6;
      s.position.set(PACK_W / 2 + k * 2.2, TEAR_Y + k * 1.8 - k * k * 0.6, k * 0.8);
      s.visible = k < 2;
    } else {
      fly.current.t = 0;
      s.visible = true;
      s.rotation.z = -c.tear * 0.35;
      s.rotation.x = -c.tear * 0.25;
      s.position.set(PACK_W / 2, TEAR_Y + c.tear * 0.03, c.tear * 0.05);
    }

    // light burst from the opening
    const gm = glow.current!;
    const target = c.torn ? 1 : c.tear * 0.35;
    c.glow += (target - c.glow) * 0.08;
    gm.visible = c.glow > 0.01;
    gm.scale.setScalar(0.6 + c.glow * 3.6);
    (gm.material as THREE.MeshBasicMaterial).opacity = Math.min(1, c.glow * 1.1);
    (gm.material as THREE.MeshBasicMaterial).color.set(c.glowColor);
    if (light.current) {
      light.current.intensity = c.glow * 18;
      light.current.color.set(c.glowColor);
    }
  });

  return (
    <group ref={group}>
      <mesh geometry={geo.body} material={mats.front} />
      <mesh geometry={geo.body} material={mats.back} rotation={[0, Math.PI, 0]} />
      <group ref={strip} position={[PACK_W / 2, TEAR_Y, 0]}>
        <group position={[-PACK_W / 2, -TEAR_Y, 0]}>
          <mesh geometry={geo.top} material={mats.front} />
          <mesh geometry={geo.top} material={mats.back} rotation={[0, Math.PI, 0]} />
        </group>
      </group>
      <mesh ref={glow} position={[0, TEAR_Y + 0.05, 0.02]}>
        <planeGeometry args={[1.6, 1.6]} />
        <meshBasicMaterial map={glowTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <pointLight ref={light} position={[0, TEAR_Y + 0.3, 0.6]} distance={6} decay={1.4} intensity={0} />
      <pointLight ref={spot} position={[0, 0, 3.2]} intensity={6} distance={9} decay={1.6} color="#fff4e0" />
    </group>
  );
}

function hasWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

class WebGLErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** Graceful 2D CSS foil fallback for browsers/devices where WebGL is unavailable or context is lost. */
function Pack2DFallback({ pack, tear = 0 }: { pack: PackDef; tear?: number }) {
  return (
    <div className="flex h-full w-full items-center justify-center p-6">
      <div
        className="relative aspect-[3/4] h-[min(78%,360px)] overflow-hidden rounded-2xl border border-[rgba(217,187,128,.45)] bg-[#0d0c0b] shadow-2xl transition-transform duration-200"
        style={{ transform: tear > 0 ? `scale(${1 + tear * 0.04})` : undefined }}
      >
        <img src={asset(pack.cover)} alt={pack.nameZh} className="h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(8,8,9,.35) 0%, transparent 25%, rgba(8,8,9,.88) 76%, rgba(8,8,9,.96) 100%)' }} />
        <div className="absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-[#2a2216] via-[#a88a52] to-[#2a2216]" />
        <div className="absolute inset-x-0 bottom-0 h-3 bg-gradient-to-b from-[#2a2216] via-[#a88a52] to-[#2a2216]" />
        <div className="absolute inset-x-3 top-6 border-t border-dashed border-white/45" />
        <div className="absolute inset-x-4 bottom-7 text-center text-[#f1ece2]">
          <div className="font-display text-[22px] leading-tight">{pack.nameZh}</div>
          <div className="label-serif text-[12px] text-white/70">{pack.nameEn}</div>
        </div>
      </div>
    </div>
  );
}

export function Pack3D({ pack, ctl, active, lockTouch = false, tear = 0 }: {
  pack: PackDef; ctl: React.MutableRefObject<PackControl>; active: boolean; lockTouch?: boolean; tear?: number;
}) {
  const [lost, setLost] = useState(false);
  const mobile = useMemo(() => (typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches : false), []);
  const supported = useMemo(() => hasWebGL(), []);
  const fallback = <Pack2DFallback pack={pack} tear={tear} />;

  if (!supported || lost) return fallback;

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <Canvas
        dpr={mobile ? [1, 1.5] : [1, 2]}
        frameloop={active ? 'always' : 'never'}
        camera={{ position: [0, 0, 6.4], fov: 34 }}
        gl={{ antialias: !mobile, alpha: true, powerPreference: mobile ? 'default' : 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
        style={{ touchAction: lockTouch ? 'none' : 'pan-y' }}
      >
        <ResponsiveCamera />
        <EnvironmentSetup onContextLost={() => setLost(true)} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[3, 4, 5]} intensity={1.1} color="#fff1dc" />
        <directionalLight position={[-4, -2, 3]} intensity={0.35} color="#9fb7c9" />
        <PackMesh pack={pack} ctl={ctl} mobile={mobile} />
      </Canvas>
    </WebGLErrorBoundary>
  );
}

export const RARITY_GLOW: Record<string, string> = { N: '#f3ead8', R: '#e6ebf2', SR: '#e3c27c', SSR: '#b9d8ff', UR: '#ffffff' };
