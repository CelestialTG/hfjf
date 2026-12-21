/* ------------------------------------------------------------------ */
/* WinterScene — the persistent cinematic voxel world.                 */
/* One fixed WebGL canvas; the camera travels between chapter         */
/* framings as the visitor scrolls (scroll storytelling). Everything  */
/* is procedural geometry + generated textures: no external models.   */
/* ------------------------------------------------------------------ */
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { blockTextures, preloadGameTextures, softDiscTexture } from '../lib/pixel';
import type { QualityTier } from '../lib/hooks';

export interface GiftHover {
  name: string;
  sub: string;
}

/* ---------------- terrain math ---------------- */

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const sstep = (x: number, a: number, b: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const TREE_POS = new THREE.Vector3(6, 0, -6);
export const LAKE_POS = { x: 21, z: 13, r: 10.5 };

export function rawHeight(x: number, z: number): number {
  let h =
    Math.sin(x * 0.045) * Math.cos(z * 0.05) * 1.7 +
    Math.sin(x * 0.013 + 2.1) * Math.cos(z * 0.017) * 2.4 +
    Math.sin(x * 0.11 + z * 0.07) * 0.5;

  // Aurora Peaks rising behind the village (negative z)
  const mt = sstep(-z, 34, 96);
  h += mt * mt * (13 + Math.sin(x * 0.07) * 3.2 + Math.cos(x * 0.021) * 4.5);
  // Gentle side hills
  h += sstep(Math.abs(x), 52, 98) * 6;

  // Village plateau — flatten and calm
  const inX = sstep(Math.abs(x), 40, 30);
  const inZ = sstep(z, -40, -28) * (1 - sstep(z, 16, 26));
  const village = Math.min(inX, inZ);
  const plateau = 0.35 + Math.sin(x * 0.3) * Math.cos(z * 0.3) * 0.12;
  h = h * (1 - village) + plateau * village;

  // Frozen lake basin
  const dLake = Math.hypot(x - LAKE_POS.x, z - LAKE_POS.z);
  const lakeMask = 1 - sstep(dLake, 5, 12.5);
  h = h * (1 - lakeMask) + -1.15 * lakeMask;

  return h;
}

export function heightAt(x: number, z: number): number {
  const h = rawHeight(x, z);
  // voxel terraces everywhere except the calm village plateau
  const inX = sstep(Math.abs(x), 40, 30);
  const inZ = sstep(z, -40, -28) * (1 - sstep(z, 16, 26));
  const village = Math.min(inX, inZ);
  const quantized = Math.round(h * 2) / 2;
  return h * village + quantized * (1 - village);
}

/* ---------------- textures & materials ---------------- */

function toTex(c: HTMLCanvasElement, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}

interface Mats {
  snow: THREE.MeshStandardMaterial;
  snowGround: THREE.MeshStandardMaterial;
  ice: THREE.MeshStandardMaterial;
  packedIce: THREE.MeshStandardMaterial;
  blueIce: THREE.MeshStandardMaterial;
  planks: THREE.MeshStandardMaterial;
  log: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  spruce: THREE.MeshStandardMaterial;
  roofA: THREE.MeshStandardMaterial;
  roofB: THREE.MeshStandardMaterial;
  burgundy: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  trunkDark: THREE.MeshStandardMaterial;
  windowMats: THREE.MeshStandardMaterial[];
}

function buildMaterials(): Mats {
  const std = (opts: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.0, ...opts });
  const windowMats = [0, 1, 2].map(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#33240e',
        emissive: '#ffb45e',
        emissiveIntensity: 2.1,
        roughness: 0.4,
      }),
  );
  return {
    snow: std({ map: toTex(blockTextures.snowBlock) }),
    snowGround: std({ color: '#ffffff', vertexColors: true }),
    ice: std({ map: toTex(blockTextures.ice, 3, 3), roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.94 }),
    packedIce: std({ map: toTex(blockTextures.packedIce) }),
    blueIce: std({ map: toTex(blockTextures.blueIce, 2, 2), roughness: 0.35 }),
    planks: std({ map: toTex(blockTextures.planks) }),
    log: std({ map: toTex(blockTextures.log) }),
    stone: std({ map: toTex(blockTextures.stoneBrick) }),
    spruce: std({ map: toTex(blockTextures.spruceLeaves), flatShading: true }),
    roofA: std({ map: toTex(blockTextures.roofStripesA) }),
    roofB: std({ map: toTex(blockTextures.roofStripesB) }),
    burgundy: std({ color: '#8e2f45', roughness: 0.7 }),
    darkWood: std({ color: '#4a3826', roughness: 0.95 }),
    trunkDark: std({ color: '#3d2c1c', roughness: 1 }),
    windowMats,
  };
}

function glowSprite(color: string, scale: number, opacity: number): THREE.Sprite {
  const tex = new THREE.CanvasTexture(softDiscTexture());
  const mat = new THREE.SpriteMaterial({
    map: tex, color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(scale, scale, 1);
  return s;
}

/* ---------------- terrain ---------------- */

function Terrain({ mats }: { mats: Mats }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(240, 210, 120, 105);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const cSnow = new THREE.Color('#edf4fb');
    const cSnowShade = new THREE.Color('#cfdfef');
    const cRock = new THREE.Color('#6d8098');
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = heightAt(x, z);
      pos.setY(i, h);
      const n = 0.5 + 0.5 * Math.sin(x * 1.7 + z * 2.3);
      tmp.copy(cSnow).lerp(cSnowShade, n * 0.5);
      const rockMix = sstep(h, 5.5, 11) * 0.75;
      tmp.lerp(cRock, rockMix);
      // lake bed slightly blue under the ice
      const dLake = Math.hypot(x - LAKE_POS.x, z - LAKE_POS.z);
      if (dLake < LAKE_POS.r + 1) tmp.lerp(new THREE.Color('#9cc4e8'), 0.55);
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geo} material={mats.snowGround} receiveShadow />;
}

/* ---------------- sky: stars, moon, aurora ---------------- */

function Stars() {
  const geo = useMemo(() => {
    const N = 850;
    const positions = new Float32Array(N * 3);
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < N; i++) {
      const theta = rnd() * Math.PI * 2;
      const phi = Math.acos(rnd() * 0.85); // upper dome
      const R = 185;
      positions[i * 3] = R * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = R * Math.cos(phi) + 6;
      positions[i * 3 + 2] = R * Math.sin(phi) * Math.sin(theta);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);
  const mat = useMemo(() => new THREE.PointsMaterial({
    size: 1.7, sizeAttenuation: false, color: '#cfe6ff', transparent: true, opacity: 0.75,
    map: new THREE.CanvasTexture(softDiscTexture()), depthWrite: false, fog: false,
  }), []);
  return <points geometry={geo} material={mat} />;
}

function Moon() {
  const glow = useMemo(() => glowSprite('#bcd9ff', 34, 0.32), []);
  glow.material.fog = false;
  return (
    <group position={[-54, 46, -132]}>
      <mesh>
        <circleGeometry args={[6, 40]} />
        <meshBasicMaterial color="#eaf4ff" fog={false} toneMapped={false} />
      </mesh>
      <primitive object={glow} />
    </group>
  );
}

const auroraVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const auroraFrag = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  float curtain(vec2 uv, float t, float phase) {
    float rays = 0.5 + 0.5 * sin(uv.x * 46.0 + sin(uv.x * 7.0 + t * 0.21 + phase) * 3.2 + t * 0.33 + phase);
    rays = rays * rays;
    float lower = uv.y + 0.10 * sin(uv.x * 5.0 + t * 0.16 + phase) + 0.04 * sin(uv.x * 13.0 - t * 0.11);
    float body = smoothstep(0.02, 0.30, lower) * (1.0 - smoothstep(0.38, 1.0, uv.y));
    float edge = smoothstep(0.0, 0.10, uv.x) * (1.0 - smoothstep(0.90, 1.0, uv.x));
    return body * (0.30 + 0.70 * rays) * edge;
  }
  void main() {
    float t = uTime;
    float c1 = curtain(vUv, t, 0.0);
    float c2 = curtain(vec2(vUv.x * 0.62 + 0.19, vUv.y * 1.25 - 0.06), t * 0.8, 2.4) * 0.55;
    vec3 green = vec3(0.24, 1.0, 0.62);
    vec3 teal  = vec3(0.20, 0.85, 0.85);
    vec3 blue  = vec3(0.25, 0.55, 1.0);
    vec3 col = mix(green, teal, smoothstep(0.05, 0.45, vUv.y));
    col = mix(col, blue, smoothstep(0.45, 0.95, vUv.y));
    float a = (c1 + c2) * 0.34;
    gl_FragColor = vec4(col * a, a);
  }
`;

function Aurora({ reduced }: { reduced: boolean }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: auroraVert, fragmentShader: auroraFrag,
    uniforms: { uTime: { value: 0 } },
    transparent: true, depthWrite: false, side: THREE.BackSide,
    blending: THREE.AdditiveBlending, fog: false,
  }), []);
  useFrame(({ clock }) => {
    if (!reduced) mat.uniforms.uTime.value = clock.elapsedTime;
  });
  const geo = useMemo(() => new THREE.CylinderGeometry(168, 168, 62, 48, 1, true, Math.PI - 1.3, 2.6), []);
  return (
    <mesh geometry={geo} position={[0, 52, 0]} material={mat} renderOrder={-1} />
  );
}

/* ---------------- snowfall (GPU points, 3 layers) ---------------- */

const snowVert = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime;
  uniform float uHeight;
  uniform float uSize;
  uniform float uScale;
  varying float vFade;
  void main() {
    vec3 p = position;
    float speed = 1.05 + aSeed.x * 1.7;
    float y = mod(p.y - uTime * speed, uHeight);
    p.y = y;
    p.x += sin(uTime * (0.7 + aSeed.y) + aSeed.y * 43.7 + y * 0.32) * (0.6 + aSeed.w * 1.7);
    p.z += cos(uTime * (0.5 + aSeed.x * 0.7) + aSeed.y * 31.0) * (0.5 + aSeed.w * 1.1);
    vFade = smoothstep(0.0, 2.5, y) * (1.0 - smoothstep(uHeight - 7.0, uHeight, y) * 0.55);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * (0.65 + aSeed.z * 0.8) * uScale / max(1.0, -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;
const snowFrag = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uColor;
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.10, d) * uOpacity * vFade;
    if (a < 0.004) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

interface SnowLayerCfg {
  count: number; size: number; opacity: number; color: string;
  box: [number, number, number, number, number, number]; // cx,cz,hx,hz,ymax — via explicit ranges below
  yMax: number;
}

function SnowLayer({ cfg, frozen }: { cfg: SnowLayerCfg & { xR: [number, number]; zR: [number, number] }; frozen: boolean }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const { geo, mat } = useMemo(() => {
    const N = cfg.count;
    const positions = new Float32Array(N * 3);
    const seeds = new Float32Array(N * 4);
    let seed = 1000 + N;
    const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < N; i++) {
      positions[i * 3] = cfg.xR[0] + rnd() * (cfg.xR[1] - cfg.xR[0]);
      positions[i * 3 + 1] = rnd() * cfg.yMax;
      positions[i * 3 + 2] = cfg.zR[0] + rnd() * (cfg.zR[1] - cfg.zR[0]);
      seeds[i * 4] = rnd(); seeds[i * 4 + 1] = rnd(); seeds[i * 4 + 2] = rnd(); seeds[i * 4 + 3] = rnd();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, cfg.yMax / 2, -5), 220);
    const m = new THREE.ShaderMaterial({
      vertexShader: snowVert, fragmentShader: snowFrag,
      uniforms: {
        uTime: { value: 0 }, uHeight: { value: cfg.yMax },
        uSize: { value: cfg.size }, uScale: { value: 600 },
        uOpacity: { value: cfg.opacity }, uColor: { value: new THREE.Color(cfg.color) },
      },
      transparent: true, depthWrite: false,
    });
    return { geo: g, mat: m };
  }, [cfg]);
  useFrame(({ clock, size, viewport, camera }) => {
    const m = matRef.current ?? mat;
    if (!frozen) m.uniforms.uTime.value = clock.elapsedTime;
    const fov = (camera as THREE.PerspectiveCamera).fov ?? 55;
    m.uniforms.uScale.value = (size.height * viewport.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <primitive object={mat} attach="material" ref={matRef as never} />
    </points>
  );
}

function Snowfall({ quality, frozen }: { quality: QualityTier; frozen: boolean }) {
  const layers = useMemo(() => {
    const mul = quality === 'high' ? 1 : quality === 'medium' ? 0.6 : 0.32;
    const c = (n: number) => Math.max(60, Math.round(n * mul));
    return [
      { count: c(320), size: 0.55, opacity: 0.95, color: '#ffffff', yMax: 40, xR: [-48, 48] as [number, number], zR: [-38, 36] as [number, number], box: [0,0,0,0,0,0] as unknown as [number,number,number,number,number,number] },
      { count: c(950), size: 0.30, opacity: 0.8, color: '#f2f9ff', yMax: 44, xR: [-85, 85] as [number, number], zR: [-72, 52] as [number, number], box: [0,0,0,0,0,0] as unknown as [number,number,number,number,number,number] },
      { count: c(1600), size: 0.16, opacity: 0.5, color: '#dfeeff', yMax: 52, xR: [-115, 115] as [number, number], zR: [-95, 65] as [number, number], box: [0,0,0,0,0,0] as unknown as [number,number,number,number,number,number] },
    ];
  }, [quality]);
  if (frozen) return null;
  return (
    <group>
      {layers.map((cfg, i) => <SnowLayer key={i} cfg={cfg} frozen={frozen} />)}
    </group>
  );
}

/* ---------------- chimney smoke ---------------- */

const smokeVert = /* glsl */ `
  attribute vec3 aOrigin;
  attribute vec2 aSeed;
  uniform float uTime;
  uniform float uScale;
  varying float vA;
  void main() {
    float cyc = fract(uTime * (0.07 + aSeed.x * 0.05) + aSeed.y);
    vec3 p = aOrigin;
    p.y += cyc * 5.5;
    p.x += cyc * 2.0 + sin(uTime * 0.6 + aSeed.y * 40.0 + cyc * 6.0) * 0.35 * cyc;
    p.z += cos(uTime * 0.5 + aSeed.y * 31.0) * 0.25 * cyc;
    vA = (1.0 - cyc) * smoothstep(0.0, 0.18, cyc) * 0.30;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (0.55 + cyc * 2.4) * uScale / max(1.0, -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;
const smokeFrag = /* glsl */ `
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.08, d) * vA;
    if (a < 0.004) discard;
    gl_FragColor = vec4(vec3(0.82, 0.89, 0.97), a);
  }
`;

function Smoke({ origins, frozen }: { origins: THREE.Vector3[]; frozen: boolean }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const geo = useMemo(() => {
    const per = 20;
    const N = origins.length * per;
    const positions = new Float32Array(N * 3);
    const org = new Float32Array(N * 3);
    const seeds = new Float32Array(N * 2);
    let k = 0;
    origins.forEach((o) => {
      for (let i = 0; i < per; i++) {
        org[k * 3] = o.x; org[k * 3 + 1] = o.y; org[k * 3 + 2] = o.z;
        seeds[k * 2] = Math.random(); seeds[k * 2 + 1] = Math.random();
        k++;
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('aOrigin', new THREE.BufferAttribute(org, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 2));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6, -8), 90);
    return g;
  }, [origins]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: smokeVert, fragmentShader: smokeFrag,
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 } },
    transparent: true, depthWrite: false,
  }), []);
  useFrame(({ clock, size, viewport, camera }) => {
    const m = matRef.current ?? mat;
    if (!frozen) m.uniforms.uTime.value = clock.elapsedTime;
    const fov = (camera as THREE.PerspectiveCamera).fov ?? 55;
    m.uniforms.uScale.value = (size.height * viewport.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));
  });
  if (frozen || origins.length === 0) return null;
  return (
    <points geometry={geo} frustumCulled={false}>
      <primitive object={mat} attach="material" ref={matRef as never} />
    </points>
  );
}

/* ---------------- houses & village ---------------- */

interface HouseCfg { x: number; z: number; rot: number; w: number; d: number; h: number; trim: 'A' | 'B'; win: number; }

const HOUSES: HouseCfg[] = [
  { x: -15, z: -4, rot: 0.4, w: 6.4, d: 5.2, h: 3.8, trim: 'A', win: 0 },
  { x: -19, z: 6, rot: 0.12, w: 5.6, d: 4.8, h: 3.3, trim: 'B', win: 1 },
  { x: -9, z: 13, rot: 0.75, w: 6.8, d: 5.4, h: 4.1, trim: 'A', win: 2 },
  { x: 17, z: -15, rot: -0.45, w: 6.2, d: 5.0, h: 3.6, trim: 'B', win: 1 },
  { x: 21, z: -3, rot: -0.95, w: 5.4, d: 4.6, h: 3.2, trim: 'A', win: 0 },
  { x: 9, z: 11, rot: 2.75, w: 5.8, d: 4.9, h: 3.5, trim: 'B', win: 2 },
  { x: -5, z: -18, rot: 0.06, w: 7.2, d: 5.6, h: 4.3, trim: 'B', win: 0 },
  { x: 27, z: -17, rot: -0.25, w: 5.2, d: 4.5, h: 3.1, trim: 'A', win: 1 },
];

export function chimneyWorld(h: HouseCfg): THREE.Vector3 {
  const gy = heightAt(h.x, h.z);
  const local = new THREE.Vector3(h.w * 0.28, gy + h.h + 2.9, 0);
  local.applyAxisAngle(new THREE.Vector3(0, 1, 0), h.rot);
  return new THREE.Vector3(h.x + local.x, local.y, h.z + local.z);
}

function House({ cfg, mats }: { cfg: HouseCfg; mats: Mats }) {
  const gy = heightAt(cfg.x, cfg.z);
  const { w, d, h } = cfg;
  const trimMat = cfg.trim === 'A' ? mats.roofA : mats.roofB;
  const winMat = mats.windowMats[cfg.win];
  const snowStep = (sw: number, sd: number, y: number, key: number) => (
    <group key={key}>
      <mesh material={trimMat} position={[0, y + 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[sw + 0.55, 0.3, sd + 0.55]} />
      </mesh>
      <mesh material={mats.snow} position={[0, y + 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[sw, 0.5, sd]} />
      </mesh>
    </group>
  );
  return (
    <group position={[cfg.x, gy, cfg.z]} rotation={[0, cfg.rot, 0]}>
      {/* stone plinth */}
      <mesh material={mats.stone} position={[0, 0.25, 0]} receiveShadow>
        <boxGeometry args={[w + 0.3, 0.5, d + 0.3]} />
      </mesh>
      {/* walls */}
      <mesh material={mats.planks} position={[0, h / 2 + 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      {/* corner logs */}
      {([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([sx, sz], i) => (
        <mesh key={i} material={mats.log} position={[sx * (w / 2 - 0.05), h / 2 + 0.5, sz * (d / 2 - 0.05)]} castShadow>
          <boxGeometry args={[0.42, h + 0.06, 0.42]} />
        </mesh>
      ))}
      {/* stepped snowy roof */}
      {snowStep(w + 1.5, d + 1.5, h + 0.42, 0)}
      {snowStep(w + 0.4, d + 0.4, h + 1.32, 1)}
      {snowStep(w - 0.7, d - 0.7, h + 2.12, 2)}
      <mesh material={mats.snow} position={[0, h + 2.78, 0]} castShadow>
        <boxGeometry args={[w * 0.45, 0.3, 0.7]} />
      </mesh>
      {/* door */}
      <mesh material={mats.log} position={[0, 1.35, d / 2 + 0.06]}>
        <boxGeometry args={[1.0, 1.8, 0.12]} />
      </mesh>
      <mesh position={[0.32, 1.35, d / 2 + 0.16]}>
        <boxGeometry args={[0.12, 0.12, 0.08]} />
        <meshStandardMaterial color="#ffcf7a" emissive="#ffbf5e" emissiveIntensity={0.7} roughness={0.35} metalness={0.6} />
      </mesh>
      {/* glowing windows */}
      {[-w / 4, w / 4].map((wx, i) => (
        <mesh key={i} material={winMat} position={[wx, h * 0.62 + 0.5, d / 2 + 0.05]}>
          <boxGeometry args={[0.85, 0.95, 0.1]} />
        </mesh>
      ))}
      {[1, -1].map((s) => (
        <mesh key={s} material={winMat} position={[s * (w / 2 + 0.05), h * 0.62 + 0.5, 0]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[0.85, 0.95, 0.1]} />
        </mesh>
      ))}
      {/* chimney */}
      <mesh material={mats.stone} position={[w * 0.28, h + 2.2, 0]} castShadow>
        <boxGeometry args={[0.55, 1.5, 0.55]} />
      </mesh>
      <mesh material={mats.snow} position={[w * 0.28, h + 3.0, 0]}>
        <boxGeometry args={[0.75, 0.18, 0.75]} />
      </mesh>
    </group>
  );
}

/* ---------------- market stalls & lanterns ---------------- */

function Stall({ x, z, rot, mats, roofKey }: { x: number; z: number; rot: number; mats: Mats; roofKey: 'A' | 'B' }) {
  const gy = heightAt(x, z);
  const roofMat = roofKey === 'A' ? mats.roofA : mats.roofB;
  return (
    <group position={[x, gy, z]} rotation={[0, rot, 0]}>
      <mesh material={mats.planks} position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 1.1, 1.6]} />
      </mesh>
      {[[-1.45, -0.65], [1.45, -0.65], [-1.45, 0.65], [1.45, 0.65]].map(([px, pz], i) => (
        <mesh key={i} material={mats.log} position={[px, 1.35, pz]} castShadow>
          <boxGeometry args={[0.2, 2.7, 0.2]} />
        </mesh>
      ))}
      <mesh material={roofMat} position={[0, 2.85, 0]} rotation={[0.1, 0, 0]} castShadow>
        <boxGeometry args={[3.9, 0.22, 2.4]} />
      </mesh>
      <mesh material={mats.snow} position={[0, 3.02, 0]} rotation={[0.1, 0, 0]}>
        <boxGeometry args={[3.9, 0.16, 2.4]} />
      </mesh>
      {/* goods: tiny gift-ish boxes + apples */}
      {[0x9b3348, 0x2e6b4f, 0xffb45e, 0x3f6fd0, 0xd9e9f5].map((c, i) => (
        <mesh key={i} position={[-1.2 + i * 0.6, 1.28, (i % 2 === 0 ? -0.3 : 0.32)]} castShadow>
          <boxGeometry args={[0.42, 0.36, 0.42]} />
          <meshStandardMaterial color={c} roughness={0.7} />
        </mesh>
      ))}
      {/* hanging lantern */}
      <mesh position={[1.15, 2.35, 0.85]}>
        <boxGeometry args={[0.3, 0.38, 0.3]} />
        <meshStandardMaterial color="#33240e" emissive="#ffb45e" emissiveIntensity={2.4} roughness={0.4} />
      </mesh>
      <mesh material={mats.darkWood} position={[0, 1.75, 0.83]}>
        <boxGeometry args={[1.5, 0.5, 0.08]} />
      </mesh>
    </group>
  );
}

function Lantern({ x, z, mats, withLight }: { x: number; z: number; mats: Mats; withLight?: boolean }) {
  const gy = heightAt(x, z);
  const glow = useMemo(() => glowSprite('#ffb45e', 2.6, 0.5), []);
  return (
    <group position={[x, gy, z]}>
      <mesh material={mats.trunkDark} position={[0, 1.6, 0]} castShadow>
        <boxGeometry args={[0.22, 3.2, 0.22]} />
      </mesh>
      <mesh material={mats.snow} position={[0, -0.05, 0]}>
        <boxGeometry args={[0.6, 0.25, 0.6]} />
      </mesh>
      <mesh position={[0, 3.35, 0]}>
        <boxGeometry args={[0.44, 0.52, 0.44]} />
        <meshStandardMaterial color="#33240e" emissive="#ffb45e" emissiveIntensity={2.6} roughness={0.35} />
      </mesh>
      <mesh material={mats.snow} position={[0, 3.68, 0]} castShadow>
        <boxGeometry args={[0.62, 0.18, 0.62]} />
      </mesh>
      <primitive object={glow} position={[0, 3.35, 0]} />
      {withLight && <pointLight position={[0, 3.4, 0]} color="#ffb45e" intensity={14} distance={17} decay={1.9} />}
    </group>
  );
}

/* ---------------- the great tree + gifts ---------------- */

const GIFT_DEFS = [
  { name: 'Aurora Gift', sub: 'Winter Event 2026 · survey the tree', pos: [2.2, 4.8], size: 1.15, base: '#8e2f45', rib: '#ffcf7a' },
  { name: 'Frost Treat', sub: 'Winter Event 2026 · smells of cocoa', pos: [0.4, 5.6], size: 0.85, base: '#2e6b4f', rib: '#f5faff' },
  { name: 'Glacier Parcel', sub: 'Winter Event 2026 · handle frozen', pos: [-2.6, 4.6], size: 1.0, base: '#274b73', rib: '#a8dcff' },
  { name: 'Ember Box', sub: 'Winter Event 2026 · pleasantly warm', pos: [4.4, 2.8], size: 0.8, base: '#b97f14', rib: '#8e2f45' },
  { name: 'Pine Parcel', sub: 'Winter Event 2026 · do not shake', pos: [-4.6, 1.8], size: 0.9, base: '#1d4633', rib: '#ffb45e' },
  { name: 'Snow Globe Gift', sub: 'Winter Event 2026 · tiny weather inside', pos: [-3.4, -4.2], size: 0.75, base: '#d9e9f5', rib: '#9b3348' },
  { name: 'Silver Parcel', sub: 'Winter Event 2026 · jingles softly', pos: [3.6, -4.4], size: 0.95, base: '#54657c', rib: '#f5faff' },
] as const;

interface OrnamentData { pos: THREE.Vector3; phase: number; base: THREE.Color; }

function GreatTree({ mats, onGiftHover, onGiftClick, frozen }: {
  mats: Mats;
  onGiftHover: (g: GiftHover | null, x: number, y: number) => void;
  onGiftClick: (g: GiftHover) => void;
  frozen: boolean;
}) {
  const gy = heightAt(TREE_POS.x, TREE_POS.z);
  const starRef = useRef<THREE.Mesh>(null);
  const starGlow = useRef<THREE.Sprite>(null);
  const giftsRef = useRef<Array<{ mesh: THREE.Mesh; baseY: number; def: (typeof GIFT_DEFS)[number]; mat: THREE.MeshStandardMaterial }>>([]);
  const hoveredRef = useRef<string | null>(null);
  const pointerRef = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);

  const tiers = useMemo(() => [
    { s: 10, y: 3.2 }, { s: 8.4, y: 4.9 }, { s: 6.8, y: 6.6 },
    { s: 5.2, y: 8.3 }, { s: 3.6, y: 10.0 }, { s: 2.2, y: 11.7 },
  ], []);

  const ornaments = useMemo<OrnamentData[]>(() => {
    const out: OrnamentData[] = [];
    const palette = ['#ffcf7a', '#c2435c', '#a8dcff', '#ffe9b0', '#7fd4a8'].map((c) => new THREE.Color(c));
    let seed = 99;
    const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    tiers.forEach((t, ti) => {
      const half = t.s / 2;
      const count = Math.round(10 + t.s * 2.4);
      for (let i = 0; i < count; i++) {
        const face = Math.floor(rnd() * 4);
        const along = (rnd() * 2 - 1) * (half - 0.2);
        const yOff = (rnd() * 2 - 1) * 0.55;
        const p =
          face === 0 ? new THREE.Vector3(along, t.y + yOff, half + 0.06) :
          face === 1 ? new THREE.Vector3(along, t.y + yOff, -half - 0.06) :
          face === 2 ? new THREE.Vector3(half + 0.06, t.y + yOff, along) :
                       new THREE.Vector3(-half - 0.06, t.y + yOff, along);
        out.push({ pos: p, phase: rnd() * Math.PI * 2, base: palette[Math.floor(rnd() * palette.length)] });
      }
      void ti;
    });
    return out;
  }, [tiers]);

  const garland = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const turns = 260;
    for (let i = 0; i < turns; i++) {
      const f = i / turns;
      const y = 2.6 + f * 9.6;
      const r = 5.6 - f * 3.9;
      const a = f * Math.PI * 2 * 4.5;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    return pts;
  }, []);

  const ornamentMesh = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(0.17, 0);
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const mesh = new THREE.InstancedMesh(geo, mat, ornaments.length);
    const dummy = new THREE.Object3D();
    ornaments.forEach((o, i) => {
      dummy.position.copy(o.pos);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, o.base);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  }, [ornaments]);

  const garlandMesh = useMemo(() => {
    const geo = new THREE.BoxGeometry(0.15, 0.15, 0.15);
    const mat = new THREE.MeshBasicMaterial({ color: '#ffbe6b', toneMapped: false });
    const mesh = new THREE.InstancedMesh(geo, mat, garland.length);
    const dummy = new THREE.Object3D();
    garland.forEach((p, i) => { dummy.position.copy(p); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  }, [garland]);

  const giftMeshes = useMemo(() => {
    return GIFT_DEFS.map((def, i) => {
      const texC = blockTextures.gift(def.base, def.rib, `gift${i}`);
      const tex = new THREE.CanvasTexture(texC);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.NearestFilter;
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: '#ffce8a', emissiveIntensity: 0 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(def.size, def.size * 0.82, def.size), mat);
      const gyv = heightAt(TREE_POS.x + def.pos[0], TREE_POS.z + def.pos[1]);
      mesh.position.set(def.pos[0], gyv + def.size * 0.41 + 0.02, def.pos[1]);
      mesh.rotation.y = i * 0.7;
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.userData.giftIndex = i;
      return mesh;
    });
  }, []);

  useEffect(() => {
    giftsRef.current = giftMeshes.map((mesh, i) => ({
      mesh,
      baseY: mesh.position.y,
      def: GIFT_DEFS[i],
      mat: mesh.material as THREE.MeshStandardMaterial,
    }));
  }, [giftMeshes]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerRef.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1,
        cx: e.clientX, cy: e.clientY,
      };
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.('button, a, input, [role="button"]')) return;
      if (hoveredRef.current) {
        const g = giftsRef.current.find((x) => x.def.name === hoveredRef.current);
        if (g) onGiftClick({ name: g.def.name, sub: g.def.sub });
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [onGiftClick]);

  const { raycaster, ndc } = useMemo(() => ({ raycaster: new THREE.Raycaster(), ndc: new THREE.Vector2() }), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime;
    // ornaments twinkle (very gentle)
    if (!frozen && ornamentMesh.instanceColor) {
      for (let i = 0; i < ornaments.length; i++) {
        const o = ornaments[i];
        const k = 0.78 + 0.3 * Math.sin(t * 1.25 + o.phase);
        tmpColor.copy(o.base).multiplyScalar(k);
        ornamentMesh.setColorAt(i, tmpColor);
      }
      ornamentMesh.instanceColor.needsUpdate = true;
      (garlandMesh.material as THREE.MeshBasicMaterial).color.set('#ffbe6b').multiplyScalar(0.85 + 0.18 * Math.sin(t * 0.9));
    }
    // star pulse — slow breathing, never flashing
    if (starRef.current) {
      const s = 1 + Math.sin(t * 0.8) * 0.05;
      starRef.current.scale.setScalar(s);
      starRef.current.rotation.y = t * 0.12;
    }
    if (starGlow.current) {
      const s = 3.4 + Math.sin(t * 0.8) * 0.35;
      starGlow.current.scale.set(s, s, 1);
    }
    // gift hover raycast
    const p = pointerRef.current;
    let hitName: string | null = null;
    if (p) {
      ndc.set(p.x, p.y);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(giftMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.giftIndex as number;
        hitName = GIFT_DEFS[idx].name;
        if (hoveredRef.current !== hitName) {
          hoveredRef.current = hitName;
          onGiftHover({ name: hitName, sub: GIFT_DEFS[idx].sub }, p.cx, p.cy);
          document.body.style.cursor = 'pointer';
        } else if (hoveredRef.current) {
          onGiftHover({ name: hitName, sub: GIFT_DEFS[idx].sub }, p.cx, p.cy);
        }
      }
    }
    if (!hitName && hoveredRef.current) {
      hoveredRef.current = null;
      onGiftHover(null, 0, 0);
      document.body.style.cursor = '';
    }
    // gift lift + glow
    giftsRef.current.forEach((g) => {
      const active = g.def.name === hoveredRef.current;
      const targetY = g.baseY + (active ? 0.22 : 0);
      g.mesh.position.y = THREE.MathUtils.damp(g.mesh.position.y, targetY, 10, 1 / 60);
      g.mat.emissiveIntensity = THREE.MathUtils.damp(g.mat.emissiveIntensity, active ? 0.42 : 0, 10, 1 / 60);
    });
  });

  return (
    <group position={[TREE_POS.x, gy, TREE_POS.z]}>
      {/* trunk */}
      <mesh material={mats.log} position={[0, 1.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.3, 3.2, 1.3]} />
      </mesh>
      {/* tiers */}
      {tiers.map((t, i) => (
        <mesh key={i} material={mats.spruce} position={[0, t.y, 0]} castShadow receiveShadow>
          <boxGeometry args={[t.s, 1.7, t.s]} />
        </mesh>
      ))}
      {/* snow caps on tier tops */}
      {tiers.map((t, i) => {
        const half = t.s / 2;
        return (
          <group key={`cap${i}`}>
            {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], j) => (
              <mesh key={j} material={mats.snow} position={[sx * (half - 0.55), t.y + 0.92, sz * (half - 0.55)]} castShadow>
                <boxGeometry args={[1.5, 0.3, 1.5]} />
              </mesh>
            ))}
          </group>
        );
      })}
      <primitive object={ornamentMesh} />
      <primitive object={garlandMesh} />
      {/* star */}
      <mesh ref={starRef} position={[0, 13.4, 0]}>
        <octahedronGeometry args={[0.62, 0]} />
        <meshBasicMaterial color="#ffd977" toneMapped={false} />
      </mesh>
      <primitive object={useMemo(() => glowSprite('#ffcf7a', 3.4, 0.5), [])} position={[0, 13.4, 0]} ref={starGlow as never} />
      {/* warm light from the tree */}
      <pointLight position={[0, 8, 0]} color="#ffb45e" intensity={55} distance={34} decay={1.85} />
      {/* gifts */}
      {giftMeshes.map((m, i) => <primitive key={i} object={m} />)}
    </group>
  );
}

/* ---------------- snowman ---------------- */

function Snowman({ x, z, mats }: { x: number; z: number; mats: Mats }) {
  const gy = heightAt(x, z);
  return (
    <group position={[x, gy, z]} rotation={[0, 0.7, 0]}>
      <mesh material={mats.snow} position={[0, 0.85, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.95, 20, 16]} />
      </mesh>
      <mesh material={mats.snow} position={[0, 2.25, 0]} castShadow>
        <sphereGeometry args={[0.68, 20, 16]} />
      </mesh>
      <mesh material={mats.snow} position={[0, 3.35, 0]} castShadow>
        <sphereGeometry args={[0.48, 20, 16]} />
      </mesh>
      {/* scarf */}
      <mesh material={mats.burgundy} position={[0, 2.92, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.5, 0.13, 8, 20]} />
      </mesh>
      <mesh material={mats.burgundy} position={[0.42, 2.55, 0.3]} rotation={[0, 0, 0.25]}>
        <boxGeometry args={[0.22, 0.7, 0.1]} />
      </mesh>
      {/* carrot nose */}
      <mesh position={[0, 3.32, 0.62]} rotation={[Math.PI / 2.25, 0, 0]}>
        <coneGeometry args={[0.11, 0.55, 8]} />
        <meshStandardMaterial color="#e06a1e" roughness={0.7} />
      </mesh>
      {/* coal eyes + buttons */}
      {[[-0.16, 3.5, 0.42], [0.16, 3.5, 0.42]].map(([ex, ey, ez], i) => (
        <mesh key={i} position={[ex, ey, ez]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color="#14181f" roughness={0.4} />
        </mesh>
      ))}
      {/* twig arms */}
      {[1, -1].map((s) => (
        <mesh key={s} material={mats.trunkDark} position={[s * 0.95, 2.55, 0]} rotation={[0, 0, s * -0.85]} castShadow>
          <cylinderGeometry args={[0.045, 0.06, 1.5, 6]} />
        </mesh>
      ))}
      {/* top hat */}
      <mesh material={mats.trunkDark} position={[0.08, 3.95, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.36, 0.55, 12]} />
      </mesh>
      <mesh material={mats.trunkDark} position={[0.08, 3.7, 0]}>
        <cylinderGeometry args={[0.56, 0.56, 0.07, 16]} />
      </mesh>
    </group>
  );
}

/* ---------------- forest (instanced pines) ---------------- */

interface TreeInstance { x: number; z: number; y: number; s: number; rot: number; phase: number; }

function Forest({ mats, quality, frozen }: { mats: Mats; quality: QualityTier; frozen: boolean }) {
  const target = quality === 'high' ? 430 : quality === 'medium' ? 300 : 170;
  const data = useMemo<TreeInstance[]>(() => {
    const out: TreeInstance[] = [];
    let seed = 123456;
    const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    let guard = 0;
    while (out.length < target && guard++ < target * 30) {
      const x = -100 + rnd() * 200;
      const z = -80 + rnd() * 125;
      if (Math.abs(x) < 39 && z > -37 && z < 21) continue; // village clearing
      if (Math.hypot(x - TREE_POS.x, z - TREE_POS.z) < 17) continue;
      if (Math.hypot(x - LAKE_POS.x, z - LAKE_POS.z) < 14) continue;
      if (Math.hypot(x + 42, z + 58) < 15) continue; // castle hill
      out.push({ x, z, y: heightAt(x, z), s: 0.85 + rnd() * 0.75, rot: rnd() * Math.PI * 2, phase: rnd() * Math.PI * 2 });
    }
    return out;
  }, [target]);

  const meshes = useMemo(() => {
    const trunk = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 1.7, 0.55), mats.log, data.length);
    const fol1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.0, 3.6, 7), mats.spruce, data.length);
    const fol2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.4, 2.8, 7), mats.spruce, data.length);
    const tip = new THREE.InstancedMesh(new THREE.ConeGeometry(0.6, 1.0, 7), mats.snow, data.length);
    [trunk, fol1, fol2, tip].forEach((m) => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; });
    return { trunk, fol1, fol2, tip };
  }, [data, mats]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    data.forEach((tr, i) => {
      const sway = frozen || quality === 'low' ? 0 : Math.sin(t * 0.9 + tr.phase) * 0.016;
      dummy.rotation.set(0, tr.rot, sway);
      dummy.position.set(tr.x, tr.y + 0.85 * tr.s, tr.z);
      dummy.scale.setScalar(tr.s);
      dummy.updateMatrix();
      meshes.trunk.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tr.x, tr.y + (1.5 + 1.7) * tr.s, tr.z);
      dummy.updateMatrix();
      meshes.fol1.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tr.x, tr.y + (3.1 + 1.3) * tr.s, tr.z);
      dummy.updateMatrix();
      meshes.fol2.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tr.x, tr.y + 5.35 * tr.s, tr.z);
      dummy.updateMatrix();
      meshes.tip.setMatrixAt(i, dummy.matrix);
    });
    meshes.trunk.instanceMatrix.needsUpdate = true;
    meshes.fol1.instanceMatrix.needsUpdate = true;
    meshes.fol2.instanceMatrix.needsUpdate = true;
    meshes.tip.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <primitive object={meshes.trunk} />
      <primitive object={meshes.fol1} />
      <primitive object={meshes.fol2} />
      <primitive object={meshes.tip} />
    </group>
  );
}

/* ---------------- castle & peaks ---------------- */

function Castle({ mats }: { mats: Mats }) {
  const x = -42, z = -58;
  const gy = heightAt(x, z);
  return (
    <group position={[x, gy, z]} rotation={[0, 0.35, 0]}>
      <mesh material={mats.stone} position={[0, 4.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[11, 9, 8]} />
      </mesh>
      {[[-5.5, -4], [5.5, -4], [-5.5, 4], [5.5, 4]].map(([tx, tz], i) => (
        <group key={i} position={[tx, 0, tz]}>
          <mesh material={mats.stone} position={[0, 6.5, 0]} castShadow>
            <boxGeometry args={[3, 13, 3]} />
          </mesh>
          <mesh material={mats.trunkDark} position={[0, 14.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[2.9, 3.4, 4]} />
          </mesh>
          <mesh material={mats.snow} position={[0, 15.9, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[1.5, 1.8, 4]} />
          </mesh>
        </group>
      ))}
      <mesh material={mats.snow} position={[0, 9.2, 0]}>
        <boxGeometry args={[11.4, 0.5, 8.4]} />
      </mesh>
      <mesh material={mats.trunkDark} position={[0, 1.8, 4.05]}>
        <boxGeometry args={[2.4, 3.6, 0.15]} />
      </mesh>
      {[-3.4, 3.4].map((wx, i) => (
        <mesh key={i} material={mats.windowMats[i % 3]} position={[wx, 6, 4.05]}>
          <boxGeometry args={[0.9, 1.3, 0.1]} />
        </mesh>
      ))}
      <mesh material={mats.stone} position={[10.5, 2, 2]} castShadow>
        <boxGeometry args={[10, 4, 1.4]} />
      </mesh>
      <mesh material={mats.snow} position={[10.5, 4.2, 2]}>
        <boxGeometry args={[10.3, 0.45, 1.7]} />
      </mesh>
    </group>
  );
}

function Peaks() {
  const rock = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5d748f', roughness: 1, flatShading: true }), []);
  const snowM = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8f1f9', roughness: 0.95, flatShading: true }), []);
  const peaks = [
    { x: -58, z: -88, r: 21, h: 30, rot: 0.4 },
    { x: 2, z: -98, r: 26, h: 36, rot: 1.1 },
    { x: 62, z: -84, r: 19, h: 27, rot: 2.2 },
  ];
  return (
    <group>
      {peaks.map((p, i) => {
        const baseY = heightAt(p.x, p.z) - 4;
        return (
          <group key={i} position={[p.x, baseY, p.z]} rotation={[0, p.rot, 0]}>
            <mesh material={rock} position={[0, p.h * 0.32, 0]}>
              <coneGeometry args={[p.r, p.h * 0.68, 7]} />
            </mesh>
            <mesh material={snowM} position={[0, p.h * 0.78, 0]}>
              <coneGeometry args={[p.r * 0.52, p.h * 0.45, 7]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/* ---------------- frozen lake ---------------- */

function Lake({ mats }: { mats: Mats }) {
  const y = heightAt(LAKE_POS.x, LAKE_POS.z) + 0.55;
  const glowA = useMemo(() => glowSprite('#ffb45e', 7, 0.1), []);
  const glowB = useMemo(() => glowSprite('#a8dcff', 9, 0.07), []);
  return (
    <group position={[LAKE_POS.x, y, LAKE_POS.z]}>
      <mesh material={mats.ice} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[LAKE_POS.r, 44]} />
      </mesh>
      <mesh material={mats.snow} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[LAKE_POS.r - 0.4, LAKE_POS.r + 1.1, 44]} />
      </mesh>
      <primitive object={glowA} position={[-5, 0.4, -3]} scale={[1.6, 0.5, 1]} />
      <primitive object={glowB} position={[3, 0.4, 4]} scale={[1.8, 0.55, 1]} />
    </group>
  );
}

/* ---------------- sleigh across the far sky ---------------- */

function Sleigh() {
  const ref = useRef<THREE.Group>(null);
  const glow = useMemo(() => glowSprite('#ffb45e', 3.2, 0.55), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const cycle = (t * 0.038) % 1.5;
    if (!ref.current) return;
    if (cycle > 1) { ref.current.visible = false; return; }
    ref.current.visible = true;
    ref.current.position.set(-115 + cycle * 230, 27 + Math.sin(cycle * 22) * 1.1, -78);
    ref.current.position.y += Math.sin(t * 1.7) * 0.25;
  });
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#232f43', roughness: 0.9 }), []);
  return (
    <group ref={ref}>
      {/* sleigh */}
      <mesh material={dark} position={[0, 0, 0]}>
        <boxGeometry args={[3.4, 1.1, 1.5]} />
      </mesh>
      <mesh material={dark} position={[-1.9, -0.5, 0]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={[1.4, 0.9, 1.3]} />
      </mesh>
      <mesh position={[-0.9, 0.95, 0]} rotation={[0, 0, 0.3]}>
        <sphereGeometry args={[0.85, 12, 10]} />
        <meshStandardMaterial color="#8e2f45" roughness={0.95} />
      </mesh>
      {/* two reindeer silhouettes */}
      {[2.9, 5.1].map((dx, i) => (
        <group key={i} position={[dx, -0.15, i === 0 ? -0.25 : 0.3]}>
          <mesh material={dark}>
            <boxGeometry args={[1.7, 0.85, 0.6]} />
          </mesh>
          <mesh material={dark} position={[1.05, 0.55, 0]} rotation={[0, 0, -0.6]}>
            <boxGeometry args={[0.5, 1.1, 0.45]} />
          </mesh>
          <mesh material={dark} position={[1.35, 1.05, 0]}>
            <boxGeometry args={[0.7, 0.45, 0.4]} />
          </mesh>
          {[0.35, -0.35].map((dz, j) => (
            <mesh key={j} material={dark} position={[1.3, 1.65, dz]} rotation={[dz * 2.2, 0, -0.4]}>
              <boxGeometry args={[0.08, 0.7, 0.08]} />
            </mesh>
          ))}
        </group>
      ))}
      <primitive object={glow} position={[-1.9, 0.6, 0]} />
    </group>
  );
}

/* ---------------- camera rig ---------------- */

export const CHAPTERS = [
  { pos: new THREE.Vector3(-2, 6.4, 33), tgt: new THREE.Vector3(7, 7.2, -8) },      // 0 hero
  { pos: new THREE.Vector3(0.5, 4.4, 12.5), tgt: new THREE.Vector3(6, 8.6, -6) },    // 1 spawn / tree
  { pos: new THREE.Vector3(-15, 8.5, 24), tgt: new THREE.Vector3(-4, 4.5, -12) },   // 2 game modes
  { pos: new THREE.Vector3(11, 7.5, 19), tgt: new THREE.Vector3(2, 3.5, -14) },     // 3 inventory
  { pos: new THREE.Vector3(0, 15, 50), tgt: new THREE.Vector3(0, 7, -26) },         // 4 world panorama
  { pos: new THREE.Vector3(-9, 4.8, 13), tgt: new THREE.Vector3(-3, 4, -12) },      // 5 community / market
  { pos: new THREE.Vector3(15, 5.5, 15), tgt: new THREE.Vector3(9, 5.5, -8) },      // 6 store
  { pos: new THREE.Vector3(-1, 9.5, 43), tgt: new THREE.Vector3(3, 8, -14) },       // 7 final
];

function CameraRig({ chapter, reduced }: { chapter: number; reduced: boolean }) {
  const { camera } = useThree();
  const state = useRef({
    introT: reduced ? 1 : 0,
    introDone: reduced,
    curPos: new THREE.Vector3(0, 30, 88),
    curTgt: new THREE.Vector3(0, 4, -20),
    pointer: { x: 0, y: 0 },
    mPos: new THREE.Vector3(),
    mTgt: new THREE.Vector3(),
  });
  const curve = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 30, 88),
    new THREE.Vector3(-9, 17, 62),
    new THREE.Vector3(-5, 9.5, 44),
    CHAPTERS[0].pos.clone(),
  ]), []);

  useEffect(() => {
    if (reduced) {
      state.current.introDone = true;
      state.current.introT = 1;
    }
  }, [reduced]);

  useEffect(() => {
    if (chapter > 0) state.current.introDone = true;
  }, [chapter]);

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      state.current.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      state.current.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const skip = () => { state.current.introT = 1; state.current.introDone = true; };
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('wheel', skip, { passive: true });
    window.addEventListener('touchmove', skip, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchmove', skip);
    };
  }, []);

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = clock.elapsedTime;
    const s = state.current;
    const ch = CHAPTERS[Math.min(chapter, CHAPTERS.length - 1)];

    if (reduced) {
      camera.position.copy(ch.pos);
      camera.lookAt(ch.tgt);
      return;
    }

    if (!s.introDone) {
      s.introT = Math.min(1, s.introT + dt / 5.4);
      const e = s.introT < 0.5 ? 2 * s.introT * s.introT : 1 - Math.pow(-2 * s.introT + 2, 2) / 2;
      curve.getPoint(e, s.mPos);
      s.mTgt.lerpVectors(new THREE.Vector3(0, 4, -20), CHAPTERS[0].tgt, e);
      camera.position.copy(s.mPos);
      camera.lookAt(s.mTgt);
      s.curPos.copy(s.mPos); s.curTgt.copy(s.mTgt);
      if (s.introT >= 1) s.introDone = true;
      return;
    }

    // idle drift — slow, calm, never shaking
    const idleAmp = chapter === 0 || chapter === 7 ? 1 : 0.4;
    const idleX = Math.sin(t * 0.1) * 0.9 * idleAmp;
    const idleY = Math.sin(t * 0.073 + 1.7) * 0.35 * idleAmp;
    // mouse parallax — only a whisper, only on some chapters
    const par = chapter === 0 || chapter === 7 ? 1 : 0.35;
    const px = s.pointer.x * 1.1 * par;
    const py = -s.pointer.y * 0.55 * par;

    s.mPos.set(ch.pos.x + idleX + px, ch.pos.y + idleY + py, ch.pos.z);
    s.mTgt.set(ch.tgt.x + px * 0.6, ch.tgt.y + py * 0.5, ch.tgt.z);

    const lambda = 1.5;
    s.curPos.x = THREE.MathUtils.damp(s.curPos.x, s.mPos.x, lambda, dt);
    s.curPos.y = THREE.MathUtils.damp(s.curPos.y, s.mPos.y, lambda, dt);
    s.curPos.z = THREE.MathUtils.damp(s.curPos.z, s.mPos.z, lambda, dt);
    s.curTgt.x = THREE.MathUtils.damp(s.curTgt.x, s.mTgt.x, lambda, dt);
    s.curTgt.y = THREE.MathUtils.damp(s.curTgt.y, s.mTgt.y, lambda, dt);
    s.curTgt.z = THREE.MathUtils.damp(s.curTgt.z, s.mTgt.z, lambda, dt);

    camera.position.copy(s.curPos);
    camera.lookAt(s.curTgt);
  });
  return null;
}

/* ---------------- window flicker ---------------- */

function WindowFlicker({ mats, frozen }: { mats: Mats; frozen: boolean }) {
  useFrame(({ clock }) => {
    if (frozen) return;
    const t = clock.elapsedTime;
    mats.windowMats.forEach((m, i) => {
      m.emissiveIntensity = 2.05 + Math.sin(t * 6.3 + i * 2.1) * 0.14 + Math.sin(t * 13.7 + i * 5.0) * 0.1;
    });
  });
  return null;
}

/* ---------------- scene root ---------------- */

function Scene({ chapter, reduced, quality, onGiftHover, onGiftClick }: {
  chapter: number;
  reduced: boolean;
  quality: QualityTier;
  onGiftHover: (g: GiftHover | null, x: number, y: number) => void;
  onGiftClick: (g: GiftHover) => void;
}) {
  const mats = useMemo(buildMaterials, []);
  const frozen = reduced;
  const smokeOrigins = useMemo(() => HOUSES.map(chimneyWorld), []);
  const shadows = quality !== 'low';

  return (
    <>
      <color attach="background" args={['#0a1626']} />
      <fogExp2 attach="fog" args={['#0d1d33', 0.0042]} />

      {/* lighting: cool moonlight vs warm village */}
      <hemisphereLight args={['#7fa8d8', '#24344c', 0.55]} />
      <ambientLight intensity={0.32} color="#33486b" />
      <directionalLight
        position={[-34, 46, 24]}
        intensity={1.25}
        color="#b9d6ff"
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-4, 4, 4]} color="#ffb45e" intensity={16} distance={20} decay={1.9} />

      <Stars />
      <Moon />
      <Aurora reduced={reduced} />
      <Terrain mats={mats} />
      <Lake mats={mats} />
      <Peaks />
      <Castle mats={mats} />
      {HOUSES.map((h, i) => <House key={i} cfg={h} mats={mats} />)}
      <Stall x={-4} z={-13} rot={0.5} mats={mats} roofKey="A" />
      <Stall x={16} z={-12} rot={-0.55} mats={mats} roofKey="B" />
      <Stall x={-5} z={3} rot={1.15} mats={mats} roofKey="B" />
      <Stall x={17} z={3} rot={-1.5} mats={mats} roofKey="A" />
      <Lantern x={-1.5} z={2.5} mats={mats} withLight />
      <Lantern x={13.5} z={1.5} mats={mats} />
      <Lantern x={6} z={6.5} mats={mats} />
      <Lantern x={-4.5} z={-9} mats={mats} />
      <Lantern x={15.5} z={-7.5} mats={mats} />
      <Lantern x={2} z={-12.5} mats={mats} />
      <Lantern x={13} z={7.5} mats={mats} />
      <Snowman x={-1.5} z={-0.5} mats={mats} />
      <GreatTree mats={mats} onGiftHover={onGiftHover} onGiftClick={onGiftClick} frozen={frozen} />
      <Forest mats={mats} quality={quality} frozen={frozen} />
      <Smoke origins={smokeOrigins} frozen={frozen} />
      <Snowfall quality={quality} frozen={frozen} />
      <Sleigh />
      <WindowFlicker mats={mats} frozen={frozen} />
      <CameraRig chapter={chapter} reduced={reduced} />
    </>
  );
}

export interface WinterCanvasProps {
  chapter: number;
  reduced: boolean;
  quality: QualityTier;
  paused: boolean;
  onGiftHover: (g: GiftHover | null, x: number, y: number) => void;
  onGiftClick: (g: GiftHover) => void;
}

export default function WinterCanvas({ chapter, reduced, quality, paused, onGiftHover, onGiftClick }: WinterCanvasProps) {
  const dpr: [number, number] = reduced ? [1, 1.25] : quality === 'high' ? [1, 1.75] : quality === 'medium' ? [1, 1.35] : [1, 1];
  return (
    <Canvas
      shadows={quality !== 'low'}
      dpr={dpr}
      frameloop={paused ? 'never' : reduced ? 'demand' : 'always'}
      style={{ touchAction: 'pan-y' }}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      camera={{ fov: 55, near: 0.1, far: 520, position: [0, 30, 88] }}
      performance={{ min: 0.5 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.12;
      }}
    >
      <Scene chapter={chapter} reduced={reduced} quality={quality} onGiftHover={onGiftHover} onGiftClick={onGiftClick} />
    </Canvas>
  );
}
