import type { BuildConfig } from '../store/types';
import { DEFAULT_BUILD } from '../store/defaults';
import { IN } from '../lib/units';

/** Built-in starting points (not saved to localStorage until you save them under your own name). */
export const STARTER_PRESETS: Record<string, BuildConfig> = {
  'Stock Z71': DEFAULT_BUILD,
  'Planned: 2″ level + 265/70R17': {
    ...DEFAULT_BUILD,
    stance: { ...DEFAULT_BUILD.stance, liftFront: 2 * IN, liftRear: 1 * IN, tirePreset: '265/70R17', tireWidth: 265, tireDiameter: 17 * IN + 2 * 265 * 0.7 },
  },
  'Matte desert prerunner': {
    ...DEFAULT_BUILD,
    paint: { color: '#141416', finish: 'matte' },
    blackout: { on: true, style: 'satin' },
    sculpt: { ...DEFAULT_BUILD.sculpt, bulgeL: 70, bulgeR: 70, archRadiusL: 45, archRadiusR: 45, archHeightL: 35, archHeightR: 35, rearArchRadius: 35, rearArchHeight: 25, chop: 14, cowl: 25 },
    stance: { ...DEFAULT_BUILD.stance, liftFront: 4.5 * IN, liftRear: 2 * IN, tirePreset: '35x12.5R17', tireWidth: 12.5 * IN, tireDiameter: 35 * IN, wheelStyle: 'beadlock', wheelWidth: 8.5, wheelOffset: 0 },
    accessories: { ...DEFAULT_BUILD.accessories, frontBumper: 'prerunner', flares: 'pocket', frontEnd: 'squarebody', lightBarRoof: true, lightBarBumper: true, skid: true, sliders: 'rock', bedCover: 'trifold' },
  },
  'Squarebody street': {
    ...DEFAULT_BUILD,
    paint: { color: '#eef0ef', finish: 'gloss' },
    wraps: [{ id: 'tt', name: 'Two-tone (lower)', target: 'body', src: 'preset:twotone:#2f3c33:#d9d9d9', scale: 1.6, offsetX: 0, offsetY: 0.12, rotation: 0, mapping: 'side', opacity: 1, tile: true }],
    stance: { ...DEFAULT_BUILD.stance, liftFront: 2 * IN, liftRear: 0, wheelStyle: 'steelie_dwindow', tirePreset: '265/70R17', tireWidth: 265, tireDiameter: 17 * IN + 2 * 265 * 0.7 },
    accessories: { ...DEFAULT_BUILD.accessories, frontEnd: 'squarebody', bedCover: 'shell', shellColorMatch: true },
  },
};
