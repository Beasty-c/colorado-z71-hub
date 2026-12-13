/**
 * Front tyre rub check.
 *
 * Each front tyre is an analytic rounded cylinder (true calculator OD/width at
 * the drawn scale, posed by steer + compression). Every visible non-wheel
 * mesh whose bounds overlap the tyre is tested vertex-by-vertex (plus triangle
 * centroids) against the cylinder's signed distance. Negative = interference.
 * Approximation: contacts between vertices of very large triangles can be
 * missed, and the sheet-metal is the third-party mesh, not OEM CAD.
 */
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useStudio, type RubResult } from '../store/useStudio';
import { registry } from './registry';
import { useStance } from './TruckModel';
import { liveGeometry } from '../sculpt/engine';
import { solveStance, type WheelPose } from './stance';
import { DEFAULT_STANCE } from '../store/defaults';
import type { PartMesh } from './registry';

const WARN = 0.015; // m

function sdfTire(local: THREE.Vector3, R: number, hw: number, rr: number): number {
  const radial = Math.hypot(local.y, local.z);
  const qx = radial - (R - rr);
  const qy = Math.abs(local.x) - (hw - rr);
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  return out + Math.min(Math.max(qx, qy), 0) - rr;
}

/** Parts that already overlap the tyre in the stock, unlifted pose (brakes, hubs, artist overlaps): ignored. */
let baseline: { version: number; ignore: Set<string> } | null = null;
function stockOverlaps(version: number): Set<string> {
  if (baseline && baseline.version === version) return baseline.ignore;
  const m = registry.model;
  const ignore = new Set<string>();
  if (m) {
    const s0 = solveStance(m, { ...DEFAULT_STANCE });
    const v = new THREE.Vector3();
    for (const corner of ['FL', 'FR'] as const) {
      const w = s0.wheels[corner];
      const side = corner.endsWith('L') ? -1 : 1;
      const inv = w.procMatrix.clone().multiply(new THREE.Matrix4().makeScale(side, 1, 1)).invert();
      const R = w.diameter / 2, hw = w.width / 2;
      const box = new THREE.Box3().setFromCenterAndSize(w.center, new THREE.Vector3(R * 2 + 0.1, R * 2 + 0.1, R * 2 + 0.1));
      for (const p of m.parts as PartMesh[]) {
        if (p.isLine || p.slot.startsWith('wheel_') || !p.box.intersectsBox(box)) continue;
        const pa = p.origGeometry.getAttribute('position');
        for (let i = 0; i < pa.count; i++) {
          v.fromBufferAttribute(pa, i).applyMatrix4(inv);
          if (sdfTire(v, R, hw, Math.min(0.035, hw * 0.3)) < -0.004) {
            ignore.add(p.key);
            break;
          }
        }
      }
    }
  }
  baseline = { version, ignore };
  return ignore;
}

export function RubChecker() {
  const version = useStudio((s) => s.modelVersion);
  const on = useStudio((s) => s.build.stance.rubCheck);
  const sculptStats = useStudio((s) => s.sculptStats);
  const removed = useStudio((s) => s.build.removed);
  const partMap = useStudio((s) => s.partMap);
  const explode = useStudio((s) => s.build.explode);
  const stance = useStance();
  const points = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 7, sizeAttenuation: false, vertexColors: true, depthTest: false, transparent: true }));
    p.renderOrder = 20;
    p.frustumCulled = false;
    return p;
  }, []);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const m = registry.model;
      if (!m || !stance || !on || explode > 0) {
        points.geometry.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
        useStudio.setState({ rub: [] });
        return;
      }
      const pos: number[] = [], col: number[] = [];
      const results: RubResult[] = [];
      const tmp = new THREE.Vector3(), loc = new THREE.Vector3();
      const tri = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      for (const corner of ['FL', 'FR'] as const) {
        const w: WheelPose = stance.wheels[corner];
        const R = w.diameter / 2, hw = w.width / 2, rr = Math.min(0.035, hw * 0.3);
        // tyre local frame (axis = X): procMatrix carries a side mirror, undo it before inverting
        const side = corner.endsWith('L') ? -1 : 1;
        const toLocal = w.procMatrix.clone().multiply(new THREE.Matrix4().makeScale(side, 1, 1)).invert();
        const tireBox = new THREE.Box3().setFromCenterAndSize(w.center, new THREE.Vector3(R * 2 + 0.2, R * 2 + 0.2, R * 2 + 0.2));
        let minD = Infinity, contacts = 0, nearest = '—';
        const ignore = stockOverlaps(version);
        for (const p of m.parts) {
          if (p.isLine || !p.object.visible || p.slot.startsWith('wheel_')) continue;
          if (p.slot !== 'unassigned' && removed.includes(p.slot)) continue;
          if (ignore.has(p.key)) continue;
          const wb = p.box.clone().applyMatrix4(p.object.matrix);
          if (!wb.intersectsBox(tireBox)) continue;
          const g = liveGeometry(p);
          const pa = g.getAttribute('position');
          const M = p.object.matrix;
          const test = (v: THREE.Vector3) => {
            loc.copy(v).applyMatrix4(M);
            const world = loc.clone();
            loc.applyMatrix4(toLocal);
            const d = sdfTire(loc, R, hw, rr);
            if (d < minD) {
              minD = d;
              nearest = p.slot;
            }
            if (d < WARN) {
              pos.push(world.x, world.y, world.z);
              if (d < 0) {
                col.push(1, 0.1, 0.1);
                contacts++;
              } else col.push(1, 0.6, 0.1);
            }
          };
          for (let i = 0; i < pa.count; i++) test(tmp.fromBufferAttribute(pa, i));
          const idx = g.index;
          const nt = idx ? idx.count / 3 : pa.count / 3;
          for (let t = 0; t < nt; t++) {
            for (let k = 0; k < 3; k++) tri[k].fromBufferAttribute(pa, idx ? idx.getX(t * 3 + k) : t * 3 + k);
            test(tmp.copy(tri[0]).add(tri[1]).add(tri[2]).multiplyScalar(1 / 3));
          }
        }
        results.push({ corner, clearance: (minD === Infinity ? 0.25 : minD) * 1000, contacts, nearest });
      }
      points.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      points.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      points.geometry.computeBoundingSphere();
      useStudio.setState({ rub: results });
    }, 120);
    return () => clearTimeout(timer.current);
  }, [on, stance, sculptStats, removed, partMap, explode, points, version]);

  return <primitive object={points} />;
}
