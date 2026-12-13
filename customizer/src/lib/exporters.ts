/**
 * Export the selected sculpted panel or the full modified truck as GLB or STL.
 * Geometry is baked with its current deformation, stance and accessories.
 */
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { registry } from '../scene/registry';
import { liveGeometry } from '../sculpt/engine';
import type { Slot } from '../scene/slots';
import { exportBridge } from '../ui/exportBridge';

export type ExportFrame = 'threejs' | 'cad_zup';
export interface ExportOptions {
  target: 'selected' | 'full';
  slot: Slot | null;
  format: 'glb' | 'stl';
  units: 'mm' | 'm';
  frame: ExportFrame;
}

/** truck frame (x right, y up, z rear, m) -> export frame */
function frameMatrix(o: ExportOptions): THREE.Matrix4 {
  const s = o.units === 'mm' ? 1000 : 1;
  const m = new THREE.Matrix4().makeScale(s, s, s);
  if (o.frame === 'cad_zup') {
    // X right, Y forward, Z up (right-handed): (x, y, z) -> (x, -z, y)
    const r = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1);
    m.multiply(r);
  }
  return m;
}

function plainMaterial(m: THREE.Material | THREE.Material[]): THREE.Material {
  const src = (Array.isArray(m) ? m[0] : m) as THREE.MeshStandardMaterial;
  const out = new THREE.MeshStandardMaterial({
    name: src?.name || 'material',
    color: src?.color ? src.color.clone() : new THREE.Color('#999999'),
    metalness: src?.metalness ?? 0,
    roughness: src?.roughness ?? 0.6,
    transparent: !!src?.transparent,
    opacity: src?.opacity ?? 1,
    map: src?.map ?? null,
  });
  return out;
}

function bakeMesh(geom: THREE.BufferGeometry, world: THREE.Matrix4, F: THREE.Matrix4, mat: THREE.Material | THREE.Material[], name: string): THREE.Mesh {
  const g = geom.clone();
  // keep only what CAD/Blender need
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(F, world));
  const mesh = new THREE.Mesh(g, plainMaterial(mat));
  mesh.name = name;
  return mesh;
}

export function buildExportGroup(o: ExportOptions): THREE.Group {
  const F = frameMatrix(o);
  const out = new THREE.Group();
  out.name = o.target === 'selected' && o.slot ? o.slot : 'colorado_z71_modified';
  if (o.target === 'selected') {
    if (!o.slot) throw new Error('Select a panel first');
    for (const p of registry.meshesOf(o.slot)) {
      if (!p.object.visible && !registry.model) continue;
      p.object.updateMatrixWorld();
      out.add(bakeMesh(liveGeometry(p), p.object.matrixWorld, F, (p.object as THREE.Mesh).material, `${o.slot}_${p.key}`));
    }
    return out;
  }
  const scene = exportBridge.scene;
  const modded = scene?.getObjectByName('modded');
  if (!modded) throw new Error('Scene not ready');
  modded.updateMatrixWorld(true);
  let i = 0;
  modded.traverseVisible((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      const im = obj as THREE.InstancedMesh;
      const mi = new THREE.Matrix4();
      for (let k = 0; k < im.count; k++) {
        im.getMatrixAt(k, mi);
        out.add(bakeMesh(im.geometry, new THREE.Matrix4().multiplyMatrices(im.matrixWorld, mi), F, im.material, `inst_${i++}`));
      }
      return;
    }
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const part = registry.model?.byObject.get(mesh);
    const name = part ? `${part.slot}_${part.key}` : mesh.name || `accessory_${i}`;
    i++;
    out.add(bakeMesh(mesh.geometry, mesh.matrixWorld, F, mesh.material, name));
  });
  return out;
}

function download(data: BlobPart, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function runExport(o: ExportOptions): Promise<{ filename: string; meshes: number; triangles: number }> {
  const group = buildExportGroup(o);
  let tris = 0;
  group.traverse((m) => {
    const g = (m as THREE.Mesh).geometry;
    if (g) tris += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
  });
  const base = `${group.name}_${o.units}${o.frame === 'cad_zup' ? '_zup' : ''}`;
  if (o.format === 'stl') {
    const dv = new STLExporter().parse(group, { binary: true }) as DataView;
    const filename = `${base}.stl`;
    download(dv.buffer as ArrayBuffer, filename, 'model/stl');
    return { filename, meshes: group.children.length, triangles: tris };
  }
  const res = await new GLTFExporter().parseAsync(group, { binary: true });
  const filename = `${base}.glb`;
  download(res as ArrayBuffer, filename, 'model/gltf-binary');
  return { filename, meshes: group.children.length, triangles: tris };
}

export function screenshot(): void {
  const gl = exportBridge.gl;
  if (!gl) return;
  gl.domElement.toBlob((b) => b && download(b, 'colorado_build.png', 'image/png'));
}
