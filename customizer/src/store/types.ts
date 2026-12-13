import type { Slot, SlotOrNone } from '../scene/slots';
import type { Units } from '../lib/units';
import type { WheelStyle } from '../lib/tires';

export type Finish = 'gloss' | 'satin' | 'matte' | 'metallic' | 'bedliner' | 'brushed' | 'chrome' | 'primer';
export const FINISHES: { id: Finish; label: string }[] = [
  { id: 'gloss', label: 'Gloss' },
  { id: 'satin', label: 'Satin' },
  { id: 'matte', label: 'Matte' },
  { id: 'metallic', label: 'Metallic flake' },
  { id: 'bedliner', label: 'Textured bedliner' },
  { id: 'brushed', label: 'Brushed aluminium' },
  { id: 'chrome', label: 'Chrome' },
  { id: 'primer', label: 'Raw fibreglass / primer' },
];

export interface PaintSpec {
  color: string;
  finish: Finish;
}

export type WrapMapping = 'triplanar' | 'side' | 'top' | 'front' | 'uv';
export interface WrapLayer {
  id: string;
  name: string;
  /** 'body' = all paint slots */
  target: 'body' | Slot;
  /** data URL (uploaded) or generated preset id */
  src: string;
  scale: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  mapping: WrapMapping;
  opacity: number;
  /** repeat the image (true) or place it once as a decal (false) */
  tile: boolean;
}

export interface SculptParams {
  /** fender bulge / flare width per side, mm outward */
  bulgeL: number;
  bulgeR: number;
  /** front arch opening radius delta, mm (per side) */
  archRadiusL: number;
  archRadiusR: number;
  /** front arch raise, mm */
  archHeightL: number;
  archHeightR: number;
  /** rear (bedside) arch radius / raise, mm, both sides */
  rearArchRadius: number;
  rearArchHeight: number;
  /** hood cowl rise, mm */
  cowl: number;
  /** bumper chop/approach angle, degrees of extra rake */
  chop: number;
}

export interface Lattice {
  dims: [number, number, number];
  /** handle offsets, metres, flat [dx,dy,dz]*n, index = i + nx*(j + ny*k) */
  offsets: number[];
}

export interface StanceState {
  liftFront: number; // mm
  liftRear: number; // mm
  tirePreset: string; // preset id or 'custom'
  tireWidth: number; // mm
  tireDiameter: number; // mm
  tireRim: number; // in
  wheelDiameter: number; // in
  wheelWidth: number; // in
  wheelOffset: number; // mm
  wheelStyle: WheelStyle;
  steer: number; // deg, + = left turn (wheels point toward driver side)
  compress: number; // mm, + compression / - droop (front)
  /** treat the model's baked tyre as the stock 255/65R17 (keeps model wheel-well relationship) */
  modelTireIsStock: boolean;
  rubCheck: boolean;
}

export interface AccessoryState {
  bedCover: 'none' | 'trifold' | 'rollup' | 'retrax' | 'shell';
  shellColorMatch: boolean;
  frontBumper: 'stock' | 'prerunner' | 'plate';
  skid: boolean;
  sliders: 'none' | 'rock' | 'steps';
  flares: 'none' | 'pocket' | 'smooth';
  hoodScoop: boolean;
  roofRack: boolean;
  frontEnd: 'stock' | 'squarebody';
  lightBarRoof: boolean;
  lightBarBumper: boolean;
}

export type LightingMode = 'overcast' | 'sun' | 'zebra' | 'night';
export interface LightsState {
  headlights: boolean;
  drl: boolean;
  fogs: boolean;
  lightbars: boolean;
}

export type Bookmark = 'front' | 'rear' | 'side' | 'top' | 'hero';

/** Everything that defines a build (saved in presets). */
export interface BuildConfig {
  removed: Slot[];
  explode: number;
  symmetry: boolean;
  coupling: boolean;
  sculpt: SculptParams;
  lattices: Partial<Record<Slot, Lattice>>;
  /** null = keep the model's own materials */
  paint: PaintSpec | null;
  slotPaint: Partial<Record<Slot, PaintSpec>>;
  blackout: { on: boolean; style: 'gloss' | 'satin' };
  wraps: WrapLayer[];
  stance: StanceState;
  accessories: AccessoryState;
}

export interface UiState {
  units: Units;
  leftOpen: boolean;
  rightOpen: boolean;
  rightTab: 'sculpt' | 'paint' | 'stance' | 'addons' | 'inspect' | 'export';
  leftTab: 'mapper' | 'tray';
  mode: 'select' | 'map' | 'remove' | 'sculpt';
  mapperColors: boolean;
  showEdges: boolean;
  ghost: boolean;
  latticeVisible: boolean;
  lighting: LightingMode;
  lights: LightsState;
  ortho: boolean;
  compare: 'off' | 'stock' | 'split';
}

export type { Slot, SlotOrNone };
