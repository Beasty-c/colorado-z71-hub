/**
 * Truck frame calibration.
 *
 * "Truck frame" (used everywhere in the app, metres):
 *   x = lateral, +x passenger / right, -x driver / left, 0 = centreline
 *   y = up, 0 = ground under the stock tyres
 *   z = longitudinal, 0 = front axle, +z rearward
 * This is right-handed, so it maps straight onto Three.js.
 *
 * The loaded model is arbitrary (SketchUp export, unknown units). We find the
 * four wheels from bounding boxes, pick which axle is the front (the roof sits
 * closer to the front axle on a pickup), and scale so the axle spacing equals
 * the 3,258.8 mm wheelbase.
 */
import { GM } from '../lib/truckSpecs';

export type Vec3 = [number, number, number];

export interface BoxRec {
  key: string;
  min: Vec3;
  max: Vec3;
  /** number of vertices in subtree (triangles only) */
  verts: number;
  depth: number;
}

export interface WheelHit {
  key: string;
  center: Vec3;
  diameter: number;
  width: number;
}

export interface Calibration {
  /** model units -> metres */
  scale: number;
  /** model-space origin of the truck frame (front axle centre on ground) */
  origin: Vec3;
  /** unit vectors in model space */
  right: Vec3;
  up: Vec3;
  rear: Vec3;
  wheels: { FL: WheelHit; FR: WheelHit; RL: WheelHit; RR: WheelHit } | null;
  /** measured in truck frame, metres */
  wheelDiameter: number;
  trackFront: number;
  ok: boolean;
  notes: string[];
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const center = (r: BoxRec): Vec3 => [(r.min[0] + r.max[0]) / 2, (r.min[1] + r.max[1]) / 2, (r.min[2] + r.max[2]) / 2];
const size = (r: BoxRec): Vec3 => [r.max[0] - r.min[0], r.max[1] - r.min[1], r.max[2] - r.min[2]];

/**
 * @param nodes bounding boxes of every node/group in model space (Y up assumed, glTF convention)
 * @param total bounding box of the whole model
 * @param roofPeak model-space point of the highest vertex region (centre of top 3% of boxes)
 */
export function calibrate(nodes: BoxRec[], total: BoxRec, roofPeakZX: { x: number; z: number }): Calibration {
  const notes: string[] = [];
  const ts = size(total);
  // length axis = longer horizontal axis
  const lenAxis = ts[0] > ts[2] ? 0 : 2;
  const latAxis = lenAxis === 0 ? 2 : 0;
  const L = ts[lenAxis];
  const ground = total.min[1];
  const up: Vec3 = [0, 1, 0];

  // wheel candidates: round in the (up, length) plane, sitting on the ground
  const cands = nodes.filter((n) => {
    const s = size(n);
    const d = Math.max(s[1], s[lenAxis]);
    if (d < 0.1 * L || d > 0.3 * L) return false;
    if (Math.abs(s[1] - s[lenAxis]) / d > 0.12) return false;
    if (s[latAxis] > 0.6 * d || s[latAxis] < 0.12 * d) return false;
    if (n.min[1] - ground > 0.08 * d) return false;
    return n.verts > 200;
  });

  const midLen = (total.min[lenAxis] + total.max[lenAxis]) / 2;
  const midLat = (total.min[latAxis] + total.max[latAxis]) / 2;
  const quad = (n: BoxRec) => {
    const c = center(n);
    return `${c[lenAxis] < midLen ? 'a' : 'b'}${c[latAxis] < midLat ? '0' : '1'}`;
  };
  const best: Record<string, BoxRec> = {};
  for (const c of cands) {
    const q = quad(c);
    const cur = best[q];
    // prefer the biggest (outermost) qualifying group, then shallower depth
    if (!cur || c.verts > cur.verts * 1.05 || (Math.abs(c.verts - cur.verts) <= cur.verts * 0.05 && c.depth < cur.depth)) best[q] = c;
  }

  const have = ['a0', 'a1', 'b0', 'b1'].every((q) => best[q]);
  let lenUnit: Vec3 = [0, 0, 0];
  lenUnit[lenAxis] = 1;
  if (!have) {
    notes.push(`wheel detection found ${Object.keys(best).length}/4 wheels; using proportional fallback`);
    // fallback: assume wheelbase ≈ 60% of length, front at max of length axis
    const scale = GM.overallLength / 1000 / L;
    const rear: Vec3 = [0, 0, 0];
    rear[lenAxis] = -1;
    const right = cross(neg(rear), up);
    const origin: Vec3 = [0, ground, 0];
    origin[lenAxis] = total.max[lenAxis] - (GM.frontOverhang / 1000) / scale;
    origin[latAxis] = midLat;
    return {
      scale,
      origin,
      right,
      up,
      rear,
      wheels: null,
      wheelDiameter: 0.763,
      trackFront: GM.trackFront / 1000,
      ok: false,
      notes,
    };
  }

  const wc = (q: string) => center(best[q]);
  const axleA = (wc('a0')[lenAxis] + wc('a1')[lenAxis]) / 2;
  const axleB = (wc('b0')[lenAxis] + wc('b1')[lenAxis]) / 2;
  const roofLen = lenAxis === 0 ? roofPeakZX.x : roofPeakZX.z;
  const frontIsA = Math.abs(roofLen - axleA) < Math.abs(roofLen - axleB);
  const frontAxle = frontIsA ? axleA : axleB;
  const rearAxle = frontIsA ? axleB : axleA;
  const rear: Vec3 = [0, 0, 0];
  rear[lenAxis] = Math.sign(rearAxle - frontAxle);
  const forward = neg(rear);
  const right = cross(forward, up);
  const scale = GM.wheelbase / 1000 / Math.abs(rearAxle - frontAxle);

  const hit = (q: string): WheelHit => {
    const n = best[q];
    const s = size(n);
    return { key: n.key, center: center(n), diameter: Math.max(s[1], s[lenAxis]), width: s[latAxis] };
  };
  const fq = frontIsA ? 'a' : 'b';
  const rq = frontIsA ? 'b' : 'a';
  // which lateral index is +right?
  const rightIs1 = right[latAxis] > 0;
  const R = rightIs1 ? '1' : '0';
  const Lq = rightIs1 ? '0' : '1';
  const wheels = { FL: hit(fq + Lq), FR: hit(fq + R), RL: hit(rq + Lq), RR: hit(rq + R) };
  const latCenter = (wheels.FL.center[latAxis] + wheels.FR.center[latAxis] + wheels.RL.center[latAxis] + wheels.RR.center[latAxis]) / 4;
  const wheelBottom = Math.min(...[best.a0, best.a1, best.b0, best.b1].map((n) => n.min[1]));
  const origin: Vec3 = [0, wheelBottom, 0];
  origin[lenAxis] = frontAxle;
  origin[latAxis] = latCenter;
  const diam = ((wheels.FL.diameter + wheels.FR.diameter + wheels.RL.diameter + wheels.RR.diameter) / 4) * scale;
  const track = Math.abs(wheels.FL.center[latAxis] - wheels.FR.center[latAxis]) * scale;
  notes.push(
    `wheels found; front axle at model ${lenAxis === 0 ? 'x' : 'z'}=${frontAxle.toFixed(2)}; scale ${(scale * 1000).toFixed(2)} mm/unit`,
    `model tyre measures ${(diam * 1000).toFixed(0)} mm OD; model front track ${(track * 1000).toFixed(0)} mm (GM 1586)`,
  );
  return { scale, origin, right, up, rear, wheels, wheelDiameter: diam, trackFront: track, ok: true, notes };
}

function neg(a: Vec3): Vec3 {
  return [-a[0], -a[1], -a[2]];
}

/** Model-space point -> truck frame metres. */
export function toTruck(cal: Calibration, p: Vec3): Vec3 {
  const d = sub(p, cal.origin);
  return [dot(d, cal.right) * cal.scale, dot(d, cal.up) * cal.scale, dot(d, cal.rear) * cal.scale];
}

/** Column-major 4x4 matrix (Three.js Matrix4.elements order) for model -> truck frame. */
export function truckMatrix(cal: Calibration): number[] {
  const s = cal.scale;
  const r = cal.right, u = cal.up, b = cal.rear;
  const o = cal.origin;
  // rows of rotation are right, up, rear (scaled)
  const tx = -dot(r, o) * s, ty = -dot(u, o) * s, tz = -dot(b, o) * s;
  return [r[0] * s, u[0] * s, b[0] * s, 0, r[1] * s, u[1] * s, b[1] * s, 0, r[2] * s, u[2] * s, b[2] * s, 0, tx, ty, tz, 1];
}

/** Transform a model-space box to an axis-aligned truck-frame box (8-corner). */
export function boxToTruck(cal: Calibration, min: Vec3, max: Vec3): { min: Vec3; max: Vec3 } {
  const mn: Vec3 = [Infinity, Infinity, Infinity];
  const mx: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < 8; i++) {
    const p: Vec3 = [i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]];
    const t = toTruck(cal, p);
    for (let k = 0; k < 3; k++) {
      mn[k] = Math.min(mn[k], t[k]);
      mx[k] = Math.max(mx[k], t[k]);
    }
  }
  return { min: mn, max: mx };
}
