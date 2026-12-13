/**
 * Deformation engine. Combines parametric fields (fender bulge, arch radius /
 * height, hood cowl, bumper chop) and per-panel FFD lattices into one
 * displacement per vertex, applied to the truck-frame geometry of each mesh.
 * The pristine geometry is never touched (ghost + stock compare share it).
 */
import * as THREE from 'three';
import { registry, type PartMesh } from '../scene/registry';
import type { Slot } from '../scene/slots';
import type { BuildConfig } from '../store/types';
import { makeFFD, latticeIsZero, type Box } from './ffd';
import { coupledWith } from './coupling';

type Fn = (x: number, y: number, z: number, out: number[]) => void;
interface Field {
  targets: Set<Slot>;
  fn: Fn;
}

const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface FieldContext {
  hw: number;
  H: number;
  wheelY: number;
  archR: number;
  wb: number;
}

export function fieldContext(): FieldContext | null {
  const m = registry.model;
  if (!m) return null;
  const R = m.dims.wheelRadius;
  return { hw: m.dims.halfWidth, H: m.dims.height, wheelY: R, archR: R * 1.17, wb: m.wheelCenters.RL.z };
}

/** Lateral outward bulge field for one side (s=-1 driver, +1 passenger). Exported for accessories. */
export function bulgeWeight(c: FieldContext, s: number, x: number, y: number, z: number): number {
  const wl = ss(0.45 * c.hw, 0.85 * c.hw, s * x);
  if (wl === 0) return 0;
  const wz = 1 - ss(c.archR + 0.05, c.archR + 0.6, Math.abs(z));
  const fenderTop = 0.56 * c.H;
  const wy = ss(0.05, 0.3, y) * (1 - ss(fenderTop + 0.05, fenderTop + 0.35, y));
  return wl * wz * wy;
}

function buildFields(b: BuildConfig, c: FieldContext): Field[] {
  const f: Field[] = [];
  const sc = b.sculpt;
  const coupled = (primary: Slot[], extra: Slot[]) => new Set<Slot>(b.coupling ? [...primary, ...extra] : primary);

  for (const s of [-1, 1] as const) {
    const L = s < 0;
    const bulge = (L ? sc.bulgeL : sc.bulgeR) / 1000;
    const fender: Slot = L ? 'fender_LF' : 'fender_RF';
    const liner: Slot = L ? 'wheel_liner_LF' : 'wheel_liner_RF';
    const door: Slot = L ? 'door_LF' : 'door_RF';
    const lamp: Slot = L ? 'headlamp_L' : 'headlamp_R';
    if (Math.abs(bulge) > 1e-6) {
      f.push({
        targets: coupled([fender], ['bumper_front', 'hood', liner, door, lamp, 'cab', 'grille']),
        fn: (x, y, z, o) => {
          o[0] += s * bulge * bulgeWeight(c, s, x, y, z);
        },
      });
    }
    const dr = (L ? sc.archRadiusL : sc.archRadiusR) / 1000;
    const dh = (L ? sc.archHeightL : sc.archHeightR) / 1000;
    if (Math.abs(dr) > 1e-6 || Math.abs(dh) > 1e-6) {
      f.push({ targets: coupled([fender, liner], ['bumper_front', door, 'cab']), fn: archFn(c, s, 0, dr, dh) });
    }
  }
  const rdr = sc.rearArchRadius / 1000, rdh = sc.rearArchHeight / 1000;
  if (Math.abs(rdr) > 1e-6 || Math.abs(rdh) > 1e-6) {
    f.push({ targets: coupled(['bedside_L'], ['door_LR', 'bumper_rear', 'cab', 'bed_floor']), fn: archFn(c, -1, c.wb, rdr, rdh) });
    f.push({ targets: coupled(['bedside_R'], ['door_RR', 'bumper_rear', 'cab', 'bed_floor']), fn: archFn(c, 1, c.wb, rdr, rdh) });
  }
  const hoodBox = registry.slotBox('hood');
  if (Math.abs(sc.cowl) > 0.01 && hoodBox) {
    const cowl = sc.cowl / 1000;
    const cx = (hoodBox.min.x + hoodBox.max.x) / 2;
    const hwH = (hoodBox.max.x - hoodBox.min.x) / 2 || 1;
    const z0 = hoodBox.min.z, dz = hoodBox.max.z - hoodBox.min.z || 1;
    f.push({
      targets: new Set<Slot>(['hood']),
      fn: (x, _y, z, o) => {
        const u = Math.abs(x - cx) / hwH;
        const v = (z - z0) / dz;
        o[1] += cowl * (1 - ss(0.28, 0.6, u)) * ss(0.05, 0.75, v) * (1 - 0.5 * ss(0.92, 1.0, v));
      },
    });
  }
  const bb = registry.slotBox('bumper_front');
  if (Math.abs(sc.chop) > 0.01 && bb) {
    const tan = Math.tan((sc.chop * Math.PI) / 180);
    const yTop = bb.max.y, yBot = bb.min.y, zF = bb.min.z, depth = Math.max(0.05, bb.max.z - bb.min.z);
    f.push({
      targets: coupled(['bumper_front'], ['fender_LF', 'fender_RF']),
      fn: (x, y, z, o) => {
        const below = Math.max(0, Math.min(yTop - y, yTop - yBot));
        const front = 1 - ss(0, depth * 1.2, z - zF);
        const corner = ss(0.55 * c.hw, 0.95 * c.hw, Math.abs(x));
        const push = Math.min(depth * 1.5, tan * (below * 0.9 + corner * 0.25)) * front;
        o[2] += push;
        o[1] += push * 0.35 * (below / Math.max(0.01, yTop - yBot));
      },
    });
  }
  // lattices
  const blend = 0.18;
  for (const [slot, lat] of Object.entries(b.lattices) as [Slot, BuildConfig['lattices'][Slot]][]) {
    if (!lat || latticeIsZero(lat)) continue;
    const box = latticeBox(slot);
    if (!box) continue;
    const fn = makeFFD(box, lat, blend);
    f.push({ targets: new Set<Slot>(b.coupling ? [slot, ...coupledWith(slot)] : [slot]), fn: (x, y, z, o) => void fn(x, y, z, o) });
  }
  return f;
}

function archFn(c: FieldContext, s: number, zc: number, dr: number, dh: number): Fn {
  const yc = c.wheelY;
  return (x, y, z, o) => {
    const wl = ss(0.4 * c.hw, 0.7 * c.hw, s * x);
    if (wl === 0 || y < yc - 0.2) return;
    const ry = y - yc, rz = z - zc;
    const d = Math.hypot(ry, rz) || 1e-4;
    const wr = 1 - ss(0, 0.28, Math.abs(d - c.archR));
    if (wr === 0) return;
    const w = wl * wr * ss(yc - 0.2, yc + 0.05, y);
    o[1] += (dr * ry) / d * w + dh * w;
    o[2] += (dr * rz) / d * w;
  };
}

/** Lattice box = slot bbox, expanded 3% (min 2 cm). */
export function latticeBox(slot: Slot): Box | null {
  const b = registry.slotBox(slot);
  if (!b) return null;
  const pad = b.getSize(new THREE.Vector3()).multiplyScalar(0.03).max(new THREE.Vector3(0.02, 0.02, 0.02));
  return { min: [b.min.x - pad.x, b.min.y - pad.y, b.min.z - pad.z], max: [b.max.x + pad.x, b.max.y + pad.y, b.max.z + pad.z] };
}

const live = new Map<string, THREE.BufferGeometry>();
const deformed = new Set<string>();

/** Live (possibly deformed) geometry for a part; pristine if never deformed. */
export function liveGeometry(p: PartMesh): THREE.BufferGeometry {
  return live.get(p.key) ?? p.origGeometry;
}

export function resetEngine() {
  for (const g of live.values()) g.dispose();
  live.clear();
  deformed.clear();
}

export interface DeformStats {
  maxDisp: number;
  verts: number;
  touched: number;
}

/**
 * Recompute deformation. `normals` = recompute vertex normals (skip during drags for speed).
 */
export function runDeform(b: BuildConfig, selected: Slot | null, normals: boolean): DeformStats {
  const m = registry.model;
  const c = fieldContext();
  const stats: DeformStats = { maxDisp: 0, verts: 0, touched: 0 };
  if (!m || !c) return stats;
  const fields = buildFields(b, c);
  const targetSlots = new Set<Slot>();
  for (const f of fields) for (const s of f.targets) targetSlots.add(s);

  const nowDeformed = new Set<string>();
  const out = [0, 0, 0];
  for (const p of m.parts) {
    if (p.isLine || p.slot === 'unassigned' || !targetSlots.has(p.slot as Slot)) continue;
    const slot = p.slot as Slot;
    const fs = fields.filter((f) => f.targets.has(slot));
    let g = live.get(p.key);
    if (!g) {
      g = p.origGeometry.clone();
      live.set(p.key, g);
    }
    const src = p.origGeometry.getAttribute('position') as THREE.BufferAttribute;
    const dst = g.getAttribute('position') as THREE.BufferAttribute;
    const sa = src.array as ArrayLike<number>;
    const da = dst.array as Float32Array;
    let any = false;
    const sel = slot === selected;
    for (let i = 0, n = src.count; i < n; i++) {
      const x = sa[i * 3], y = sa[i * 3 + 1], z = sa[i * 3 + 2];
      out[0] = 0; out[1] = 0; out[2] = 0;
      for (const f of fs) f.fn(x, y, z, out);
      da[i * 3] = x + out[0];
      da[i * 3 + 1] = y + out[1];
      da[i * 3 + 2] = z + out[2];
      if (out[0] !== 0 || out[1] !== 0 || out[2] !== 0) {
        any = true;
        if (sel) {
          const d = Math.hypot(out[0], out[1], out[2]);
          if (d > stats.maxDisp) stats.maxDisp = d;
        }
      }
    }
    if (sel) stats.verts += src.count;
    dst.needsUpdate = true;
    if (normals) g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    if (any) {
      nowDeformed.add(p.key);
      stats.touched++;
      (p.object as THREE.Mesh).geometry = g;
    } else {
      (p.object as THREE.Mesh).geometry = p.origGeometry;
      g.dispose();
      live.delete(p.key);
    }
  }
  // restore anything no longer deformed
  for (const k of deformed) {
    if (nowDeformed.has(k)) continue;
    const p = m.byKey.get(k);
    if (p) (p.object as THREE.Mesh).geometry = p.origGeometry;
    live.get(k)?.dispose();
    live.delete(k);
  }
  deformed.clear();
  for (const k of nowDeformed) deformed.add(k);
  return stats;
}
