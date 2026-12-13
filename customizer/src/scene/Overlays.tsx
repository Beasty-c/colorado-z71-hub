import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { useStudio } from '../store/useStudio';
import { registry } from './registry';
import { ghostMaterial, highlightMaterial } from './materials';
import { liveGeometry } from '../sculpt/engine';
import { latticeIsZero } from '../sculpt/ffd';
import type { Slot } from './slots';

/** Translucent highlight over the selected slot (or picked meshes in the mapper). */
export function SelectionOverlay() {
  const selectedSlot = useStudio((s) => s.selectedSlot);
  const picked = useStudio((s) => s.pickedKeys);
  const mode = useStudio((s) => s.ui.mode);
  const stats = useStudio((s) => s.sculptStats);
  const partMap = useStudio((s) => s.partMap);
  const explode = useStudio((s) => s.build.explode);
  const stance = useStudio((s) => s.build.stance);
  const group = useMemo(() => new THREE.Group(), []);
  useEffect(() => {
    group.clear();
    const m = registry.model;
    if (!m) return;
    const parts =
      mode === 'map' && picked.length
        ? picked.map((k) => m.byKey.get(k)).filter((p) => !!p)
        : selectedSlot && selectedSlot !== 'unassigned'
          ? registry.meshesOf(selectedSlot)
          : picked.map((k) => m.byKey.get(k)).filter((p) => !!p);
    for (const p of parts) {
      if (!p.object.visible) continue;
      const o = new THREE.Mesh(liveGeometry(p), highlightMaterial);
      o.matrixAutoUpdate = false;
      o.matrix.copy(p.object.matrix);
      o.renderOrder = 5;
      o.raycast = () => {};
      group.add(o);
    }
  }, [group, selectedSlot, picked, mode, stats, partMap, explode, stance]);
  return <primitive object={group} />;
}

/** OEM ghost: wireframe of the pristine geometry for every panel being edited. */
export function GhostOverlay() {
  const ghost = useStudio((s) => s.ui.ghost);
  const stats = useStudio((s) => s.sculptStats);
  const sculpt = useStudio((s) => s.build.sculpt);
  const lattices = useStudio((s) => s.build.lattices);
  const selected = useStudio((s) => s.selectedSlot);
  const stance = useStudio((s) => s.build.stance);
  const group = useMemo(() => new THREE.Group(), []);
  useEffect(() => {
    group.clear();
    const m = registry.model;
    if (!ghost || !m) return;
    const slots = new Set<Slot>();
    for (const [s, l] of Object.entries(lattices)) if (!latticeIsZero(l)) slots.add(s as Slot);
    if (sculpt.bulgeL || sculpt.archRadiusL || sculpt.archHeightL) slots.add('fender_LF');
    if (sculpt.bulgeR || sculpt.archRadiusR || sculpt.archHeightR) slots.add('fender_RF');
    if (sculpt.cowl) slots.add('hood');
    if (sculpt.chop) slots.add('bumper_front');
    if (sculpt.rearArchHeight || sculpt.rearArchRadius) slots.add('bedside_L').add('bedside_R');
    if (selected && selected !== 'unassigned') slots.add(selected);
    for (const s of slots)
      for (const p of registry.meshesOf(s)) {
        const o = new THREE.Mesh(p.origGeometry, ghostMaterial);
        o.matrixAutoUpdate = false;
        o.matrix.copy(p.object.matrix);
        o.renderOrder = 6;
        o.raycast = () => {};
        group.add(o);
      }
  }, [group, ghost, stats, sculpt, lattices, selected, stance]);
  return <primitive object={group} />;
}

/** Click-to-pick without R3F pointer events (keeps hover raycasting off the 4,800-mesh model). */
export function Picker() {
  const { gl, camera, scene } = useThree();
  useEffect(() => {
    const el = gl.domElement;
    let down: { x: number; y: number } | null = null;
    const ray = new THREE.Raycaster();
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (!down || e.button !== 0) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 5) return;
      const st = useStudio.getState();
      if (st.ui.compare !== 'off') return;
      if (st.activeHandle !== null && (window as unknown as { __tcDragging?: boolean }).__tcDragging) return;
      const m = registry.model;
      if (!m) return;
      const r = el.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      scene.updateMatrixWorld();
      // lattice handles take priority
      const handles: THREE.Object3D[] = [];
      scene.traverse((o) => o.userData.latticeHandle !== undefined && o.visible && handles.push(o));
      const hh = ray.intersectObjects(handles, false);
      if (hh.length) {
        useStudio.setState({ activeHandle: hh[0].object.userData.latticeHandle as number });
        return;
      }
      const hits = ray.intersectObject(m.root, true).filter((h) => (h.object as THREE.Mesh).isMesh && h.object.visible);
      if (!hits.length) {
        if (st.ui.mode !== 'sculpt') st.select(null);
        else useStudio.setState({ activeHandle: null });
        return;
      }
      const part = m.byObject.get(hits[0].object);
      if (!part) return;
      const slot = part.slot;
      switch (st.ui.mode) {
        case 'map': {
          const keys = e.shiftKey ? Array.from(new Set([...st.pickedKeys, part.key])) : [part.key];
          useStudio.setState({ selectedKey: part.key, pickedKeys: keys, selectedSlot: slot });
          break;
        }
        case 'remove':
          if (slot !== 'unassigned') {
            st.removeSlot(slot);
            st.notify(`Pulled off ${slot} → Removed Parts tray`);
          } else st.notify('That mesh is unassigned. Map it to a slot first (Part Mapper).');
          break;
        default:
          st.select(slot, part.key);
      }
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
    };
  }, [gl, camera, scene]);
  return null;
}
