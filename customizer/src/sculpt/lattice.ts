import { useStudio } from '../store/useStudio';
import type { Lattice } from '../store/types';
import { mirrorSlot, slotSide, type Slot } from '../scene/slots';
import { emptyLattice } from './ffd';

export function defaultDims(slot: Slot): [number, number, number] {
  return /fender|bumper|hood|bedside/.test(slot) ? [4, 3, 3] : [3, 3, 3];
}

export function getLattice(slot: Slot): Lattice {
  return useStudio.getState().build.lattices[slot] ?? emptyLattice(defaultDims(slot));
}

function mirrorIndex(dims: [number, number, number], idx: number): number {
  const [nx, ny] = dims;
  const i = idx % nx;
  const j = Math.floor(idx / nx) % ny;
  const k = Math.floor(idx / (nx * ny));
  return nx - 1 - i + nx * (j + ny * k);
}

/** Move one handle; mirrors across X=0 when the symmetry lock is on. */
export function setHandle(slot: Slot, idx: number, off: [number, number, number]) {
  const st = useStudio.getState();
  const sym = st.build.symmetry;
  const lat = getLattice(slot);
  const l: Lattice = { dims: lat.dims, offsets: lat.offsets.slice() };
  l.offsets[idx * 3] = off[0];
  l.offsets[idx * 3 + 1] = off[1];
  l.offsets[idx * 3 + 2] = off[2];
  const lattices = { ...st.build.lattices, [slot]: l };
  if (sym) {
    const partner = mirrorSlot(slot);
    const mi = mirrorIndex(l.dims, idx);
    if (partner) {
      const pl0 = st.build.lattices[partner];
      const pl: Lattice = pl0 && pl0.dims.join() === l.dims.join() ? { dims: pl0.dims, offsets: pl0.offsets.slice() } : emptyLattice(l.dims);
      pl.offsets[mi * 3] = -off[0];
      pl.offsets[mi * 3 + 1] = off[1];
      pl.offsets[mi * 3 + 2] = off[2];
      lattices[partner] = pl;
    } else if (slotSide(slot) === 0) {
      if (mi === idx) l.offsets[idx * 3] = 0;
      else {
        l.offsets[mi * 3] = -off[0];
        l.offsets[mi * 3 + 1] = off[1];
        l.offsets[mi * 3 + 2] = off[2];
      }
    }
  }
  useStudio.setState({ build: { ...st.build, lattices } });
}

export function resetLattice(slot: Slot, dims?: [number, number, number]) {
  const st = useStudio.getState();
  const lattices = { ...st.build.lattices };
  const d = dims ?? lattices[slot]?.dims ?? defaultDims(slot);
  lattices[slot] = emptyLattice(d);
  const partner = mirrorSlot(slot);
  if (st.build.symmetry && partner) lattices[partner] = emptyLattice(d);
  useStudio.setState({ build: { ...st.build, lattices } });
}
