import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CameraControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import { useStudio } from '../store/useStudio';
import type { Bookmark } from '../store/types';
import { registry } from './registry';

const DIRS: Record<Bookmark, [number, number, number]> = {
  front: [0, 0.12, -1],
  rear: [0, 0.12, 1],
  side: [-1, 0.05, 0],
  top: [0, 1, 0.0001],
  hero: [-0.85, 0.42, -1],
};

export function CameraRig() {
  const ortho = useStudio((s) => s.ui.ortho);
  const req = useStudio((s) => s.camRequest);
  const version = useStudio((s) => s.modelVersion);
  const ref = useRef<CameraControls>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const b: Bookmark = req?.bookmark ?? 'hero';
    const m = registry.model;
    const zc = m ? (m.dims.zFront + m.dims.zRear) / 2 : 1.7;
    const h = m ? m.dims.height : 1.8;
    const target = new THREE.Vector3(0, h * 0.45, zc);
    const d = new THREE.Vector3(...DIRS[b]).normalize().multiplyScalar(ortho ? 20 : b === 'side' || b === 'top' ? 11.5 : b === 'hero' ? 10 : 8.5);
    const p = target.clone().add(d);
    c.setLookAt(p.x, p.y, p.z, target.x, target.y, target.z, true);
    if (ortho) {
      const box = new THREE.Box3(new THREE.Vector3(-1.1, 0, m ? m.dims.zFront : -1), new THREE.Vector3(1.1, h + 0.1, m ? m.dims.zRear : 4.5));
      void c.fitToBox(box, true, { paddingTop: 0.3, paddingBottom: 0.3, paddingLeft: 0.3, paddingRight: 0.3 });
    }
  }, [req, ortho, version]);

  return (
    <>
      {ortho ? (
        <OrthographicCamera makeDefault position={[-12, 6, -12]} zoom={80} near={-100} far={200} />
      ) : (
        <PerspectiveCamera makeDefault position={[-6, 3.2, -6]} fov={35} near={0.05} far={200} />
      )}
      <CameraControls key={ortho ? 'o' : 'p'} ref={ref} makeDefault minDistance={1} maxDistance={40} dollyToCursor />
    </>
  );
}
