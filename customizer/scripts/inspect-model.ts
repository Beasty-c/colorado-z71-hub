/**
 * Inspect a GLB and seed Part Mapper defaults.
 * Usage: npm run inspect-model [-- path/to/model.glb]
 *
 * Prints node/mesh/material stats, finds the four wheels, calibrates scale to
 * the 3,258.8 mm wheelbase and runs the same position-based classifier the app
 * uses (src/scene/autoTag.ts). Writes <model>.seed.json next to the model; the
 * app loads it as the default part map for that exact file.
 */
import { NodeIO, type Node as GNode } from '@gltf-transform/core';
import { mat4, vec3 } from 'gl-matrix';
import { writeFileSync } from 'node:fs';
import { calibrate, boxToTruck, type BoxRec, type Vec3 } from '../src/scene/truckFrame';
import { autoTag, measureDims, type MeshRec } from '../src/scene/autoTag';
import type { Slot } from '../src/scene/slots';

const file = process.argv[2] ?? 'public/models/colorado_2015_z71.glb';
const doc = await new NodeIO().read(file);
const root = doc.getRoot();
const nodes = root.listNodes();
const index = new Map<GNode, number>(nodes.map((n, i) => [n, i]));
const materials = root.listMaterials();
const meshes = root.listMeshes();
let primCount = 0;
for (const m of meshes) primCount += m.listPrimitives().length;
console.log(`${file}\n  nodes ${nodes.length}  meshes ${meshes.length}  primitives ${primCount}  materials ${materials.length}`);

interface PrimBox { key: string; nodeIdx: number; name: string; material: string; min: Vec3; max: Vec3; verts: number; transparent: boolean }
const prims: PrimBox[] = [];
const nodeBox = new Map<number, BoxRec>();
const depthOf = new Map<number, number>();
const parentOf = new Map<number, number>();
const matUse = new Map<string, number>();

const tmp = vec3.create();
function visit(n: GNode, parentWorld: mat4, depth: number) {
  const i = index.get(n)!;
  depthOf.set(i, depth);
  const world = mat4.multiply(mat4.create(), parentWorld, n.getMatrix() as unknown as mat4);
  const mesh = n.getMesh();
  if (mesh) {
    mesh.listPrimitives().forEach((p, pi) => {
      if (p.getMode() !== 4) return; // triangles only
      const pos = p.getAttribute('POSITION');
      if (!pos) return;
      const mn: Vec3 = [Infinity, Infinity, Infinity], mx: Vec3 = [-Infinity, -Infinity, -Infinity];
      const el = [0, 0, 0];
      for (let k = 0; k < pos.getCount(); k++) {
        pos.getElement(k, el);
        vec3.transformMat4(tmp, el as unknown as vec3, world);
        for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], tmp[a]); mx[a] = Math.max(mx[a], tmp[a]); }
      }
      const mat = p.getMaterial();
      const mname = mat?.getName() ?? '';
      matUse.set(mname, (matUse.get(mname) ?? 0) + pos.getCount());
      prims.push({
        key: `n${i}p${pi}`, nodeIdx: i, name: mesh.getName() || n.getName(), material: mname, min: mn, max: mx,
        verts: pos.getCount(), transparent: !!mat && (mat.getAlphaMode() === 'BLEND' || mat.getAlpha() < 0.9),
      });
    });
  }
  for (const c of n.listChildren()) { parentOf.set(index.get(c)!, i); visit(c, world, depth + 1); }
}
for (const s of root.listScenes()) for (const n of s.listChildren()) visit(n, mat4.create(), 0);

// subtree boxes
for (const p of prims) {
  let i: number | undefined = p.nodeIdx;
  while (i !== undefined) {
    const b = nodeBox.get(i) ?? { key: `n${i}`, min: [Infinity, Infinity, Infinity] as Vec3, max: [-Infinity, -Infinity, -Infinity] as Vec3, verts: 0, depth: depthOf.get(i) ?? 0 };
    for (let a = 0; a < 3; a++) { b.min[a] = Math.min(b.min[a], p.min[a]); b.max[a] = Math.max(b.max[a], p.max[a]); }
    b.verts += p.verts;
    nodeBox.set(i, b);
    i = parentOf.get(i);
  }
}
const total: BoxRec = { key: 'all', min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], verts: 0, depth: 0 };
for (const p of prims) for (let a = 0; a < 3; a++) { total.min[a] = Math.min(total.min[a], p.min[a]); total.max[a] = Math.max(total.max[a], p.max[a]); }
const tops = [...prims].sort((a, b) => b.max[1] - a.max[1]).slice(0, Math.max(5, Math.floor(prims.length * 0.03)));
const roof = { x: tops.reduce((s, p) => s + (p.min[0] + p.max[0]) / 2, 0) / tops.length, z: tops.reduce((s, p) => s + (p.min[2] + p.max[2]) / 2, 0) / tops.length };

const cal = calibrate([...nodeBox.values()], total, roof);
console.log('  model bounds', total.min.map((v) => v.toFixed(2)).join(','), '→', total.max.map((v) => v.toFixed(2)).join(','));
cal.notes.forEach((n) => console.log('  ' + n));

// wheel subtree membership
const wheelOfNode = new Map<number, Slot>();
if (cal.wheels) {
  for (const [k, slot] of [['FL', 'wheel_FL'], ['FR', 'wheel_FR'], ['RL', 'wheel_RL'], ['RR', 'wheel_RR']] as const) {
    wheelOfNode.set(Number(cal.wheels[k].key.slice(1)), slot);
  }
}
const wheelFor = (nodeIdx: number): Slot | undefined => {
  let i: number | undefined = nodeIdx;
  while (i !== undefined) { const w = wheelOfNode.get(i); if (w) return w; i = parentOf.get(i); }
  return undefined;
};
const recs: MeshRec[] = prims.map((p) => {
  const b = boxToTruck(cal, p.min, p.max);
  return { key: p.key, name: p.name, material: p.material, min: b.min, max: b.max, verts: p.verts, transparent: p.transparent, wheel: wheelFor(p.nodeIdx) };
});
const dims = measureDims(recs, cal.wheelDiameter / 2);
console.log(`  truck frame: length ${(dims.zRear - dims.zFront).toFixed(3)} m, body half-width ${dims.halfWidth.toFixed(3)} m, height ${dims.height.toFixed(3)} m`);
const map = autoTag(recs, dims);
const counts = new Map<string, { n: number; v: number }>();
for (const r of recs) { const s = map[r.key] ?? 'unassigned'; const c = counts.get(s) ?? { n: 0, v: 0 }; c.n++; c.v += r.verts; counts.set(s, c); }
console.log('  auto-tag (meshes / verts):');
for (const [s, c] of [...counts].sort()) console.log(`    ${s.padEnd(16)} ${String(c.n).padStart(5)} ${String(c.v).padStart(8)}`);
console.log('  top materials by verts:');
for (const [m, v] of [...matUse].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`    ${m.padEnd(28)} ${v}`);

const out = file.replace(/\.(glb|gltf)$/i, '.seed.json');
writeFileSync(out, JSON.stringify({ model: file.split('/').pop(), signature: `${nodes.length}:${meshes.length}:${primCount}`, notes: cal.notes, partMap: map }, null, 0));
console.log(`  wrote ${out}`);
