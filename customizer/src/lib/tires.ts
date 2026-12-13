/** Tire and wheel math. Everything returned in millimetres. */
export interface TireSpec {
  /** section width mm */
  width: number;
  /** overall diameter mm */
  diameter: number;
  rimIn: number;
  label: string;
}

export interface TirePreset {
  id: string;
  label: string;
  /** metric (width/aspect) or flotation (diameter x width inches) */
  kind: 'metric' | 'flotation';
  a: number;
  b: number;
  rimIn: number;
}

export const TIRE_PRESETS: TirePreset[] = [
  { id: '255/65R17', label: '255/65R17 (stock Z71)', kind: 'metric', a: 255, b: 65, rimIn: 17 },
  { id: '265/70R17', label: '265/70R17 (planned)', kind: 'metric', a: 265, b: 70, rimIn: 17 },
  { id: '285/70R17', label: '285/70R17', kind: 'metric', a: 285, b: 70, rimIn: 17 },
  { id: '33x12.5R17', label: '33x12.50R17', kind: 'flotation', a: 33, b: 12.5, rimIn: 17 },
  { id: '35x12.5R17', label: '35x12.50R17', kind: 'flotation', a: 35, b: 12.5, rimIn: 17 },
];

export function tireFromPreset(p: TirePreset): TireSpec {
  return p.kind === 'metric' ? metricTire(p.a, p.b, p.rimIn) : flotationTire(p.a, p.b, p.rimIn);
}

export function metricTire(widthMm: number, aspect: number, rimIn: number): TireSpec {
  const sidewall = (widthMm * aspect) / 100;
  return {
    width: widthMm,
    diameter: rimIn * 25.4 + 2 * sidewall,
    rimIn,
    label: `${widthMm}/${aspect}R${rimIn}`,
  };
}

export function flotationTire(diaIn: number, widthIn: number, rimIn: number): TireSpec {
  return { width: widthIn * 25.4, diameter: diaIn * 25.4, rimIn, label: `${diaIn}x${widthIn}R${rimIn}` };
}

export const STOCK_TIRE = metricTire(255, 65, 17);

export interface WheelSpec {
  diameterIn: number;
  widthIn: number;
  offsetMm: number;
  style: WheelStyle;
}

export type WheelStyle = 'stock_z71' | 'steelie_dwindow' | 'machined_lip' | 'beadlock';

export const WHEEL_STYLES: { id: WheelStyle; label: string }[] = [
  { id: 'stock_z71', label: 'Stock Z71 (model wheel)' },
  { id: 'steelie_dwindow', label: 'Black D-window steelie' },
  { id: 'machined_lip', label: 'Machined-lip modular' },
  { id: 'beadlock', label: 'Matte off-road (sim. beadlock)' },
];

/** Track change from wheel offset: lower ET pushes the wheel centreline out. */
export function trackWidthMm(baseTrack: number, stockEt: number, et: number): number {
  return baseTrack + 2 * (stockEt - et);
}

/** Wheel lip (outer rim edge) position relative to the hub face, mm outboard. */
export function backspacingMm(w: WheelSpec): number {
  return (w.widthIn * 25.4) / 2 + 12.7 + w.offsetMm;
}
