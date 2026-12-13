import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { calibrate, truckMatrix, type BoxRec, type Vec3 } from './truckFrame';
import { autoTag, guessSlot, measureDims, type MeshRec, type TagDims } from './autoTag';
import { UNASSIGNED, type Slot, type SlotOrNone } from './slots';
import type { ModelData, NodeInfo, PartMesh } from './registry';

export interface SeedFile {
  model: string;
  signature: string;
  notes?: string[];
  partMap: Record<string, Slot>;
}

const v3 = (v: THREE.Vector3): Vec3 => [v.x, v.y, v.z];

/** Copy geometry, apply matrix, and fix winding if the matrix mirrors. */
function bakeGeometry(geom: THREE.BufferGeometry, m: THREE.Matrix4, isLine: boolean): THREE.BufferGeometry {
  const g = geom.clone();
  g.applyMatrix4(m);
  if (!isLine && m.determinant() < 0) {
    if (!g.index) {
      const n = g.getAttribute('position').count;
      const idx = new Uint32Array(n);
      for (let i = 0; i < n; i++) idx[i] = i;
      g.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    const ix = g.index!;
    for (let i = 0; i + 2 < ix.count; i += 3) {
      const b = ix.getX(i + 1);
      ix.setX(i + 1, ix.getX(i + 2));
      ix.setX(i + 2, b);
    }
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

export async function loadGLB(
  data: ArrayBuffer | string,
  name: string,
  seed?: SeedFile | null,
  manager?: THREE.LoadingManager,
): Promise<ModelData> {
  const loader = new GLTFLoader(manager);
  const gltf = await loader.parseAsync(data, '');
  const json = gltf.parser.json as { nodes?: unknown[]; meshes?: { primitives: unknown[] }[] };
  const nodeCount = json.nodes?.length ?? 0;
  const meshCount = json.meshes?.length ?? 0;
  const primCount = (json.meshes ?? []).reduce((s, m) => s + m.primitives.length, 0);
  const signature = `${nodeCount}:${meshCount}:${primCount}`;
  const scene = gltf.scene;
  scene.updateMatrixWorld(true);
  const assoc = gltf.parser.associations as Map<THREE.Object3D, { nodes?: number; meshes?: number; primitives?: number }>;

  // ---- keys
  const keyOf = new Map<THREE.Object3D, string>();
  let anon = 0;
  scene.traverse((o) => {
    const a = assoc.get(o);
    const isGeom = (o as THREE.Mesh).isMesh || (o as THREE.Line).isLine;
    if (isGeom) {
      const nodeIdx = a?.nodes ?? (o.parent ? assoc.get(o.parent)?.nodes : undefined);
      keyOf.set(o, nodeIdx !== undefined ? `n${nodeIdx}p${a?.primitives ?? 0}` : `x${anon++}`);
    } else if (a?.nodes !== undefined) keyOf.set(o, `n${a.nodes}`);
    else if (o !== scene) keyOf.set(o, `g${anon++}`);
  });

  // ---- model-space boxes for calibration
  const geoms: (THREE.Mesh | THREE.LineSegments)[] = [];
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh || (o as THREE.Line).isLine) geoms.push(o as THREE.Mesh);
  });
  const nodeBox = new Map<THREE.Object3D, BoxRec>();
  const total: BoxRec = { key: 'all', min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], verts: 0, depth: 0 };
  const depth = (o: THREE.Object3D) => {
    let d = 0;
    for (let p = o.parent; p; p = p.parent) d++;
    return d;
  };
  const tb = new THREE.Box3();
  const meshBoxes = new Map<THREE.Object3D, THREE.Box3>();
  for (const g of geoms) {
    if ((g as THREE.Line).isLine) continue;
    g.geometry.computeBoundingBox();
    tb.copy(g.geometry.boundingBox!).applyMatrix4(g.matrixWorld);
    meshBoxes.set(g, tb.clone());
    const verts = g.geometry.getAttribute('position').count;
    for (let o: THREE.Object3D | null = g; o && o !== scene; o = o.parent) {
      const b = nodeBox.get(o) ?? { key: keyOf.get(o) ?? '', min: [Infinity, Infinity, Infinity] as Vec3, max: [-Infinity, -Infinity, -Infinity] as Vec3, verts: 0, depth: depth(o) };
      for (let k = 0; k < 3; k++) {
        b.min[k] = Math.min(b.min[k], tb.min.getComponent(k));
        b.max[k] = Math.max(b.max[k], tb.max.getComponent(k));
      }
      b.verts += verts;
      nodeBox.set(o, b);
    }
    for (let k = 0; k < 3; k++) {
      total.min[k] = Math.min(total.min[k], tb.min.getComponent(k));
      total.max[k] = Math.max(total.max[k], tb.max.getComponent(k));
    }
  }
  const sortedTop = [...meshBoxes.values()].sort((a, b) => b.max.y - a.max.y);
  const tops = sortedTop.slice(0, Math.max(5, Math.floor(sortedTop.length * 0.03)));
  const roof = {
    x: tops.reduce((s, b) => s + (b.min.x + b.max.x) / 2, 0) / tops.length,
    z: tops.reduce((s, b) => s + (b.min.z + b.max.z) / 2, 0) / tops.length,
  };
  const cal = calibrate([...nodeBox.values()], total, roof);
  const M = new THREE.Matrix4().fromArray(truckMatrix(cal));

  // ---- wheel membership
  const wheelNodeKeys = new Map<string, Slot>();
  if (cal.wheels) {
    wheelNodeKeys.set(cal.wheels.FL.key, 'wheel_FL');
    wheelNodeKeys.set(cal.wheels.FR.key, 'wheel_FR');
    wheelNodeKeys.set(cal.wheels.RL.key, 'wheel_RL');
    wheelNodeKeys.set(cal.wheels.RR.key, 'wheel_RR');
  }

  // ---- bake geometry into truck frame, build parts
  const parts: PartMesh[] = [];
  const recs: MeshRec[] = [];
  for (const g of geoms) {
    const isLine = !!(g as THREE.Line).isLine;
    const mw = new THREE.Matrix4().multiplyMatrices(M, g.matrixWorld);
    const baked = bakeGeometry(g.geometry, mw, isLine);
    g.geometry = baked;
    const chain: string[] = [];
    let wheel: Slot | undefined;
    for (let o: THREE.Object3D | null = g; o && o !== scene; o = o.parent) {
      const k = keyOf.get(o);
      if (k) {
        chain.push(k);
        if (!wheel && wheelNodeKeys.has(k)) wheel = wheelNodeKeys.get(k);
      }
    }
    const mat = Array.isArray(g.material) ? g.material[0] : g.material;
    const key = keyOf.get(g)!;
    const part: PartMesh = {
      key,
      name: g.name || (g.parent?.name ?? ''),
      materialName: mat?.name ?? '',
      object: g,
      isLine,
      origMaterial: g.material,
      origGeometry: baked,
      box: baked.boundingBox!.clone(),
      chain,
      slot: UNASSIGNED,
      guess: UNASSIGNED,
    };
    parts.push(part);
    if (!isLine) {
      recs.push({
        key,
        name: part.name,
        material: part.materialName,
        min: v3(part.box.min),
        max: v3(part.box.max),
        verts: baked.getAttribute('position').count,
        transparent: !!mat && (mat.transparent || mat.opacity < 0.9),
        wheel,
      });
    }
  }
  // identity transforms everywhere
  scene.traverse((o) => {
    o.position.set(0, 0, 0);
    o.quaternion.identity();
    o.scale.set(1, 1, 1);
    o.updateMatrix();
  });

  const dims = measureDims(recs, cal.wheelDiameter / 2);
  const useSeed = seed && seed.signature === signature;
  const guesses: Record<string, Slot> = useSeed ? seed!.partMap : autoTag(recs, dims);
  for (const p of parts) p.guess = (guesses[p.key] as SlotOrNone) ?? UNASSIGNED;

  splitMonolithicMeshes(parts, keyOf, dims);

  // line siblings
  for (const p of parts) {
    if (!p.isLine) continue;
    const sib = p.object.parent?.children.find((c) => (c as THREE.Mesh).isMesh);
    if (sib) p.sibling = keyOf.get(sib);
  }

  const notes = [...cal.notes, useSeed ? 'part map seeded from inspect-model output' : 'part map auto-guessed in the browser'];
  return finishModel({ name, source: 'glb', signature, scene, parts, keyOf, cal, dims, notes, wheelNodeKeys });
}

const SPLITTABLE = new Set<SlotOrNone>(['cab', 'tailgate', 'bedside_L', 'bedside_R', 'bed_floor', 'hood', 'bumper_front', 'bumper_rear', UNASSIGNED]);

/**
 * SketchUp exports often keep a whole body side (fender + doors + cab) in one
 * mesh. Classify each triangle by its centroid and split such meshes into
 * per-slot pieces (keys "<key>~<slot>"), grouped under the original key so the
 * Part Mapper can still assign the whole thing in one go. Splits follow GM
 * station lines, not the real panel seams.
 */
function splitMonolithicMeshes(parts: PartMesh[], keyOf: Map<THREE.Object3D, string>, dims: TagDims) {
  const added: PartMesh[] = [];
  const removed = new Set<PartMesh>();
  const c: Vec3 = [0, 0, 0];
  for (const p of parts) {
    if (p.isLine || !SPLITTABLE.has(p.guess)) continue;
    const g = p.origGeometry;
    const pos = g.getAttribute('position');
    const idx = g.index;
    const triCount = idx ? idx.count / 3 : pos.count / 3;
    if (triCount < 300 || p.box.max.z - p.box.min.z < 0.8) continue;
    const triSlot = new Array<SlotOrNone>(triCount);
    const counts = new Map<SlotOrNone, number>();
    for (let t = 0; t < triCount; t++) {
      c[0] = c[1] = c[2] = 0;
      for (let k = 0; k < 3; k++) {
        const vi = idx ? idx.getX(t * 3 + k) : t * 3 + k;
        c[0] += pos.getX(vi) / 3;
        c[1] += pos.getY(vi) / 3;
        c[2] += pos.getZ(vi) / 3;
      }
      const sl = guessSlot({ key: '', name: p.name, material: p.materialName, min: c, max: c, verts: 3, transparent: false }, dims) ?? p.guess;
      triSlot[t] = sl;
      counts.set(sl, (counts.get(sl) ?? 0) + 1);
    }
    const keep = [...counts].filter(([, n]) => n >= Math.max(20, triCount * 0.01));
    if (keep.length < 2) continue;
    const main = keep.sort((a, b) => b[1] - a[1])[0][0];
    const keepSet = new Set(keep.map(([s]) => s));
    for (let t = 0; t < triCount; t++) if (!keepSet.has(triSlot[t])) triSlot[t] = main;

    const parent = p.object.parent!;
    const holder = new THREE.Group();
    holder.name = p.object.name || p.key;
    parent.add(holder);
    parent.remove(p.object);
    keyOf.set(holder, p.key);
    removed.add(p);
    for (const [slot] of keep) {
      const remap = new Map<number, number>();
      const newIdx: number[] = [];
      for (let t = 0; t < triCount; t++) {
        if (triSlot[t] !== slot) continue;
        for (let k = 0; k < 3; k++) {
          const vi = idx ? idx.getX(t * 3 + k) : t * 3 + k;
          let ni = remap.get(vi);
          if (ni === undefined) {
            ni = remap.size;
            remap.set(vi, ni);
          }
          newIdx.push(ni);
        }
      }
      const sub = new THREE.BufferGeometry();
      for (const name of Object.keys(g.attributes)) {
        const a = g.getAttribute(name) as THREE.BufferAttribute;
        const arr = new Float32Array(remap.size * a.itemSize);
        for (const [oldI, newI] of remap) for (let k = 0; k < a.itemSize; k++) arr[newI * a.itemSize + k] = a.getComponent(oldI, k);
        sub.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize, a.normalized));
      }
      sub.setIndex(newIdx);
      sub.computeBoundingBox();
      sub.computeBoundingSphere();
      const mesh = new THREE.Mesh(sub, p.origMaterial);
      mesh.name = `${holder.name}~${slot}`;
      holder.add(mesh);
      const key = `${p.key}~${slot}`;
      keyOf.set(mesh, key);
      added.push({ ...p, key, object: mesh, origGeometry: sub, box: sub.boundingBox!.clone(), chain: [key, ...p.chain], guess: slot, slot: UNASSIGNED });
    }
  }
  for (let i = parts.length - 1; i >= 0; i--) if (removed.has(parts[i])) parts.splice(i, 1);
  parts.push(...added);
}

interface FinishArgs {
  name: string;
  source: 'glb' | 'procedural';
  signature: string;
  scene: THREE.Object3D;
  parts: PartMesh[];
  keyOf: Map<THREE.Object3D, string>;
  cal: ModelData['cal'];
  dims: ModelData['dims'];
  notes: string[];
  wheelNodeKeys: Map<string, Slot>;
}

export function finishModel(a: FinishArgs): ModelData {
  const root = new THREE.Group();
  root.name = 'truck';
  root.add(a.scene);
  const byKey = new Map<string, PartMesh>();
  const byObject = new Map<THREE.Object3D, PartMesh>();
  for (const p of a.parts) {
    byKey.set(p.key, p);
    byObject.set(p.object, p);
    p.object.matrixAutoUpdate = false;
    p.object.visible = !p.isLine;
    if (!p.isLine) {
      p.object.castShadow = true;
      p.object.receiveShadow = true;
    }
  }
  // node infos
  const nodes = new Map<string, NodeInfo>();
  a.scene.traverse((o) => {
    const k = a.keyOf.get(o);
    if (!k) return;
    const parentKey = o.parent ? a.keyOf.get(o.parent) : undefined;
    nodes.set(k, { key: k, name: o.name, object: o, parent: parentKey, children: [], meshes: [] });
  });
  for (const n of nodes.values()) if (n.parent) nodes.get(n.parent)?.children.push(n.key);
  for (const p of a.parts) {
    if (p.isLine) continue;
    for (const k of p.chain) nodes.get(k)?.meshes.push(p.key);
  }
  // stock clone (flat, shares pristine geometry + materials)
  const stockRoot = new THREE.Group();
  stockRoot.name = 'stock';
  for (const p of a.parts) {
    if (p.isLine) continue;
    const m = new THREE.Mesh(p.origGeometry, p.origMaterial);
    m.userData.key = p.key;
    m.matrixAutoUpdate = false;
    stockRoot.add(m);
  }
  // wheel centres
  const wheelCenters = {} as ModelData['wheelCenters'];
  const corners = { FL: 'wheel_FL', FR: 'wheel_FR', RL: 'wheel_RL', RR: 'wheel_RR' } as const;
  const wb = 3.2588;
  const r = a.cal.wheelDiameter / 2;
  const tw = a.cal.trackFront / 2;
  const defaults = { FL: new THREE.Vector3(-tw, r, 0), FR: new THREE.Vector3(tw, r, 0), RL: new THREE.Vector3(-tw, r, wb), RR: new THREE.Vector3(tw, r, wb) };
  for (const [c, slot] of Object.entries(corners) as [keyof typeof corners, Slot][]) {
    const box = new THREE.Box3();
    for (const p of a.parts) if (!p.isLine && p.guess === slot) box.union(p.box);
    wheelCenters[c] = box.isEmpty() ? defaults[c] : box.getCenter(new THREE.Vector3());
  }
  return {
    name: a.name,
    source: a.source,
    signature: a.signature,
    root,
    stockRoot,
    parts: a.parts,
    byKey,
    byObject,
    nodes,
    cal: a.cal,
    dims: a.dims,
    wheelCenters,
    modelTireDiameter: a.cal.wheelDiameter,
    notes: a.notes,
  };
}

/** Fetch a URL and return the buffer only if it is really a GLB (Vite serves index.html for missing files). */
export async function fetchGLB(url: string, onProgress?: (f: number) => void): Promise<ArrayBuffer | null> {
  const res = await fetch(url);
  if (!res.ok) return null;
  const ct = res.headers.get('content-type') ?? '';
  if (ct.includes('text/html')) return null;
  const total = Number(res.headers.get('content-length') ?? 0);
  if (!res.body || !total) {
    const b = await res.arrayBuffer();
    return isGLB(b) ? b : null;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    onProgress?.(got / total);
  }
  const out = new Uint8Array(got);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return isGLB(out.buffer) ? out.buffer : null;
}

export function isGLB(b: ArrayBuffer): boolean {
  if (b.byteLength < 12) return false;
  return new DataView(b).getUint32(0, true) === 0x46546c67;
}

/** Load a dropped .gltf with its .bin/textures (all files from the same drop). */
export async function loadDroppedFiles(files: File[], seed?: SeedFile | null): Promise<ModelData> {
  const glb = files.find((f) => /\.glb$/i.test(f.name));
  if (glb) return loadGLB(await glb.arrayBuffer(), glb.name, seed);
  const gltfFile = files.find((f) => /\.gltf$/i.test(f.name));
  if (!gltfFile) throw new Error('Drop a .glb, or a .gltf together with its .bin and textures');
  const urls = new Map<string, string>();
  for (const f of files) urls.set(f.name, URL.createObjectURL(f));
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((url) => {
    const base = decodeURIComponent(url.split('/').pop() ?? url);
    return urls.get(base) ?? url;
  });
  try {
    return await loadGLB(await gltfFile.text(), gltfFile.name, seed, manager);
  } finally {
    setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 30000);
  }
}
