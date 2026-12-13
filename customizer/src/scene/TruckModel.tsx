/**
 * Renders the loaded model and imperatively applies: slot resolution, removal,
 * explode, stance matrices, materials (finishes, wraps, blackout, mapper tints,
 * zebra), and line visibility. Avoids React re-rendering thousands of meshes.
 */
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useStudio } from '../store/useStudio';
import { registry } from './registry';
import { solveStance, explodeOffset, CORNER_SLOT, CORNERS } from './stance';
import { BLACKOUT_SLOTS, PAINT_SLOTS, type Slot } from './slots';
import { blackoutMaterial, mapperMaterial, paintMaterial, wrapOnOriginal, zebraMaterial } from './materials';
import type { WrapLayer } from '../store/types';

export function useStance() {
  const version = useStudio((s) => s.modelVersion);
  const stance = useStudio((s) => s.build.stance);
  return useMemo(() => (registry.model ? solveStance(registry.model, stance) : null), [version, stance]);
}

export function TruckModel() {
  const version = useStudio((s) => s.modelVersion);
  const partMap = useStudio((s) => s.partMap);
  const removed = useStudio((s) => s.build.removed);
  const explode = useStudio((s) => s.build.explode);
  const paint = useStudio((s) => s.build.paint);
  const slotPaint = useStudio((s) => s.build.slotPaint);
  const blackout = useStudio((s) => s.build.blackout);
  const wraps = useStudio((s) => s.build.wraps);
  const wheelStyle = useStudio((s) => s.build.stance.wheelStyle);
  const mapperColors = useStudio((s) => s.ui.mapperColors);
  const showEdges = useStudio((s) => s.ui.showEdges);
  const lighting = useStudio((s) => s.ui.lighting);
  const frontEnd = useStudio((s) => s.build.accessories.frontEnd);
  const frontBumper = useStudio((s) => s.build.accessories.frontBumper);
  const stance = useStance();
  const m = registry.model;

  // slot resolution
  useEffect(() => {
    registry.resolve(partMap);
  }, [partMap, version]);

  // visibility + matrices
  useEffect(() => {
    if (!m || !stance) return;
    const useModelWheels = wheelStyle === 'stock_z71' && m.source === 'glb';
    const boxCache = new Map<Slot, THREE.Box3 | null>();
    const hiddenByAddon = new Set<Slot>();
    if (frontEnd === 'squarebody') hiddenByAddon.add('grille').add('headlamp_L').add('headlamp_R');
    if (frontBumper !== 'stock') hiddenByAddon.add('bumper_front');
    for (const p of m.parts) {
      const slot = p.slot;
      const o = p.object;
      let visible = p.isLine ? showEdges : true;
      if (slot !== 'unassigned' && (removed.includes(slot) || hiddenByAddon.has(slot))) visible = false;
      const corner = CORNERS.find((c) => CORNER_SLOT[c] === slot);
      if (corner) {
        if (!useModelWheels) visible = false;
        o.matrix.copy(stance.wheels[corner].modelMatrix);
        if (explode > 0) {
          const side = corner.endsWith('L') ? -1 : 1;
          o.matrix.premultiply(new THREE.Matrix4().makeTranslation(side * explode * 0.9, 0, 0));
        }
      } else {
        o.matrix.copy(stance.body);
        if (explode > 0 && slot !== 'unassigned') {
          if (!boxCache.has(slot)) boxCache.set(slot, registry.slotBox(slot));
          const b = boxCache.get(slot);
          if (b) o.matrix.premultiply(new THREE.Matrix4().makeTranslation(...explodeOffset(m, slot, b, explode).toArray()));
        }
      }
      o.visible = visible;
      o.matrixWorldNeedsUpdate = true;
    }
  }, [m, stance, removed, explode, partMap, version, wheelStyle, showEdges, frontEnd, frontBumper]);

  // materials
  useEffect(() => {
    if (!m) return;
    const wrapsFor = (slot: Slot): WrapLayer[] =>
      wraps.filter((w) => w.target === slot || (w.target === 'body' && PAINT_SLOTS.includes(slot)));
    for (const p of m.parts) {
      if (p.isLine) continue;
      const mesh = p.object as THREE.Mesh;
      const slot = p.slot;
      let mat: THREE.Material | THREE.Material[] = p.origMaterial;
      if (mapperColors) mat = mapperMaterial(slot);
      else if (lighting === 'zebra') {
        const isGlass = slot === 'glass' || slot.startsWith('wheel_');
        if (!isGlass) mat = zebraMaterial();
      } else if (slot !== 'unassigned') {
        const w = wrapsFor(slot);
        if (blackout.on && BLACKOUT_SLOTS.includes(slot)) mat = blackoutMaterial(blackout.style);
        else if (slotPaint[slot]) mat = paintMaterial(slotPaint[slot]!, w);
        else if (paint && PAINT_SLOTS.includes(slot)) mat = paintMaterial(paint, w);
        else if (w.length) mat = wrapOnOriginal(p.origMaterial, w);
      }
      mesh.material = mat;
    }
  }, [m, partMap, version, paint, slotPaint, blackout, wraps, mapperColors, lighting]);

  if (!m) return null;
  return <primitive object={m.root} />;
}
