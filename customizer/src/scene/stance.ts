/**
 * Stance math: body lift / pitch, wheel placement, steering (Ackermann),
 * compression, explode offsets. Produces per-mesh matrices in the truck frame.
 */
import * as THREE from 'three';
import type { ModelData } from './registry';
import type { Slot } from './slots';
import type { StanceState } from '../store/types';
import { GM } from '../lib/truckSpecs';
import { STOCK_TIRE } from '../lib/tires';

export type Corner = 'FL' | 'FR' | 'RL' | 'RR';
export const CORNERS: Corner[] = ['FL', 'FR', 'RL', 'RR'];
export const CORNER_SLOT: Record<Corner, Slot> = { FL: 'wheel_FL', FR: 'wheel_FR', RL: 'wheel_RL', RR: 'wheel_RR' };
const KINGPIN_INBOARD = 0.1; // m, steering axis inboard of the wheel centreline (approx.)

export interface WheelPose {
  corner: Corner;
  /** new wheel centre, truck frame (m) */
  center: THREE.Vector3;
  /** steer angle (rad, + = nose to driver side) */
  steer: number;
  /** visual tyre OD and width (m), already including the model-scale factor k */
  diameter: number;
  width: number;
  /** rim diameter / width (m) at the same visual scale */
  rimDiameter: number;
  rimWidth: number;
  /** matrix to apply to the model's own wheel meshes */
  modelMatrix: THREE.Matrix4;
  /** matrix for a procedural wheel built at the origin with axis along X */
  procMatrix: THREE.Matrix4;
}

export interface StanceSolve {
  /** factor between drawn tyre and true tyre size (1 = true mm) */
  k: number;
  body: THREE.Matrix4;
  raiseFront: number;
  raiseRear: number;
  pitch: number;
  wheels: Record<Corner, WheelPose>;
  trackMm: number;
}

export function solveStance(m: ModelData, s: StanceState): StanceSolve {
  const modelD = m.modelTireDiameter; // m
  const k = s.modelTireIsStock && m.source === 'glb' ? modelD / (STOCK_TIRE.diameter / 1000) : 1;
  const D = (s.tireDiameter / 1000) * k;
  const W = (s.tireWidth / 1000) * k;
  const rimD = s.wheelDiameter * 0.0254 * k;
  const rimW = s.wheelWidth * 0.0254 * k;
  const dET = (GM.stockWheel.offsetMm - s.wheelOffset) / 1000;
  const wb = m.wheelCenters.RL.z - m.wheelCenters.FL.z || GM.wheelbase / 1000;

  const wheels = {} as Record<Corner, WheelPose>;
  const steerRad = (s.steer * Math.PI) / 180;
  const track = Math.abs(m.wheelCenters.FR.x - m.wheelCenters.FL.x);
  // Ackermann: inner wheel gets the full input
  const outer = steerRad === 0 ? 0 : Math.sign(steerRad) * Math.atan(wb / (wb / Math.tan(Math.abs(steerRad)) + track));
  for (const c of CORNERS) {
    const mc = m.wheelCenters[c];
    const side = c.endsWith('L') ? -1 : 1;
    const front = c.startsWith('F');
    const center = new THREE.Vector3(mc.x + side * dET, D / 2 + (front ? s.compress / 1000 : 0), mc.z);
    let steer = 0;
    if (front && steerRad !== 0) {
      const inner = steerRad > 0 ? side < 0 : side > 0; // left turn: driver side is inner
      steer = inner ? steerRad : outer;
    }
    const pivot = new THREE.Vector3(mc.x - side * KINGPIN_INBOARD, center.y, mc.z);
    const steerM = new THREE.Matrix4()
      .makeTranslation(pivot.x, pivot.y, pivot.z)
      .multiply(new THREE.Matrix4().makeRotationY(steer))
      .multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));
    const sD = D / modelD;
    const modelW = (m.cal.wheels?.FL.width ?? 0) * m.cal.scale || W;
    const sW = W / Math.max(0.05, modelW * (s.modelTireIsStock ? 1 : 1));
    const modelMatrix = steerM
      .clone()
      .multiply(new THREE.Matrix4().makeTranslation(center.x, center.y, center.z))
      .multiply(new THREE.Matrix4().makeScale(sW, sD, sD))
      .multiply(new THREE.Matrix4().makeTranslation(-mc.x, -mc.y, -mc.z));
    const procMatrix = steerM
      .clone()
      .multiply(new THREE.Matrix4().makeTranslation(center.x, center.y, center.z))
      .multiply(new THREE.Matrix4().makeScale(side, 1, 1));
    wheels[c] = { corner: c, center, steer, diameter: D, width: W, rimDiameter: rimD, rimWidth: rimW, modelMatrix, procMatrix };
  }
  const dFront = D / 2 - m.wheelCenters.FL.y;
  const dRear = D / 2 - m.wheelCenters.RL.y;
  const raiseFront = s.liftFront / 1000 + dFront;
  const raiseRear = s.liftRear / 1000 + dRear;
  const pitch = -Math.atan2(raiseRear - raiseFront, wb);
  const yc = m.wheelCenters.FL.y;
  const body = new THREE.Matrix4()
    .makeTranslation(0, raiseFront + yc, 0)
    .multiply(new THREE.Matrix4().makeRotationX(pitch))
    .multiply(new THREE.Matrix4().makeTranslation(0, -yc, 0));
  return { k, body, raiseFront, raiseRear, pitch, wheels, trackMm: GM.trackFront + 2 * dET * 1000 };
}

/** Explode offset for a slot (m). */
export function explodeOffset(m: ModelData, slot: Slot, box: THREE.Box3, amount: number): THREE.Vector3 {
  if (amount <= 0) return new THREE.Vector3();
  const c = box.getCenter(new THREE.Vector3());
  const wb = m.wheelCenters.RL.z;
  const ctr = new THREE.Vector3(0, m.dims.height * 0.45, wb * 0.45);
  const d = c.sub(ctr);
  if (slot.startsWith('wheel_')) d.set(Math.sign(d.x), 0, 0);
  else if (slot === 'hood' || slot === 'cab' || slot === 'glass') d.y = Math.abs(d.y) + 0.5;
  else d.x *= 2.2;
  if (d.lengthSq() < 1e-6) d.set(0, 1, 0);
  return d.normalize().multiplyScalar(amount * 0.9);
}
