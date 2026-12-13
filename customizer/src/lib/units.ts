export type Units = 'metric' | 'imperial';

/** Format a length given in millimetres. */
export function fmtLen(mm: number, units: Units, digits = 0): string {
  if (!Number.isFinite(mm)) return '—';
  if (units === 'metric') {
    return Math.abs(mm) >= 1000 && digits === 0 ? `${(mm / 1000).toFixed(3)} m` : `${mm.toFixed(digits)} mm`;
  }
  const inches = mm / 25.4;
  return `${inches.toFixed(Math.max(1, digits))}″`;
}

export function fmtDelta(mm: number, units: Units): string {
  const s = mm >= 0 ? '+' : '−';
  const v = Math.abs(mm);
  return units === 'metric' ? `${s}${v.toFixed(1)} mm` : `${s}${(v / 25.4).toFixed(2)}″`;
}

export const IN = 25.4;
