import { useEffect, useRef } from 'react';
import { useStudio } from '../store/useStudio';
import { runDeform, resetEngine } from '../sculpt/engine';
import { isSlot } from './slots';

/** Schedules deformation on the next animation frame; normals refresh when edits pause. */
export function SculptEngine() {
  const version = useStudio((s) => s.modelVersion);
  const partMap = useStudio((s) => s.partMap);
  const sculpt = useStudio((s) => s.build.sculpt);
  const lattices = useStudio((s) => s.build.lattices);
  const coupling = useStudio((s) => s.build.coupling);
  const selected = useStudio((s) => s.selectedSlot);
  const raf = useRef(0);
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => resetEngine(), [version]);

  useEffect(() => {
    const run = (normals: boolean) => {
      const st = useStudio.getState();
      const sel = selected && isSlot(selected) ? selected : null;
      const stats = runDeform(st.build, sel, normals);
      useStudio.setState({ sculptStats: { maxDisp: stats.maxDisp, verts: stats.verts } });
    };
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => run(false));
    clearTimeout(idle.current);
    idle.current = setTimeout(() => run(true), 180);
    return () => {
      cancelAnimationFrame(raf.current);
    };
  }, [version, partMap, sculpt, lattices, coupling, selected]);

  return null;
}
