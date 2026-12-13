/**
 * Bake every node's full world matrix into its vertices and reset node
 * transforms to identity, keeping the node hierarchy (and names) intact.
 *
 * Why: the SketchUp → Collada → Sketchfab export uses node matrices with
 * SHEAR (e.g. tyre tread blocks). glTF loaders (Three.js GLTFLoader,
 * gltf-transform) decompose matrices into translation/rotation/scale, which
 * silently drops shear, so those parts render in the wrong place. Baking the
 * raw matrices here fixes that once, offline.
 *
 * Usage: npx tsx scripts/bake-model.ts <in.glb> <out.glb>
 */
import { readFileSync, writeFileSync } from 'node:fs';

type M4 = number[]; // column-major
const I: M4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a: M4, b: M4): M4 {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
function trs(n: any): M4 {
  if (n.matrix) return n.matrix.slice();
  const [tx, ty, tz] = n.translation ?? [0, 0, 0];
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = n.scale ?? [1, 1, 1];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}
function det3(m: M4) {
  return m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2]) + m[8] * (m[1] * m[6] - m[5] * m[2]);
}
/** inverse-transpose of upper 3x3, returned as 9 (row-major) */
function normalMat(m: M4): number[] {
  const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10];
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const D = -(b * i - c * h), E = a * i - c * g, F = -(a * h - b * g);
  const G = b * f - c * e, H = -(a * f - c * d), K = a * e - b * d;
  const det = a * A + b * B + c * C || 1;
  // inverse = adj^T / det ; inverse-transpose = cofactor / det
  return [A / det, B / det, C / det, D / det, E / det, F / det, G / det, H / det, K / det];
}

const [inp, out] = process.argv.slice(2);
const buf = readFileSync(inp);
const jsonLen = buf.readUInt32LE(12);
const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
const binStart = 20 + jsonLen + 8;
const binLen = buf.readUInt32LE(20 + jsonLen);
const bin = buf.subarray(binStart, binStart + binLen);
const extra: Buffer[] = [];
let extraLen = binLen + ((4 - (binLen % 4)) % 4);
const pad0 = Buffer.alloc(extraLen - binLen);
extra.push(pad0);

const COMP: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
function readVec3(accIdx: number): Float32Array {
  const a = json.accessors[accIdx];
  const bv = json.bufferViews[a.bufferView];
  const stride = bv.byteStride ?? 12;
  const base = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const outArr = new Float32Array(a.count * 3);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < 3; c++) outArr[k * 3 + c] = bin.readFloatLE(base + k * stride + c * 4);
  return outArr;
}
function readIndices(accIdx: number): Uint32Array {
  const a = json.accessors[accIdx];
  const bv = json.bufferViews[a.bufferView];
  const size = COMP[a.componentType];
  const stride = bv.byteStride ?? size;
  const base = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const o = new Uint32Array(a.count);
  for (let k = 0; k < a.count; k++) {
    const off = base + k * stride;
    o[k] = size === 1 ? bin.readUInt8(off) : size === 2 ? bin.readUInt16LE(off) : bin.readUInt32LE(off);
  }
  return o;
}
function append(data: Buffer, target?: number): number {
  const bvIdx = json.bufferViews.length;
  json.bufferViews.push({ buffer: 0, byteOffset: extraLen, byteLength: data.length, ...(target ? { target } : {}) });
  extra.push(data);
  extraLen += data.length;
  const p = (4 - (data.length % 4)) % 4;
  if (p) { extra.push(Buffer.alloc(p)); extraLen += p; }
  return bvIdx;
}
function addVec3Accessor(arr: Float32Array): number {
  const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
  const bv = append(Buffer.from(b), 34962);
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < arr.length; k += 3) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], arr[k + c]); mx[c] = Math.max(mx[c], arr[k + c]); }
  json.accessors.push({ bufferView: bv, componentType: 5126, count: arr.length / 3, type: 'VEC3', min: mn, max: mx });
  return json.accessors.length - 1;
}
function addIndexAccessor(arr: Uint32Array): number {
  const bv = append(Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), 34963);
  json.accessors.push({ bufferView: bv, componentType: 5125, count: arr.length, type: 'SCALAR' });
  return json.accessors.length - 1;
}

let baked = 0, flipped = 0, sheared = 0;
const meshUse = new Map<number, number>();
function walk(ni: number, parent: M4) {
  const n = json.nodes[ni];
  const local = trs(n);
  const world = mul(parent, local);
  // detect shear: columns of 3x3 not orthogonal
  const c0 = [local[0], local[1], local[2]], c1 = [local[4], local[5], local[6]], c2 = [local[8], local[9], local[10]];
  const dp = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const nrm = (u: number[]) => Math.hypot(u[0], u[1], u[2]) || 1;
  if (Math.abs(dp(c0, c1)) / (nrm(c0) * nrm(c1)) > 1e-3 || Math.abs(dp(c1, c2)) / (nrm(c1) * nrm(c2)) > 1e-3 || Math.abs(dp(c0, c2)) / (nrm(c0) * nrm(c2)) > 1e-3) sheared++;
  delete n.matrix; delete n.translation; delete n.rotation; delete n.scale;
  if (n.mesh !== undefined) {
    // clone mesh if used by more than one node
    const used = meshUse.get(n.mesh) ?? 0;
    meshUse.set(n.mesh, used + 1);
    if (used > 0) {
      json.meshes.push(JSON.parse(JSON.stringify(json.meshes[n.mesh])));
      n.mesh = json.meshes.length - 1;
    }
    const nm = normalMat(world);
    const flip = det3(world) < 0;
    for (const p of json.meshes[n.mesh].primitives) {
      const P = readVec3(p.attributes.POSITION);
      for (let k = 0; k < P.length; k += 3) {
        const x = P[k], y = P[k + 1], z = P[k + 2];
        P[k] = world[0] * x + world[4] * y + world[8] * z + world[12];
        P[k + 1] = world[1] * x + world[5] * y + world[9] * z + world[13];
        P[k + 2] = world[2] * x + world[6] * y + world[10] * z + world[14];
      }
      p.attributes.POSITION = addVec3Accessor(P);
      if (p.attributes.NORMAL !== undefined) {
        const N = readVec3(p.attributes.NORMAL);
        for (let k = 0; k < N.length; k += 3) {
          const x = N[k], y = N[k + 1], z = N[k + 2];
          let a = nm[0] * x + nm[1] * y + nm[2] * z, b = nm[3] * x + nm[4] * y + nm[5] * z, c = nm[6] * x + nm[7] * y + nm[8] * z;
          const l = Math.hypot(a, b, c) || 1;
          a /= l; b /= l; c /= l;
          N[k] = a; N[k + 1] = b; N[k + 2] = c;
        }
        p.attributes.NORMAL = addVec3Accessor(N);
      }
      delete p.attributes.TANGENT;
      if (flip && (p.mode ?? 4) === 4) {
        let idx: Uint32Array;
        if (p.indices !== undefined) idx = readIndices(p.indices);
        else { idx = new Uint32Array(json.accessors[p.attributes.POSITION].count); idx.forEach((_, k) => (idx[k] = k)); }
        for (let k = 0; k + 2 < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
        p.indices = addIndexAccessor(idx);
        flipped++;
      }
      baked++;
    }
  }
  for (const c of n.children ?? []) walk(c, world);
}
for (const r of json.scenes[json.scene ?? 0].nodes) walk(r, I);

const newBin = Buffer.concat([bin, ...extra]);
json.buffers[0].byteLength = newBin.length;
let js = Buffer.from(JSON.stringify(json), 'utf8');
const jp = (4 - (js.length % 4)) % 4;
js = Buffer.concat([js, Buffer.alloc(jp, 0x20)]);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4);
const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8); bh.writeUInt32LE(newBin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
const total = 12 + 8 + js.length + 8 + newBin.length;
header.writeUInt32LE(total, 8);
writeFileSync(out, Buffer.concat([header, jh, js, bh, newBin]));
console.log(`baked ${baked} primitives (${flipped} mirrored → winding flipped, ${sheared} sheared node matrices fixed) → ${out}`);
