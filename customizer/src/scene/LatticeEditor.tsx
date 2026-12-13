import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { TransformControls } from '@react-three/drei';
import { useStudio } from '../store/useStudio';
import { latticeBox } from '../sculpt/engine';
import { getLattice, setHandle } from '../sculpt/lattice';
import { handleRest } from '../sculpt/ffd';
import { isSlot } from './slots';
import { useStance } from './TruckModel';

const handleMat = new THREE.MeshBasicMaterial({ color: '#f472b6', depthTest: false, transparent: true });
const handleActive = new THREE.MeshBasicMaterial({ color: '#facc15', depthTest: false, transparent: true });
const lineMat = new THREE.LineBasicMaterial({ color: '#f472b6', transparent: true, opacity: 0.55, depthTest: false });
const sphere = new THREE.SphereGeometry(0.022, 12, 8);

/** FFD control lattice for the selected panel in Sculpt mode, with TransformControls on the active handle. */
export function LatticeEditor() {
  const mode = useStudio((s) => s.ui.mode);
  const visible = useStudio((s) => s.ui.latticeVisible);
  const slot = useStudio((s) => s.selectedSlot);
  const lattices = useStudio((s) => s.build.lattices);
  const active = useStudio((s) => s.activeHandle);
  const partMap = useStudio((s) => s.partMap);
  const stance = useStance();
  const [handleObj, setHandleObj] = useState<THREE.Object3D | null>(null);
  const handles = useRef<THREE.Mesh[]>([]);
  const dragging = useRef(false);

  const s = slot && isSlot(slot) ? slot : null;
  const box = useMemo(() => (s ? latticeBox(s) : null), [s, partMap]);
  const lat = s ? (lattices[s] ?? getLattice(s)) : null;

  const pts = useMemo(() => {
    if (!s || !box || !lat) return [] as THREE.Vector3[];
    const [nx, ny, nz] = lat.dims;
    const out: THREE.Vector3[] = [];
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const idx = i + nx * (j + ny * k);
          const r = handleRest(box, lat.dims, i, j, k);
          out.push(new THREE.Vector3(r[0] + lat.offsets[idx * 3], r[1] + lat.offsets[idx * 3 + 1], r[2] + lat.offsets[idx * 3 + 2]));
        }
    return out;
  }, [s, box, lat]);

  const lines = useMemo(() => {
    if (!lat || !pts.length) return null;
    const [nx, ny, nz] = lat.dims;
    const seg: number[] = [];
    const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const a = pts[id(i, j, k)];
          if (i + 1 < nx) seg.push(...a.toArray(), ...pts[id(i + 1, j, k)].toArray());
          if (j + 1 < ny) seg.push(...a.toArray(), ...pts[id(i, j + 1, k)].toArray());
          if (k + 1 < nz) seg.push(...a.toArray(), ...pts[id(i, j, k + 1)].toArray());
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    return g;
  }, [pts, lat]);

  useEffect(() => {
    setHandleObj(active !== null ? (handles.current[active] ?? null) : null);
  }, [active, pts]);

  if (mode !== 'sculpt' || !visible || !s || !box || !lat || !stance) return null;

  const onChange = () => {
    if (active === null || !handleObj || !dragging.current) return;
    const [nx, ny] = lat.dims;
    const i = active % nx, j = Math.floor(active / nx) % ny, k = Math.floor(active / (nx * ny));
    const r = handleRest(box, lat.dims, i, j, k);
    setHandle(s, active, [handleObj.position.x - r[0], handleObj.position.y - r[1], handleObj.position.z - r[2]]);
  };

  return (
    <group matrixAutoUpdate={false} matrix={stance.body}>
      {lines && <lineSegments geometry={lines} material={lineMat} renderOrder={10} />}
      {pts.map((p, idx) => (
        <mesh
          key={idx}
          ref={(m) => {
            if (m) handles.current[idx] = m;
          }}
          geometry={sphere}
          material={idx === active ? handleActive : handleMat}
          position={p}
          renderOrder={11}
          userData={{ latticeHandle: idx }}
        />
      ))}
      {handleObj && (
        <TransformControls
          object={handleObj}
          mode="translate"
          size={0.6}
          onMouseDown={() => {
            dragging.current = true;
            (window as unknown as { __tcDragging?: boolean }).__tcDragging = true;
          }}
          onMouseUp={() => {
            dragging.current = false;
            setTimeout(() => ((window as unknown as { __tcDragging?: boolean }).__tcDragging = false), 50);
          }}
          onObjectChange={onChange}
        />
      )}
    </group>
  );
}
