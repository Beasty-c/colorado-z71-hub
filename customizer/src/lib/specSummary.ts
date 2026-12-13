/**
 * Live spec summary from GM published numbers + the build's deltas.
 * These are computed from GM data (not measured off the third-party mesh).
 */
import { GM } from './truckSpecs';
import { STOCK_TIRE, trackWidthMm } from './tires';
import type { BuildConfig } from '../store/types';

export interface SpecSummary {
  tireDiameter: number;
  tireWidth: number;
  deltaRadius: number;
  groundClearanceFront: number;
  groundClearanceRear: number;
  groundClearanceMin: number;
  overallHeight: number;
  trackWidth: number;
  overallWidthAtTires: number;
  fenderBulge: number;
  approachAngle: number;
  pitchDeg: number;
  revsPerMileChange: number;
  speedoErrorPct: number;
}

/** Bumper lower-corner height implied by the stock 17.4° approach angle (bisection). */
function stockBumperCorner() {
  const R = STOCK_TIRE.diameter / 2;
  const z = -GM.frontOverhang;
  let lo = 0, hi = 900;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (approach(mid, z, R) < GM.approachAngleDeg) lo = mid;
    else hi = mid;
  }
  return { z, h: (lo + hi) / 2 };
}

function approach(hCorner: number, zCorner: number, R: number): number {
  // angle of the line through the bumper corner tangent to the tyre circle (centre (0,R))
  const dz = -zCorner, dy = hCorner - R;
  const d = Math.hypot(dz, dy);
  if (d <= R) return 90;
  const phi = Math.atan2(dy, dz); // downward angle from corner to tyre centre
  const half = Math.asin(R / d);
  return ((phi + half) * 180) / Math.PI;
}

export function computeSpecs(b: BuildConfig): SpecSummary {
  const s = b.stance;
  const D = s.tireDiameter;
  const dR = (D - STOCK_TIRE.diameter) / 2;
  const gcF = GM.groundClearanceFront + dR + s.liftFront;
  const gcR = GM.minGroundClearance + dR; // rear solid axle: lift does not raise the diff
  const roofLift = s.liftFront + (s.liftRear - s.liftFront) * (2.0 / 3.2588);
  let height = GM.overallHeight + dR + roofLift;
  if (b.accessories.roofRack) height += 110;
  if (b.accessories.lightBarRoof) height += b.accessories.roofRack ? 70 : 90;
  const track = trackWidthMm(GM.trackFront, GM.stockWheel.offsetMm, s.wheelOffset);
  const bulge = Math.max(b.sculpt.bulgeL, b.sculpt.bulgeR);
  const corner = stockBumperCorner();
  const chopRaise = Math.tan((b.sculpt.chop * Math.PI) / 180) * 250;
  const hCorner = corner.h + s.liftFront + dR + chopRaise * 0.35;
  const zCorner = corner.z + chopRaise;
  let appr = approach(hCorner, zCorner, D / 2);
  if (b.accessories.frontBumper === 'prerunner') appr += 6;
  if (b.accessories.frontBumper === 'plate') appr += 9;
  const pitch = (Math.atan2(s.liftRear - s.liftFront, GM.wheelbase) * 180) / Math.PI;
  const revsStock = 63360 / ((STOCK_TIRE.diameter / 25.4) * Math.PI);
  const revs = 63360 / ((D / 25.4) * Math.PI);
  return {
    tireDiameter: D,
    tireWidth: s.tireWidth,
    deltaRadius: dR,
    groundClearanceFront: gcF,
    groundClearanceRear: gcR,
    groundClearanceMin: Math.min(gcF, gcR),
    overallHeight: height,
    trackWidth: track,
    overallWidthAtTires: track + s.tireWidth,
    fenderBulge: bulge,
    approachAngle: appr,
    pitchDeg: pitch,
    revsPerMileChange: revs - revsStock,
    speedoErrorPct: (D / STOCK_TIRE.diameter - 1) * 100,
  };
}
