/**
 * Clean procedural stand-in for the 2015 Colorado Crew Cab Short Box, built
 * straight in the truck frame (metres) from GM numbers. Used until a GLB is
 * loaded. Panels are subdivided so the FFD lattice and sliders have vertices
 * to move. Proportions are GM-based but the surfaces are simplified boxes.
 */
import * as THREE from 'three';
import { GM } from '../lib/truckSpecs';
import type { Slot } from './slots';
import { finishModel } from './loadModel';
import type { ModelData, PartMesh } from './registry';
import { UNASSIGNED } from './slots';
import type { Calibration } from './truckFrame';

const WB = GM.wheelbase / 1000;
const TW = GM.trackFront / 2000;
const TIRE_R = 0.3815;
const ARCH_R = 0.47;

function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, seg = [4, 4, 8]) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, seg[0], seg[1], seg[2]);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

/** Push vertices out of a wheel-arch circle (yz plane) centred at (yc, zc). */
function cutArch(g: THREE.BufferGeometry, yc: number, zc: number, r: number) {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    const dy = y - yc, dz = z - zc;
    const d = Math.hypot(dy, dz);
    if (d < r) {
      const k = r / Math.max(d, 1e-4);
      if (dy < -0.05) p.setY(i, Math.max(y, yc));
      else {
        p.setY(i, yc + dy * k);
        p.setZ(i, zc + dz * k);
      }
    }
  }
  g.computeVertexNormals();
}

/** Shape vertices with a callback (x, y, z) => [x, y, z]. */
function shape(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => [number, number, number]) {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = f(p.getX(i), p.getY(i), p.getZ(i));
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

function mirrorX(g: THREE.BufferGeometry) {
  const m = g.clone();
  m.scale(-1, 1, 1);
  // flip winding
  const idx = m.index!;
  for (let i = 0; i < idx.count; i += 3) {
    const b = idx.getX(i + 1);
    idx.setX(i + 1, idx.getX(i + 2));
    idx.setX(i + 2, b);
  }
  m.computeVertexNormals();
  return m;
}

export function buildProceduralTruck(): ModelData {
  const scene = new THREE.Group();
  scene.name = 'procedural_colorado';
  const paint = new THREE.MeshPhysicalMaterial({ name: 'paint', color: '#8d939b', metalness: 0.5, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
  const black = new THREE.MeshStandardMaterial({ name: 'black_trim', color: '#1a1b1e', roughness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ name: 'chrome', color: '#d9dde2', metalness: 1, roughness: 0.12 });
  const glass = new THREE.MeshPhysicalMaterial({ name: 'glass', color: '#0b1218', metalness: 0, roughness: 0.05, transparent: true, opacity: 0.55 });
  const lamp = new THREE.MeshPhysicalMaterial({ name: 'lamp_lens', color: '#e9eef5', roughness: 0.05, transmission: 0.2, emissive: '#000000' });
  const tail = new THREE.MeshStandardMaterial({ name: 'tail_lens', color: '#8a0d0d', roughness: 0.2 });
  const rubber = new THREE.MeshStandardMaterial({ name: 'tire', color: '#151515', roughness: 0.92 });
  const rim = new THREE.MeshStandardMaterial({ name: 'rim', color: '#9aa0a6', metalness: 0.8, roughness: 0.3 });
  const frame = new THREE.MeshStandardMaterial({ name: 'frame', color: '#222326', roughness: 0.7 });

  const parts: PartMesh[] = [];
  const keyOf = new Map<THREE.Object3D, string>();
  const groups = new Map<Slot, THREE.Group>();
  let n = 0;
  const add = (slot: Slot, geom: THREE.BufferGeometry, mat: THREE.Material) => {
    let grp = groups.get(slot);
    if (!grp) {
      grp = new THREE.Group();
      grp.name = slot;
      groups.set(slot, grp);
      keyOf.set(grp, `proc:${slot}`);
      scene.add(grp);
    }
    geom.computeBoundingBox();
    const m = new THREE.Mesh(geom, mat);
    m.name = `${slot}_${n}`;
    grp.add(m);
    const key = `proc:${slot}:${n++}`;
    keyOf.set(m, key);
    parts.push({
      key,
      name: m.name,
      materialName: mat.name,
      object: m,
      isLine: false,
      origMaterial: mat,
      origGeometry: geom,
      box: geom.boundingBox!.clone(),
      chain: [key, `proc:${slot}`],
      slot: UNASSIGNED,
      guess: slot,
    });
  };

  const yWheel = TIRE_R;
  // --- front clip
  add('bumper_front', shape(box(-0.9, 0.9, 0.3, 0.7, -0.96, -0.78, [12, 4, 3]), (x, y, z) => [x, y, z + 0.1 * (x / 0.9) ** 2 + (y < 0.4 ? 0.04 : 0)]), black);
  add('grille', box(-0.5, 0.5, 0.7, 1.02, -0.9, -0.86, [8, 4, 1]), black);
  add('headlamp_L', box(-0.82, -0.5, 0.82, 0.98, -0.88, -0.8, [2, 1, 1]), lamp);
  add('headlamp_R', box(0.5, 0.82, 0.82, 0.98, -0.88, -0.8, [2, 1, 1]), lamp);
  add('hood', shape(box(-0.76, 0.76, 1.0, 1.06, -0.88, 0.55, [16, 1, 20]), (x, y, z) => {
    const t = (z + 0.88) / 1.43;
    return [x * (0.93 + 0.07 * t), y + 0.06 * t + 0.03 * (1 - (x / 0.76) ** 2), z];
  }), paint);
  const fenderR = box(0.72, 0.935, 0.42, 1.06, -0.95, 0.6, [3, 14, 28]);
  shape(fenderR, (x, y, z) => [x - (x > 0.8 ? 0.04 * Math.max(0, (y - 0.85) / 0.2) : 0), y, z]);
  cutArch(fenderR, yWheel, 0, ARCH_R);
  add('fender_RF', fenderR, paint);
  add('fender_LF', mirrorX(fenderR), paint);
  const liner = new THREE.CylinderGeometry(ARCH_R + 0.01, ARCH_R + 0.01, 0.22, 32, 1, true, Math.PI * 0.5, Math.PI);
  liner.rotateZ(Math.PI / 2);
  liner.translate(TW - 0.02, yWheel, 0);
  add('wheel_liner_RF', liner, black);
  add('wheel_liner_LF', mirrorX(liner), black);
  // --- cab
  add('cab', box(-0.89, 0.89, 0.45, 1.24, 0.55, 2.665, [8, 6, 16]), paint);
  const green = shape(box(-0.86, 0.86, 1.24, 1.79, 0.62, 2.62, [8, 4, 16]), (x, y, z) => {
    const t = (y - 1.24) / 0.55;
    const front = 0.62 + t * 0.62; // windshield rake
    const back = 2.62 - t * 0.05;
    const zz = front + ((z - 0.62) / 2.0) * (back - front);
    return [x * (1 - 0.2 * t), y, zz];
  });
  add('cab', green, paint);
  add('glass', shape(box(-0.84, 0.84, 1.27, 1.74, 0.6, 2.64, [6, 2, 12]), (x, y, z) => {
    const t = (y - 1.27) / 0.47;
    const front = 0.61 + t * 0.6;
    const back = 2.635 - t * 0.05;
    const zz = front + ((z - 0.6) / 2.04) * (back - front);
    return [x * (1.02 - 0.2 * t), y, zz];
  }), glass);
  const doorF = box(0.89, 0.935, 0.45, 1.24, 0.98, 1.8, [1, 8, 10]);
  const doorR = box(0.89, 0.935, 0.45, 1.24, 1.82, 2.6, [1, 8, 10]);
  cutArch(doorR, yWheel, WB, ARCH_R + 0.02);
  add('door_RF', doorF, paint);
  add('door_LF', mirrorX(doorF), paint);
  add('door_RR', doorR, paint);
  add('door_LR', mirrorX(doorR), paint);
  add('mirror_R', box(0.94, 1.06, 1.08, 1.24, 0.78, 0.9, [2, 2, 2]), black);
  add('mirror_L', box(-1.06, -0.94, 1.08, 1.24, 0.78, 0.9, [2, 2, 2]), black);
  add('trim', box(0.9, 0.95, 0.42, 0.48, 0.6, 2.62, [1, 1, 6]), black);
  add('trim', box(-0.95, -0.9, 0.42, 0.48, 0.6, 2.62, [1, 1, 6]), black);
  add('badge', box(-0.12, 0.12, 0.82, 0.92, -0.915, -0.9, [1, 1, 1]), chrome);
  // --- box
  const zb0 = WB - GM.boxFrontToRearAxle / 1000;
  const zb1 = zb0 + GM.boxTopLength / 1000;
  const bedR = box(0.86, 0.936, 0.5, 1.3, zb0, zb1, [2, 12, 24]);
  cutArch(bedR, yWheel, WB, ARCH_R);
  add('bedside_R', bedR, paint);
  add('bedside_L', mirrorX(bedR), paint);
  add('bed_floor', box(-0.86, 0.86, 0.8, 0.83, zb0, zb1, [4, 1, 8]), black);
  add('bed_floor', box(-0.86, 0.86, 0.83, 1.3, zb0, zb0 + 0.04, [4, 4, 1]), paint);
  add('tailgate', box(-0.86, 0.86, 0.6, 1.3, zb1 - 0.04, zb1, [8, 6, 1]), paint);
  add('lamps_rear', box(0.86, 0.94, 0.95, 1.25, zb1 - 0.08, zb1 + 0.005, [1, 2, 1]), tail);
  add('lamps_rear', box(-0.94, -0.86, 0.95, 1.25, zb1 - 0.08, zb1 + 0.005, [1, 2, 1]), tail);
  add('bumper_rear', box(-0.88, 0.88, 0.42, 0.6, zb1, zb1 + 0.12, [8, 2, 2]), chrome);
  // --- chassis
  add('chassis', box(0.5, 0.58, 0.42, 0.6, -0.8, zb1, [1, 1, 12]), frame);
  add('chassis', box(-0.58, -0.5, 0.42, 0.6, -0.8, zb1, [1, 1, 12]), frame);
  const axle = new THREE.CylinderGeometry(0.05, 0.05, 1.45, 12);
  axle.rotateZ(Math.PI / 2);
  add('chassis', axle.clone().translate(0, yWheel, WB), frame);
  add('chassis', box(-0.4, 0.4, 0.28, 0.42, -0.3, 2.9, [2, 1, 6]), frame);
  // --- wheels
  for (const [slot, x, z] of [
    ['wheel_FL', -TW, 0],
    ['wheel_FR', TW, 0],
    ['wheel_RL', -TW, WB],
    ['wheel_RR', TW, WB],
  ] as [Slot, number, number][]) {
    const tire = new THREE.TorusGeometry(TIRE_R - 0.085, 0.085, 16, 48);
    tire.scale(1, 1, 1.45);
    tire.rotateY(Math.PI / 2);
    tire.translate(x, yWheel, z);
    add(slot, tire, rubber);
    const r = new THREE.CylinderGeometry(0.215, 0.215, 0.2, 32);
    r.rotateZ(Math.PI / 2);
    r.translate(x, yWheel, z);
    add(slot, r, rim);
  }

  const cal: Calibration = {
    scale: 1,
    origin: [0, 0, 0],
    right: [1, 0, 0],
    up: [0, 1, 0],
    rear: [0, 0, 1],
    wheels: null,
    wheelDiameter: TIRE_R * 2,
    trackFront: TW * 2,
    ok: true,
    notes: ['procedural stand-in built from GM dimensions (no GLB loaded)'],
  };
  return finishModel({
    name: 'Procedural Colorado (fallback)',
    source: 'procedural',
    signature: 'procedural-v1',
    scene,
    parts,
    keyOf,
    cal,
    dims: { zFront: -0.96, zRear: zb1 + 0.12, halfWidth: 0.936, height: 1.79, wheelRadius: TIRE_R },
    notes: cal.notes,
    wheelNodeKeys: new Map(),
  });
}
