/**
 * Stock vs Modded compare. 'stock' swaps the scene to the pristine clone;
 * 'split' renders the left half stock and the right half modded each frame.
 */
import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import { useStudio } from '../store/useStudio';
import { registry } from './registry';

type GroupRef = React.RefObject<THREE.Group | null>;

function SplitRender({ modded }: { modded: GroupRef }) {
  useFrame(({ gl, scene, camera, size }) => {
    const m = registry.model;
    if (!m || !modded.current) {
      gl.render(scene, camera);
      return;
    }
    const w = size.width, h = size.height;
    gl.autoClear = false;
    gl.setScissorTest(false);
    gl.clear();
    gl.setScissorTest(true);
    m.stockRoot.visible = true;
    modded.current.visible = false;
    gl.setScissor(0, 0, w / 2, h);
    gl.render(scene, camera);
    m.stockRoot.visible = false;
    modded.current.visible = true;
    gl.setScissor(w / 2, 0, w / 2, h);
    gl.render(scene, camera);
    gl.setScissorTest(false);
    gl.autoClear = true;
  }, 1);
  return null;
}

export function CompareRenderer({ modded }: { modded: GroupRef }) {
  const compare = useStudio((s) => s.ui.compare);
  const version = useStudio((s) => s.modelVersion);
  const { scene } = useThree();

  useEffect(() => {
    const m = registry.model;
    if (!m) return;
    const g = modded.current;
    scene.add(m.stockRoot);
    m.stockRoot.visible = compare === 'stock';
    if (g) g.visible = compare !== 'stock';
    return () => {
      scene.remove(m.stockRoot);
      if (g) g.visible = true;
    };
  }, [compare, version, scene, modded]);

  return compare === 'split' ? <SplitRender modded={modded} /> : null;
}
