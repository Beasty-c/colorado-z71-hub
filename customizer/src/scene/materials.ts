/**
 * Finish materials, wrap/decal shader injection, blackout, mapper tints and
 * zebra overrides. Materials are cached by a config key and shared.
 */
import * as THREE from 'three';
import type { Finish, PaintSpec, WrapLayer } from '../store/types';
import { slotColor, type SlotOrNone } from './slots';

// ---------- procedural textures
let noiseFine: THREE.DataTexture | null = null;
let noiseCoarse: THREE.DataTexture | null = null;
let brushed: THREE.DataTexture | null = null;

function normalNoise(size: number, amp: number, blur: number): THREE.DataTexture {
  const h = new Float32Array(size * size);
  for (let i = 0; i < h.length; i++) h[i] = Math.random();
  for (let b = 0; b < blur; b++) {
    const c = h.slice();
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        let s = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += c[((y + dy + size) % size) * size + ((x + dx + size) % size)];
        h[y * size + x] = s / 9;
      }
  }
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const dx = (h[y * size + ((x + 1) % size)] - h[y * size + ((x - 1 + size) % size)]) * amp;
      const dy = (h[((y + 1) % size) * size + x] - h[((y - 1 + size) % size) * size + x]) * amp;
      const l = Math.hypot(dx, dy, 1);
      data[i * 4] = ((-dx / l) * 0.5 + 0.5) * 255;
      data[i * 4 + 1] = ((-dy / l) * 0.5 + 0.5) * 255;
      data[i * 4 + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      data[i * 4 + 3] = 255;
    }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

function brushedTex(): THREE.DataTexture {
  const w = 256, hgt = 256;
  const row = new Float32Array(hgt);
  for (let i = 0; i < hgt; i++) row[i] = Math.random();
  const data = new Uint8Array(w * hgt * 4);
  for (let y = 0; y < hgt; y++) {
    const d = (row[(y + 1) % hgt] - row[(y - 1 + hgt) % hgt]) * 0.6;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      data[i] = 128;
      data[i + 1] = (0.5 - d * 0.5) * 255;
      data[i + 2] = 240;
      data[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, w, hgt, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

function tex(kind: 'fine' | 'coarse' | 'brushed'): THREE.Texture {
  if (kind === 'fine') return (noiseFine ??= normalNoise(256, 6, 0));
  if (kind === 'coarse') return (noiseCoarse ??= normalNoise(256, 9, 2));
  return (brushed ??= brushedTex());
}

// ---------- finish materials
export function finishParams(f: Finish, color: string): THREE.MeshPhysicalMaterialParameters {
  const c = new THREE.Color(color);
  switch (f) {
    case 'gloss':
      return { color: c, roughness: 0.18, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03 };
    case 'satin':
      return { color: c, roughness: 0.45, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.35 };
    case 'matte':
      return { color: c, roughness: 0.92, metalness: 0, clearcoat: 0 };
    case 'metallic':
      return { color: c, roughness: 0.32, metalness: 0.75, clearcoat: 1, clearcoatRoughness: 0.05, normalMap: tex('fine'), normalScale: new THREE.Vector2(0.12, 0.12) };
    case 'bedliner':
      return { color: c.clone().multiplyScalar(0.55), roughness: 1, metalness: 0, normalMap: tex('coarse'), normalScale: new THREE.Vector2(1.4, 1.4) };
    case 'brushed':
      return { color: new THREE.Color('#c9ccd1').lerp(c, 0.15), roughness: 0.3, metalness: 1, normalMap: tex('brushed'), normalScale: new THREE.Vector2(0.5, 0.5), anisotropy: 0.8 };
    case 'chrome':
      return { color: new THREE.Color('#f2f4f7'), roughness: 0.03, metalness: 1 };
    case 'primer':
      return { color: c, roughness: 0.75, metalness: 0, sheen: 0.3, sheenRoughness: 0.8 };
  }
}

const cache = new Map<string, THREE.Material>();
const wrapTextures = new Map<string, THREE.Texture>();

function wrapTexture(src: string): THREE.Texture {
  let t = wrapTextures.get(src);
  if (t) return t;
  if (src.startsWith('preset:')) {
    t = new THREE.CanvasTexture(presetCanvas(src.slice(7)));
  } else {
    t = new THREE.TextureLoader().load(src);
  }
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  wrapTextures.set(src, t);
  return t;
}

/** Built-in graphics. Colours are encoded in the id: preset:stripes:#ffffff */
function presetCanvas(id: string): HTMLCanvasElement {
  const [kind, color = '#ffffff', color2 = '#111111'] = id.split(':');
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 512, 512);
  if (kind === 'stripes') {
    // twin racing stripes across U (lateral), uniform along V
    g.fillStyle = color;
    g.fillRect(256 - 70, 0, 50, 512);
    g.fillRect(256 + 20, 0, 50, 512);
  } else if (kind === 'twotone') {
    g.fillStyle = color;
    g.fillRect(0, 256, 512, 256);
    g.fillStyle = color2;
    g.fillRect(0, 248, 512, 8);
  } else if (kind === 'hockey') {
    // long side spear running forward, kick-up at the rear (low U = rear on both sides)
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(512, 300);
    g.lineTo(132, 300);
    g.quadraticCurveTo(82, 300, 66, 250);
    g.lineTo(52, 230);
    g.lineTo(18, 230);
    g.lineTo(34, 262);
    g.quadraticCurveTo(62, 340, 132, 340);
    g.lineTo(512, 340);
    g.fill();
  } else if (kind === 'topo') {
    g.strokeStyle = color;
    g.lineWidth = 3;
    for (let r = 20; r < 700; r += 26) {
      g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) {
        const rr = r + 18 * Math.sin(a * 3 + r * 0.05) + 10 * Math.cos(a * 5);
        const x = 180 + rr * Math.cos(a), y = 300 + rr * Math.sin(a) * 0.7;
        if (a === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  return c;
}

export const WRAP_PRESETS: { id: string; label: string; mapping: WrapLayer['mapping']; scale: number; tile: boolean; offsetX?: number; offsetY: number }[] = [
  { id: 'stripes', label: 'Twin racing stripes', mapping: 'top', scale: 1.0, tile: true, offsetY: 0 },
  { id: 'twotone', label: 'Two-tone (lower)', mapping: 'side', scale: 1.6, tile: true, offsetY: 0 },
  { id: 'hockey', label: 'Hockey-stick side graphic', mapping: 'side', scale: 4.0, tile: false, offsetX: 0.375, offsetY: -0.3125 },
  { id: 'topo', label: 'Topo-line camo', mapping: 'triplanar', scale: 1.5, tile: true, offsetY: 0 },
];

function injectWraps(mat: THREE.MeshPhysicalMaterial, wraps: WrapLayer[]) {
  const layers = wraps.slice(0, 4);
  mat.onBeforeCompile = (shader) => {
    layers.forEach((w, i) => {
      const rot = (w.rotation * Math.PI) / 180;
      shader.uniforms[`uWrap${i}`] = { value: wrapTexture(w.src) };
      shader.uniforms[`uWrapP${i}`] = { value: new THREE.Vector4(w.scale, w.offsetX, w.offsetY, rot) };
      shader.uniforms[`uWrapO${i}`] = { value: w.opacity };
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = position;\nvWNrm = normal;');
    let decl = 'varying vec3 vWPos;\nvarying vec3 vWNrm;\n';
    let body = '';
    layers.forEach((w, i) => {
      decl += `uniform sampler2D uWrap${i};\nuniform vec4 uWrapP${i};\nuniform float uWrapO${i};\n`;
      const sample = (uv: string) =>
        `wrapSample(uWrap${i}, ${uv}, uWrapP${i}, ${w.tile ? 'true' : 'false'})`;
      let stmt: string;
      switch (w.mapping) {
        case 'side':
          stmt = `vec4 t = ${sample('vec2(-vWPos.z, vWPos.y)')} * smoothstep(0.35, 0.6, abs(normalize(vWNrm).x));`;
          break;
        case 'top':
          stmt = `vec4 t = ${sample('vec2(vWPos.x, -vWPos.z)')} * smoothstep(0.35, 0.6, normalize(vWNrm).y);`;
          break;
        case 'front':
          stmt = `vec4 t = ${sample('vec2(vWNrm.z <= 0.0 ? vWPos.x : -vWPos.x, vWPos.y)')} * smoothstep(0.35, 0.6, abs(normalize(vWNrm).z));`;
          break;
        case 'uv':
          stmt = `vec4 t = vec4(0.0);\n#ifdef USE_UV\nt = ${sample('vUv * 4.0 - 2.0')};\n#endif`;
          break;
        default:
          stmt = `vec4 t = wrapTri(uWrap${i}, uWrapP${i}, ${w.tile ? 'true' : 'false'});`;
      }
      body += `{\n${stmt}\ndiffuseColor.rgb = mix(diffuseColor.rgb, t.rgb, t.a * uWrapO${i});\n}\n`;
    });
    const helpers = `
vec4 wrapSample(sampler2D tx, vec2 p, vec4 prm, bool tile) {
  float c = cos(prm.w), s = sin(prm.w);
  vec2 q = vec2(c * p.x - s * p.y, s * p.x + c * p.y) / max(prm.x, 1e-3) + vec2(0.5) + prm.yz;
  if (!tile && (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0)) return vec4(0.0);
  return texture2D(tx, fract(q));
}
vec4 wrapTri(sampler2D tx, vec4 prm, bool tile) {
  vec3 w = pow(abs(normalize(vWNrm)), vec3(4.0));
  w /= (w.x + w.y + w.z + 1e-5);
  return wrapSample(tx, vec2(vWPos.z, vWPos.y), prm, tile) * w.x
       + wrapSample(tx, vec2(vWPos.x, vWPos.z), prm, tile) * w.y
       + wrapSample(tx, vec2(vWPos.x, vWPos.y), prm, tile) * w.z;
}
`;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + decl + helpers)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + body);
  };
  mat.customProgramCacheKey = () => 'wrap:' + layers.map((w) => `${w.mapping}${w.tile}`).join('|');
}

/** Base colour of an existing material (used when wrapping without a paint override). */
function baseColorOf(m: THREE.Material | THREE.Material[]): string {
  const mm = (Array.isArray(m) ? m[0] : m) as THREE.MeshStandardMaterial;
  return mm?.color ? '#' + mm.color.getHexString() : '#9aa0a6';
}

export function paintMaterial(spec: PaintSpec, wraps: WrapLayer[] = []): THREE.Material {
  const key = `paint:${spec.finish}:${spec.color}:${JSON.stringify(wraps)}`;
  let m = cache.get(key);
  if (m) return m;
  const mat = new THREE.MeshPhysicalMaterial({ ...finishParams(spec.finish, spec.color), side: THREE.DoubleSide });
  mat.name = `finish_${spec.finish}`;
  if (wraps.length) injectWraps(mat, wraps);
  cache.set(key, mat);
  return mat;
}

export function wrapOnOriginal(orig: THREE.Material | THREE.Material[], wraps: WrapLayer[]): THREE.Material {
  return paintMaterial({ color: baseColorOf(orig), finish: 'gloss' }, wraps);
}

export function blackoutMaterial(style: 'gloss' | 'satin'): THREE.Material {
  return paintMaterial({ color: '#0b0b0c', finish: style });
}

export function mapperMaterial(slot: SlotOrNone): THREE.Material {
  const key = `mapper:${slot}`;
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: slotColor(slot), roughness: 0.7, side: THREE.DoubleSide });
    cache.set(key, m);
  }
  return m;
}

export function zebraMaterial(): THREE.Material {
  let m = cache.get('zebra');
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.02, side: THREE.DoubleSide });
    cache.set('zebra', m);
  }
  return m;
}

export const highlightMaterial = new THREE.MeshBasicMaterial({
  color: '#38bdf8',
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
  side: THREE.DoubleSide,
});

export const hoverMaterial = new THREE.MeshBasicMaterial({
  color: '#fbbf24',
  transparent: true,
  opacity: 0.3,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
  side: THREE.DoubleSide,
});

export const ghostMaterial = new THREE.MeshBasicMaterial({ color: '#7dd3fc', wireframe: true, transparent: true, opacity: 0.18, depthWrite: false });

/** Stripe environment for zebra curvature inspection. */
export function zebraEnvTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d')!;
  for (let y = 0; y < 512; y += 1) {
    const band = Math.floor(y / 21) % 2 === 0;
    g.fillStyle = band ? '#ffffff' : '#050505';
    g.fillRect(0, y, 1024, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
