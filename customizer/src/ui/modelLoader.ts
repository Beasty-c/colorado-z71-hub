import { metaUrl } from '../lib/saveFile';
import { registry, type ModelData } from '../scene/registry';
import { fetchGLB, loadDroppedFiles, loadGLB, type SeedFile } from '../scene/loadModel';
import { buildProceduralTruck } from '../scene/proceduralTruck';
import { resetEngine } from '../sculpt/engine';
import { loadPartMap, useStudio } from '../store/useStudio';

export const DEFAULT_MODEL_URL = metaUrl('z71-model') ?? './models/colorado_2015_z71.glb';

function install(m: ModelData) {
  resetEngine();
  registry.setModel(m);
  const partMap = loadPartMap(m.signature);
  registry.resolve(partMap);
  useStudio.setState((s) => ({
    modelVersion: s.modelVersion + 1,
    modelStatus: 'ready',
    modelProgress: 1,
    modelName: m.name,
    modelSource: m.source,
    modelSignature: m.signature,
    modelNotes: m.notes,
    partMap,
    selectedSlot: null,
    selectedKey: null,
    pickedKeys: [],
  }));
}

async function fetchSeed(url: string): Promise<SeedFile | null> {
  try {
    const r = await fetch(metaUrl('z71-seed') ?? url.replace(/\.glb$/i, '.seed.json'));
    if (!r.ok || (r.headers.get('content-type') ?? '').includes('text/html')) return null;
    return (await r.json()) as SeedFile;
  } catch {
    return null;
  }
}

let startup: Promise<void> | null = null;

/** Load the default GLB once (StrictMode runs effects twice in dev). */
export function loadStartupModel(force = false): Promise<void> {
  if (!startup || force) startup = doLoadStartup();
  return startup;
}

async function doLoadStartup() {
  useStudio.setState({ modelStatus: 'loading', modelProgress: 0 });
  try {
    const buf = await fetchGLB(DEFAULT_MODEL_URL, (f) => useStudio.setState({ modelProgress: f }));
    if (buf) {
      const seed = await fetchSeed(DEFAULT_MODEL_URL);
      install(await loadGLB(buf, 'colorado_2015_z71.glb', seed));
      return;
    }
  } catch (e) {
    console.error(e);
    useStudio.getState().notify(`Could not load ${DEFAULT_MODEL_URL}: ${(e as Error).message}. Using the procedural truck.`);
  }
  install(buildProceduralTruck());
}

export async function loadFiles(files: File[]) {
  useStudio.setState({ modelStatus: 'loading', modelProgress: 0.5 });
  try {
    install(await loadDroppedFiles(files));
    useStudio.getState().notify(`Loaded ${files.map((f) => f.name).join(', ')}`);
  } catch (e) {
    useStudio.setState({ modelStatus: 'ready' });
    useStudio.getState().notify(`Load failed: ${(e as Error).message}`);
  }
}

export function loadProcedural() {
  install(buildProceduralTruck());
}
