/** Trivariate Bernstein free-form deformation (Sederberg & Parry). */
import type { Lattice } from '../store/types';

const binom = (n: number, k: number) => {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
};

export function bernstein(n: number, t: number, out: Float64Array) {
  for (let i = 0; i <= n; i++) out[i] = binom(n, i) * Math.pow(t, i) * Math.pow(1 - t, n - i);
}

export function emptyLattice(dims: [number, number, number]): Lattice {
  return { dims, offsets: new Array(dims[0] * dims[1] * dims[2] * 3).fill(0) };
}

export function latticeIsZero(l: Lattice | undefined): boolean {
  return !l || l.offsets.every((v) => Math.abs(v) < 1e-7);
}

export interface Box {
  min: [number, number, number];
  max: [number, number, number];
}

/** Rest position of handle (i,j,k). */
export function handleRest(box: Box, dims: [number, number, number], i: number, j: number, k: number): [number, number, number] {
  const f = (a: number, n: number, ax: number) => box.min[ax] + (n > 1 ? a / (n - 1) : 0.5) * (box.max[ax] - box.min[ax]);
  return [f(i, dims[0], 0), f(j, dims[1], 1), f(k, dims[2], 2)];
}

/**
 * Returns a displacement function. Points outside the box get the displacement
 * of the nearest box point, faded to zero over `blend` metres (used for
 * coupled neighbours so seams stay closed).
 */
export function makeFFD(box: Box, l: Lattice, blend: number) {
  const [nx, ny, nz] = l.dims;
  const bx = new Float64Array(nx), by = new Float64Array(ny), bz = new Float64Array(nz);
  const size = [box.max[0] - box.min[0] || 1, box.max[1] - box.min[1] || 1, box.max[2] - box.min[2] || 1];
  const off = l.offsets;
  return (x: number, y: number, z: number, out: number[]): boolean => {
    let s = (x - box.min[0]) / size[0], t = (y - box.min[1]) / size[1], u = (z - box.min[2]) / size[2];
    let w = 1;
    if (s < 0 || s > 1 || t < 0 || t > 1 || u < 0 || u > 1) {
      const dx = Math.max(box.min[0] - x, 0, x - box.max[0]);
      const dy = Math.max(box.min[1] - y, 0, y - box.max[1]);
      const dz = Math.max(box.min[2] - z, 0, z - box.max[2]);
      const d = Math.hypot(dx, dy, dz);
      if (d >= blend) return false;
      const q = 1 - d / blend;
      w = q * q * (3 - 2 * q);
      s = Math.min(1, Math.max(0, s));
      t = Math.min(1, Math.max(0, t));
      u = Math.min(1, Math.max(0, u));
    }
    bernstein(nx - 1, s, bx);
    bernstein(ny - 1, t, by);
    bernstein(nz - 1, u, bz);
    let ox = 0, oy = 0, oz = 0;
    for (let k = 0; k < nz; k++) {
      for (let j = 0; j < ny; j++) {
        const wjk = by[j] * bz[k];
        if (wjk < 1e-9) continue;
        for (let i = 0; i < nx; i++) {
          const wt = bx[i] * wjk;
          const h = (i + nx * (j + ny * k)) * 3;
          ox += wt * off[h];
          oy += wt * off[h + 1];
          oz += wt * off[h + 2];
        }
      }
    }
    out[0] += ox * w;
    out[1] += oy * w;
    out[2] += oz * w;
    return true;
  };
}
