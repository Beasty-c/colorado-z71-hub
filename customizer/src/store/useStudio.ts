import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BuildConfig, Lattice, SculptParams, StanceState, AccessoryState, UiState, Bookmark } from './types';
import { DEFAULT_BUILD, DEFAULT_UI } from './defaults';
import type { Slot, SlotOrNone } from '../scene/slots';

export interface RubResult {
  corner: 'FL' | 'FR';
  /** min clearance mm (negative = interference depth) */
  clearance: number;
  contacts: number;
  nearest: string;
}

interface Runtime {
  modelVersion: number;
  modelStatus: 'loading' | 'ready' | 'error';
  modelProgress: number;
  modelName: string;
  modelSource: 'glb' | 'procedural' | null;
  modelSignature: string;
  modelNotes: string[];
  selectedSlot: SlotOrNone | null;
  selectedKey: string | null;
  /** mapper multi-selection (shift-click) */
  pickedKeys: string[];
  hoverKey: string | null;
  partMap: Record<string, SlotOrNone>;
  rub: RubResult[];
  sculptStats: { maxDisp: number; verts: number };
  activeHandle: number | null;
  camRequest: { bookmark: Bookmark; n: number } | null;
  toast: string | null;
}

export interface StudioState extends Runtime {
  build: BuildConfig;
  ui: UiState;
  presets: Record<string, BuildConfig>;

  setUi: (p: Partial<UiState>) => void;
  setBuild: (p: Partial<BuildConfig>) => void;
  setSculpt: (p: Partial<SculptParams>) => void;
  setStance: (p: Partial<StanceState>) => void;
  setAccessories: (p: Partial<AccessoryState>) => void;
  setLattice: (slot: Slot, l: Lattice | null) => void;
  select: (slot: SlotOrNone | null, key?: string | null) => void;
  assign: (key: string, slot: SlotOrNone, descendants: string[]) => void;
  setPartMap: (m: Record<string, SlotOrNone>) => void;
  removeSlot: (s: Slot) => void;
  restoreSlot: (s: Slot) => void;
  savePreset: (name: string) => void;
  loadPreset: (name: string) => void;
  deletePreset: (name: string) => void;
  applyBuild: (b: BuildConfig) => void;
  resetBuild: () => void;
  requestCam: (b: Bookmark) => void;
  notify: (msg: string) => void;
  set: (p: Partial<Runtime>) => void;
}

const PARTMAP_PREFIX = 'colorado-partmap:';

export function loadPartMap(signature: string): Record<string, SlotOrNone> {
  try {
    const s = localStorage.getItem(PARTMAP_PREFIX + signature);
    return s ? (JSON.parse(s) as Record<string, SlotOrNone>) : {};
  } catch {
    return {};
  }
}

function savePartMap(signature: string, m: Record<string, SlotOrNone>) {
  try {
    localStorage.setItem(PARTMAP_PREFIX + signature, JSON.stringify(m));
  } catch {
    /* quota */
  }
}

/** Merge a possibly-partial saved build over defaults (keeps old presets loadable). */
export function normalizeBuild(b: Partial<BuildConfig>): BuildConfig {
  return {
    ...DEFAULT_BUILD,
    ...b,
    sculpt: { ...DEFAULT_BUILD.sculpt, ...(b.sculpt ?? {}) },
    stance: { ...DEFAULT_BUILD.stance, ...(b.stance ?? {}) },
    accessories: { ...DEFAULT_BUILD.accessories, ...(b.accessories ?? {}) },
    blackout: { ...DEFAULT_BUILD.blackout, ...(b.blackout ?? {}) },
    lattices: b.lattices ?? {},
    slotPaint: b.slotPaint ?? {},
    wraps: b.wraps ?? [],
    removed: b.removed ?? [],
  };
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useStudio = create<StudioState>()(
  persist(
    (set, get) => ({
      modelVersion: 0,
      modelStatus: 'loading',
      modelProgress: 0,
      modelName: '',
      modelSource: null,
      modelSignature: '',
      modelNotes: [],
      selectedSlot: null,
      selectedKey: null,
      pickedKeys: [],
      hoverKey: null,
      partMap: {},
      rub: [],
      sculptStats: { maxDisp: 0, verts: 0 },
      activeHandle: null,
      camRequest: null,
      toast: null,

      build: DEFAULT_BUILD,
      ui: DEFAULT_UI,
      presets: {},

      set: (p) => set(p),
      setUi: (p) => set((s) => ({ ui: { ...s.ui, ...p } })),
      setBuild: (p) => set((s) => ({ build: { ...s.build, ...p } })),
      setSculpt: (p) => set((s) => ({ build: { ...s.build, sculpt: { ...s.build.sculpt, ...p } } })),
      setStance: (p) => set((s) => ({ build: { ...s.build, stance: { ...s.build.stance, ...p } } })),
      setAccessories: (p) => set((s) => ({ build: { ...s.build, accessories: { ...s.build.accessories, ...p } } })),
      setLattice: (slot, l) =>
        set((s) => {
          const lattices = { ...s.build.lattices };
          if (l) lattices[slot] = l;
          else delete lattices[slot];
          return { build: { ...s.build, lattices } };
        }),
      select: (slot, key = null) => set({ selectedSlot: slot, selectedKey: key, pickedKeys: key ? [key] : [], activeHandle: null }),
      assign: (key, slot, descendants) => {
        const m = { ...get().partMap };
        for (const d of descendants) delete m[d];
        m[key] = slot;
        savePartMap(get().modelSignature, m);
        set({ partMap: m });
      },
      setPartMap: (m) => {
        savePartMap(get().modelSignature, m);
        set({ partMap: m });
      },
      removeSlot: (sl) =>
        set((s) => (s.build.removed.includes(sl) ? s : { build: { ...s.build, removed: [...s.build.removed, sl] } })),
      restoreSlot: (sl) => set((s) => ({ build: { ...s.build, removed: s.build.removed.filter((r) => r !== sl) } })),
      savePreset: (name) => set((s) => ({ presets: { ...s.presets, [name]: structuredClone(s.build) } })),
      loadPreset: (name) => {
        const p = get().presets[name];
        if (p) set({ build: normalizeBuild(structuredClone(p)) });
      },
      deletePreset: (name) =>
        set((s) => {
          const presets = { ...s.presets };
          delete presets[name];
          return { presets };
        }),
      applyBuild: (b) => set({ build: normalizeBuild(b) }),
      resetBuild: () => set({ build: DEFAULT_BUILD }),
      requestCam: (bookmark) => set((s) => ({ camRequest: { bookmark, n: (s.camRequest?.n ?? 0) + 1 } })),
      notify: (msg) => {
        clearTimeout(toastTimer);
        set({ toast: msg });
        toastTimer = setTimeout(() => set({ toast: null }), 3500);
      },
    }),
    {
      name: 'colorado-studio',
      version: 1,
      partialize: (s) => ({ build: s.build, ui: s.ui, presets: s.presets }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<StudioState>;
        return {
          ...current,
          build: normalizeBuild(p.build ?? {}),
          ui: { ...DEFAULT_UI, ...(p.ui ?? {}), compare: 'off' },
          presets: p.presets ?? {},
        };
      },
    },
  ),
);
