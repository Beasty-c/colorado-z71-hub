/**
 * Position-based auto-guess of part slots.
 *
 * The Sketchfab model has generic names (Mesh1068, Group_47), so names are a
 * weak hint at best. Instead every mesh is classified from its bounding box in
 * the calibrated truck frame (see truckFrame.ts), using GM station lines
 * (front wheel opening, back of cab, box front) and heights as fractions of
 * the model's own roof height, because this third-party mesh is ~12% tall
 * compared with GM data. Expect to fix some parts by hand in the Part Mapper.
 */
import type { Slot } from './slots';
import type { Vec3 } from './truckFrame';
import { GM } from '../lib/truckSpecs';

export interface MeshRec {
  key: string;
  name: string;
  material: string;
  /** truck frame, metres */
  min: Vec3;
  max: Vec3;
  verts: number;
  transparent: boolean;
  /** set if this mesh sits inside a detected wheel group */
  wheel?: Slot;
}

export interface TagDims {
  zFront: number;
  zRear: number;
  halfWidth: number;
  height: number;
  wheelRadius: number;
}

export function measureDims(recs: MeshRec[], wheelRadius: number): TagDims {
  let zf = Infinity, zr = -Infinity, hw = 0, h = 0;
  const widths: number[] = [];
  for (const r of recs) {
    zf = Math.min(zf, r.min[2]);
    zr = Math.max(zr, r.max[2]);
    h = Math.max(h, r.max[1]);
    widths.push(Math.max(Math.abs(r.min[0]), Math.abs(r.max[0])));
  }
  widths.sort((a, b) => a - b);
  // ignore mirrors: 97th percentile of lateral extents
  hw = widths[Math.floor(widths.length * 0.97)] ?? 0.93;
  return { zFront: zf, zRear: zr, halfWidth: hw, height: h, wheelRadius };
}

const WB = GM.wheelbase / 1000;

export function guessSlot(r: MeshRec, d: TagDims): Slot | null {
  if (r.wheel) return r.wheel;
  const name = `${r.name} ${r.material}`.toLowerCase();
  const c: Vec3 = [(r.min[0] + r.max[0]) / 2, (r.min[1] + r.max[1]) / 2, (r.min[2] + r.max[2]) / 2];
  const s: Vec3 = [r.max[0] - r.min[0], r.max[1] - r.min[1], r.max[2] - r.min[2]];
  const ax = Math.abs(c[0]);
  const side = c[0] >= 0 ? 'R' : 'L';
  const H = d.height;
  const y = c[1] / H; // height fraction
  const z = c[2];
  const hw = d.halfWidth;
  const lat = ax / hw; // 0 centre .. 1 body side

  if (r.transparent || /glass|translucent|vidro|window/.test(name)) {
    if (z < -0.5 && y < 0.62) return side === 'R' ? 'headlamp_R' : 'headlamp_L';
    if (z > d.zRear - 0.25 && y < 0.7) return 'lamps_rear';
    return 'glass';
  }
  if (/light|lamp|farol|lanterna/.test(name)) {
    if (z < 0) return side === 'R' ? 'headlamp_R' : 'headlamp_L';
    return 'lamps_rear';
  }

  // whole-truck sized meshes (one big shell): leave for the user to split
  if (s[2] > 0.6 * (d.zRear - d.zFront) && s[0] > 1.2 * hw) return 'cab';

  // mirrors stick out past the body
  if (ax > hw * 1.02 && z > 0.4 && z < 1.4 && y > 0.45) return side === 'R' ? 'mirror_R' : 'mirror_L';

  // underbody / frame / drivetrain: low and inboard
  if (c[1] < d.wheelRadius * 1.35 && lat < 0.62 && z > d.zFront + 0.25 && z < d.zRear - 0.3) return 'chassis';

  const cabFront = 0.55; // ~ base of windshield behind front axle (hood rear edge)
  const cabBack = GM.frontAxleToBackOfCab / 1000;
  const boxFront = WB - GM.boxFrontToRearAxle / 1000;
  const bPillar = 1.78;

  // FRONT CLIP (ahead of the hood rear edge)
  if (z < cabFront) {
    const archDist = Math.hypot(c[1] - d.wheelRadius, c[2]);
    if (z < -0.62 && y < 0.37) return 'bumper_front';
    if (z < -0.7 && lat < 0.42 && y < 0.6) return 'grille';
    if (z < -0.55 && lat >= 0.42 && y >= 0.33 && y < 0.6) return side === 'R' ? 'headlamp_R' : 'headlamp_L';
    if (y >= 0.5 && lat < 0.82 && s[1] < 0.35 * H) return 'hood';
    if (lat > 0.55 && archDist < d.wheelRadius + 0.2 && lat < 0.85) return side === 'R' ? 'wheel_liner_RF' : 'wheel_liner_LF';
    if (lat > 0.6) return side === 'R' ? 'fender_RF' : 'fender_LF';
    if (y < 0.37 && z < -0.4) return 'bumper_front';
    return 'chassis';
  }

  // rear part of the front fender runs back to the front door's leading edge
  if (z < 0.82 && lat > 0.78 && y > 0.18 && y < 0.56) return side === 'R' ? 'fender_RF' : 'fender_LF';

  // CAB
  if (z < cabBack + 0.03) {
    if (lat > 0.82 && y < 0.62) {
      if (z < bPillar) return side === 'R' ? 'door_RF' : 'door_LF';
      return side === 'R' ? 'door_RR' : 'door_LR';
    }
    if (y < 0.25 && lat > 0.7) return 'trim'; // rocker / step area
    if (lat < 0.8 && y < 0.55 && s[1] < 0.5 * H) return 'interior';
    return 'cab';
  }

  // BOX
  if (z > d.zRear - 0.2) {
    if (y < 0.36) return 'bumper_rear';
    if (y < 0.72 && lat < 0.92) return 'tailgate';
  }
  if (z >= boxFront - 0.1) {
    if (lat > 0.78) return side === 'R' ? 'bedside_R' : 'bedside_L';
    if (y < 0.5 && lat < 0.8 && c[1] > d.wheelRadius * 1.2) return 'bed_floor';
    if (y < 0.36) return 'chassis';
    return lat > 0.5 ? (side === 'R' ? 'bedside_R' : 'bedside_L') : 'bed_floor';
  }
  return null;
}

export function autoTag(recs: MeshRec[], d: TagDims): Record<string, Slot> {
  const out: Record<string, Slot> = {};
  for (const r of recs) {
    const s = guessSlot(r, d);
    if (s) out[r.key] = s;
  }
  return out;
}
