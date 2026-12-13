/** Anchor points for bolt-on accessories, measured from mapped slots with GM fallbacks (truck frame, m). */
import * as THREE from 'three';
import { registry } from '../scene/registry';
import { GM } from '../lib/truckSpecs';

export interface Anchors {
  hw: number;
  H: number;
  zF: number;
  zR: number;
  wheelR: number;
  archR: number;
  wb: number;
  bed: { z0: number; z1: number; top: number; innerHW: number };
  roof: { y: number; z0: number; z1: number; hw: number };
  hood: { y: number; z0: number; z1: number; hw: number };
  bumperF: { y0: number; y1: number; z: number };
  bumperR: { y0: number; y1: number; z: number };
  grille: { y0: number; y1: number; z: number; hw: number };
  /** headlamp band (squarebody front face), null if lamps are unmapped */
  lamps: { y0: number; y1: number; z: number } | null;
  rocker: { y: number; z0: number; z1: number };
}

export function computeAnchors(): Anchors {
  const m = registry.model;
  const H = m?.dims.height ?? 1.79;
  const hw = m?.dims.halfWidth ?? 0.936;
  const zF = m?.dims.zFront ?? -0.96;
  const zR = m?.dims.zRear ?? 4.5;
  const wheelR = m?.dims.wheelRadius ?? 0.38;
  const wb = m?.wheelCenters.RL.z ?? GM.wheelbase / 1000;
  const box = (s: Parameters<typeof registry.slotBox>[0]) => (m ? registry.slotBox(s) : null);
  const union = (...bs: (THREE.Box3 | null)[]) => {
    const b = new THREE.Box3();
    bs.forEach((x) => x && b.union(x));
    return b.isEmpty() ? null : b;
  };
  const bedB = union(box('bedside_L'), box('bedside_R'));
  const boxFront = wb - GM.boxFrontToRearAxle / 1000;
  const bed = bedB && bedB.max.z - bedB.min.z > 1.0
    ? { z0: Math.max(bedB.min.z, boxFront - 0.05), z1: Math.min(bedB.max.z, zR - 0.05), top: bedB.max.y, innerHW: hw - 0.075 }
    : { z0: boxFront, z1: boxFront + GM.boxTopLength / 1000, top: 0.73 * H, innerHW: hw - 0.075 };
  const hoodB = box('hood');
  const hood = hoodB
    ? { y: hoodB.max.y, z0: hoodB.min.z, z1: hoodB.max.z, hw: (hoodB.max.x - hoodB.min.x) / 2 }
    : { y: 0.62 * H, z0: zF + 0.08, z1: 0.55, hw: hw * 0.8 };
  const bF = box('bumper_front');
  const bumperF = bF ? { y0: bF.min.y, y1: bF.max.y, z: bF.min.z } : { y0: 0.16 * H, y1: 0.4 * H, z: zF };
  const bR = box('bumper_rear');
  const bumperR = bR ? { y0: bR.min.y, y1: bR.max.y, z: bR.max.z } : { y0: 0.22 * H, y1: 0.34 * H, z: zR };
  const g = box('grille');
  const grille = g
    ? { y0: g.min.y, y1: g.max.y, z: g.min.z, hw: Math.max(0.4, (g.max.x - g.min.x) / 2) }
    : { y0: 0.4 * H, y1: 0.56 * H, z: zF + 0.06, hw: 0.5 };
  const lb = union(box('headlamp_L'), box('headlamp_R'));
  const lamps = lb && lb.max.y - lb.min.y < 0.45 ? { y0: lb.min.y - 0.03, y1: lb.max.y + 0.02, z: lb.min.z } : null;
  const dF = union(box('door_LF'), box('door_RF'), box('door_LR'), box('door_RR'));
  const rocker = dF ? { y: Math.max(0.2, dF.min.y - 0.03), z0: dF.min.z + 0.05, z1: dF.max.z - 0.05 } : { y: 0.23 * H, z0: 0.95, z1: 2.6 };
  // roof skin = widest cab meshes (ignores the antenna, which sets the model's max height)
  let roofY = 0;
  for (const p of m ? registry.meshesOf('cab') : []) if (p.box.max.x - p.box.min.x > 1.0 && p.box.max.z > 1.2) roofY = Math.max(roofY, p.box.max.y);
  if (!roofY) roofY = H * 0.97;
  return {
    hw,
    H,
    zF,
    zR,
    wheelR,
    archR: wheelR * 1.17,
    wb,
    bed,
    roof: { y: roofY, z0: 1.15, z1: Math.min(bed.z0 - 0.1, 2.55), hw: hw * 0.72 },
    hood,
    bumperF,
    bumperR,
    grille,
    lamps,
    rocker,
  };
}
