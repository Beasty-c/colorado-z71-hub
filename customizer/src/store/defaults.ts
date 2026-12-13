import type { AccessoryState, BuildConfig, SculptParams, StanceState, UiState } from './types';
import { GM } from '../lib/truckSpecs';

export const DEFAULT_SCULPT: SculptParams = {
  bulgeL: 0,
  bulgeR: 0,
  archRadiusL: 0,
  archRadiusR: 0,
  archHeightL: 0,
  archHeightR: 0,
  rearArchRadius: 0,
  rearArchHeight: 0,
  cowl: 0,
  chop: 0,
};

export const DEFAULT_STANCE: StanceState = {
  liftFront: 0,
  liftRear: 0,
  tirePreset: '255/65R17',
  tireWidth: 255,
  tireDiameter: 17 * 25.4 + 2 * 255 * 0.65,
  tireRim: 17,
  wheelDiameter: GM.stockWheel.diameterIn,
  wheelWidth: GM.stockWheel.widthIn,
  wheelOffset: GM.stockWheel.offsetMm,
  wheelStyle: 'stock_z71',
  steer: 0,
  compress: 0,
  modelTireIsStock: true,
  rubCheck: true,
};

export const DEFAULT_ACCESSORIES: AccessoryState = {
  bedCover: 'none',
  shellColorMatch: true,
  frontBumper: 'stock',
  skid: false,
  sliders: 'none',
  flares: 'none',
  hoodScoop: false,
  roofRack: false,
  frontEnd: 'stock',
  lightBarRoof: false,
  lightBarBumper: false,
};

export const DEFAULT_BUILD: BuildConfig = {
  removed: [],
  explode: 0,
  symmetry: true,
  coupling: true,
  sculpt: DEFAULT_SCULPT,
  lattices: {},
  paint: null,
  slotPaint: {},
  blackout: { on: false, style: 'satin' },
  wraps: [],
  stance: DEFAULT_STANCE,
  accessories: DEFAULT_ACCESSORIES,
};

export const DEFAULT_UI: UiState = {
  units: 'imperial',
  leftOpen: true,
  rightOpen: true,
  rightTab: 'sculpt',
  leftTab: 'mapper',
  mode: 'select',
  mapperColors: false,
  showEdges: false,
  ghost: false,
  latticeVisible: true,
  lighting: 'overcast',
  lights: { headlights: true, drl: true, fogs: false, lightbars: true },
  ortho: false,
  compare: 'off',
};
