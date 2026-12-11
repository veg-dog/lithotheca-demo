import { useEffect, useMemo, useRef } from 'react';
import type { AnyEntry } from '@/data/types';
import { buildInterferenceLUT } from '@/lib/optics';
import { microParams, type MicroMode } from './params';

const VERT = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;

// Physically motivated thin-section renderer: Voronoi grains with individual vibration azimuths.
// XPL: I = sin²(2(φ+θ)) · LUT(Γ·f) where the LUT integrates sin²(πΓ/λ) against CIE CMFs.
const FRAG = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes; uniform float uAngle; uniform int uMode; uniform float uGamma; uniform sampler2D uLut;
uniform float uSeed; uniform float uScale; uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;
uniform float uAniso; uniform float uIR; uniform float uRelief; uniform float uPoly; uniform float uZoom; uniform vec2 uPan;
uniform float uField; uniform float uCleave;
const float PI = 3.14159265;
vec2 hash22(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return fract(sin(p + uSeed)*43758.5453); }
float hash12(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)) + uSeed*1.7)*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  float a=hash12(i), b=hash12(i+vec2(1.,0.)), c=hash12(i+vec2(0.,1.)), d=hash12(i+vec2(1.,1.));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.03; a*=.5; } return s; }
vec3 pickC(float k){ return k<1. ? uC0 : k<2. ? uC1 : k<3. ? uC2 : uC3; }
void main(){
  vec2 uv = vUv*2.-1.; uv.x *= uRes.x/uRes.y;
  float r = length(uv);
  vec2 p = uv/uZoom + uPan;
  float ca = cos(uAngle), sa = sin(uAngle);
  vec2 q = vec2(ca*p.x + sa*p.y, -sa*p.x + ca*p.y); // stage rotation rotates the sample
  vec2 w = q*uScale + vec2(fbm(q*2.2)*.9, fbm(q*2.2+7.3)*.9);
  vec2 g = floor(w), f = fract(w); float d1 = 8., d2 = 8.; vec2 id = vec2(0.);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 o = vec2(float(i), float(j)); vec2 h = hash22(g+o); vec2 rr = o + h - f; float d = dot(rr,rr);
    if(d < d1){ d2 = d1; d1 = d; id = g+o; } else if(d < d2){ d2 = d; }
  }
  float edgeW = 0.035 + 0.07*uRelief;
  float edge = 1. - smoothstep(0., edgeW, sqrt(d2) - sqrt(d1));
  float h1 = hash12(id), h2 = hash12(id+3.1), h3 = hash12(id+9.7), h4 = hash12(id+17.3);
  float phiS = h1*PI;                    // grain vibration azimuth in sample frame
  vec2 dir = vec2(cos(phiS), sin(phiS));
  float k = uPoly > .5 ? floor(h2*4.) : (h2 < .82 ? 1. : 2.);
  vec3 base = pickC(k);
  // retardation factor from random section orientation + phase
  float gf;
  if(uPoly > .5){ gf = k < 1. ? .06 + .05*h3 : k < 2. ? .25 + .35*h3 : k < 3. ? .6 + .4*h3 : (h4 < .5 ? 0. : .12); }
  else { gf = .2 + .8*h3; }
  // polysynthetic twinning in some grains
  float twin = 0.;
  if(uPoly > .5 && k < 1. && h4 > .55){ twin = step(.5, fract(dot(q*uScale*5., vec2(-dir.y, dir.x)))); }
  float phiLab = phiS + uAngle + twin*.55;
  float ext = pow(sin(2.*phiLab), 2.);
  float cl = uCleave * step(.45, h3) * smoothstep(.93, 1., abs(sin(dot(q*uScale*7., dir)*PI)));
  float grainNoise = fbm(w*3.5 + h1*10.);
  vec3 col;
  if(uMode == 0){ // PPL transmitted
    col = mix(vec3(.94,.93,.9), base, .55);
    col *= 1. - edge*(.25 + .55*uRelief);
    col *= .9 + .18*grainNoise;
    col *= 1. - cl*.35;
  } else if(uMode == 1){ // XPL transmitted
    vec3 ic = texture2D(uLut, vec2(clamp(uGamma*gf/6000., 0., 1.), .5)).rgb;
    col = ic * ext;
    col *= .92 + .14*grainNoise;
    col *= 1. - edge*.55;
    col *= 1. - cl*.25;
  } else { // reflected light
    bool gangue = k < 1.;
    vec3 refl = gangue ? base*.9 + .03 : base;
    float scratch = smoothstep(.985, 1., abs(sin(dot(p, vec2(.8,.6))*90. + fbm(p*4.)*6.)));
    float pit = step(.94, noise(w*18.)) * (gangue ? 0. : 1.);
    if(uMode == 2){
      col = refl * (.86 + .16*grainNoise);
      col *= 1. - edge*.45;
      col = mix(col, col*.5, pit);
      col += scratch*.04;
      if(uIR > .5 && gangue && h3 > .5){ float s = smoothstep(.75,1.,noise(w*9.+h1*5.)); col += vec3(.55,.12,.05)*s*.6; }
    } else {
      float a = uAniso/3.;
      vec3 tintA = vec3(.95,.5,.18), tintB = vec3(.3,.45,.9);
      vec3 tint = mix(tintA, tintB, .5 + .5*cos(2.*phiLab + h4*3.));
      col = refl*.1;
      if(!gangue) col += mix(refl*.4, tint, .6) * a * (.25 + .75*ext) * .8;
      col *= 1. - edge*.5;
      if(uIR > .5){ float s = smoothstep(.6,1.,noise(w*7.+h1*9.)) * (gangue ? 1. : .4); col += vec3(.85,.18,.06)*s*.9; }
    }
  }
  if(uField > .5){
    float m = smoothstep(1., .985, r);
    col *= m;
    col *= mix(1., .82, smoothstep(.55, 1., r)); // vignette
  }
  gl_FragColor = vec4(col, 1.);
}`;

let LUT: Uint8Array | null = null;
const hex = (h: string): [number, number, number] => {
  const v = h.replace('#', '');
  const n = parseInt(v.length === 3 ? v.split('').map((c) => c + c).join('') : v, 16);
  const lin = (c: number) => { const s = c / 255; return s; };
  return [lin((n >> 16) & 255), lin((n >> 8) & 255), lin(n & 255)];
};

export interface ProceduralMicroProps {
  entry: AnyEntry;
  mode: MicroMode;
  angle: number; // degrees
  zoom?: number;
  pan?: [number, number];
  field?: boolean;
  className?: string;
  style?: React.CSSProperties;
  label?: string;
}

/** WebGL thin-section / polished-section view. Renders on demand (no RAF loop). */
export function ProceduralMicro({ entry, mode, angle, zoom = 1, pan = [0, 0], field = true, className = '', style, label }: ProceduralMicroProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const gl = useRef<{ ctx: WebGLRenderingContext; prog: WebGLProgram; u: Record<string, WebGLUniformLocation | null> } | null>(null);
  const params = useMemo(() => microParams(entry), [entry]);
  const state = useRef({ mode, angle, zoom, pan, field });
  state.current = { mode, angle, zoom, pan, field };

  const draw = () => {
    const g = gl.current;
    const c = ref.current;
    if (!g || !c) return;
    const { ctx, u } = g;
    const s = state.current;
    ctx.viewport(0, 0, c.width, c.height);
    ctx.uniform2f(u.uRes, c.width, c.height);
    ctx.uniform1f(u.uAngle, (s.angle * Math.PI) / 180);
    ctx.uniform1i(u.uMode, { ppl: 0, xpl: 1, rl: 2, rlx: 3 }[s.mode]);
    ctx.uniform1f(u.uZoom, s.zoom);
    ctx.uniform2f(u.uPan, s.pan[0], s.pan[1]);
    ctx.uniform1f(u.uField, s.field ? 1 : 0);
    ctx.drawArrays(ctx.TRIANGLES, 0, 3);
  };

  // init once
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext('webgl', { antialias: false, preserveDrawingBuffer: true, alpha: false });
    if (!ctx) return;
    const sh = (type: number, src: string) => {
      const s = ctx.createShader(type)!;
      ctx.shaderSource(s, src);
      ctx.compileShader(s);
      if (!ctx.getShaderParameter(s, ctx.COMPILE_STATUS)) console.error(ctx.getShaderInfoLog(s));
      return s;
    };
    const prog = ctx.createProgram()!;
    ctx.attachShader(prog, sh(ctx.VERTEX_SHADER, VERT));
    ctx.attachShader(prog, sh(ctx.FRAGMENT_SHADER, FRAG));
    ctx.linkProgram(prog);
    ctx.useProgram(prog);
    const buf = ctx.createBuffer();
    ctx.bindBuffer(ctx.ARRAY_BUFFER, buf);
    ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ctx.STATIC_DRAW);
    const loc = ctx.getAttribLocation(prog, 'p');
    ctx.enableVertexAttribArray(loc);
    ctx.vertexAttribPointer(loc, 2, ctx.FLOAT, false, 0, 0);
    if (!LUT) LUT = buildInterferenceLUT(6000, 1024);
    const tex = ctx.createTexture();
    ctx.bindTexture(ctx.TEXTURE_2D, tex);
    ctx.texImage2D(ctx.TEXTURE_2D, 0, ctx.RGBA, 1024, 1, 0, ctx.RGBA, ctx.UNSIGNED_BYTE, LUT);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, ctx.LINEAR);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, ctx.LINEAR);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE);
    const names = ['uRes', 'uAngle', 'uMode', 'uGamma', 'uLut', 'uSeed', 'uScale', 'uC0', 'uC1', 'uC2', 'uC3', 'uAniso', 'uIR', 'uRelief', 'uPoly', 'uZoom', 'uPan', 'uField', 'uCleave'];
    const u: Record<string, WebGLUniformLocation | null> = {};
    names.forEach((n) => (u[n] = ctx.getUniformLocation(prog, n)));
    ctx.uniform1i(u.uLut, 0);
    gl.current = { ctx, prog, u };

    const ro = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(2, Math.round(c.clientWidth * dpr));
      const h = Math.max(2, Math.round(c.clientHeight * dpr));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      draw();
    });
    ro.observe(c);
    return () => {
      ro.disconnect();
      ctx.getExtension('WEBGL_lose_context')?.loseContext();
      gl.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // entry params
  useEffect(() => {
    const g = gl.current;
    if (!g) return;
    const { ctx, u } = g;
    ctx.uniform1f(u.uGamma, params.gamma);
    ctx.uniform1f(u.uSeed, params.seed);
    ctx.uniform1f(u.uScale, params.scale);
    params.colors.forEach((c, i) => ctx.uniform3fv(u[`uC${i}`], hex(c)));
    ctx.uniform1f(u.uAniso, params.aniso);
    ctx.uniform1f(u.uIR, params.ir);
    ctx.uniform1f(u.uRelief, params.relief);
    ctx.uniform1f(u.uPoly, params.poly);
    ctx.uniform1f(u.uCleave, params.cleave);
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => { draw(); }, [mode, angle, zoom, pan[0], pan[1], field]); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={ref} className={`block h-full w-full ${className}`} style={style} role="img" aria-label={label || 'thin section'} />;
}

export const defaultMicroMode = (e: AnyEntry): MicroMode => (microParams(e).reflected ? 'rl' : 'xpl');
export const isReflected = (e: AnyEntry) => microParams(e).reflected;
