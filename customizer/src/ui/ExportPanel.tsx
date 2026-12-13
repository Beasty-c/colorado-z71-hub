import { useRef, useState } from 'react';
import { useStudio, normalizeBuild } from '../store/useStudio';
import { isSlot } from '../scene/slots';
import { runExport, screenshot, type ExportOptions } from '../lib/exporters';
import { Btn, Note, Section, Seg } from './controls';
import { STARTER_PRESETS } from './starterPresets';
import type { BuildConfig } from '../store/types';

export function ExportPanel() {
  const st = useStudio();
  const [name, setName] = useState('');
  const [opts, setOpts] = useState<Omit<ExportOptions, 'slot'>>({ target: 'full', format: 'glb', units: 'mm', frame: 'cad_zup' });
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const slot = st.selectedSlot && isSlot(st.selectedSlot) ? st.selectedSlot : null;

  const doExport = async () => {
    setBusy(true);
    try {
      await new Promise((r) => setTimeout(r, 30));
      const r = await runExport({ ...opts, slot });
      st.notify(`Exported ${r.filename} · ${r.meshes} meshes · ${Math.round(r.triangles).toLocaleString()} tris`);
    } catch (e) {
      st.notify(`Export failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const exportBuild = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'colorado-z71-customizer', version: 1, build: st.build }, null, 1)], { type: 'application/json' }));
    a.download = `${(name || 'colorado_build').replace(/\s+/g, '_')}.json`;
    a.click();
  };
  const importBuild = async (f: File) => {
    try {
      const j = JSON.parse(await f.text()) as { build?: BuildConfig } & Partial<BuildConfig>;
      st.applyBuild(normalizeBuild(j.build ?? j));
      st.notify(`Loaded build ${f.name}`);
    } catch (e) {
      st.notify(`Import failed: ${(e as Error).message}`);
    }
  };

  return (
    <div>
      <Section title="Build presets">
        <div className="flex gap-1.5">
          <input className="studio-input flex-1" placeholder="Build name" value={name} onChange={(e) => setName(e.target.value)} />
          <Btn variant="primary" disabled={!name.trim()} onClick={() => (st.savePreset(name.trim()), st.notify(`Saved “${name.trim()}”`))}>
            Save
          </Btn>
        </div>
        <div className="space-y-1">
          {Object.keys(st.presets).map((p) => (
            <div key={p} className="flex items-center justify-between rounded bg-white/5 px-2 py-1 text-xs">
              <span className="truncate">{p}</span>
              <span className="flex gap-1">
                <Btn onClick={() => st.loadPreset(p)}>Load</Btn>
                <Btn variant="danger" onClick={() => st.deletePreset(p)}>
                  ✕
                </Btn>
              </span>
            </div>
          ))}
        </div>
        <div className="text-[10.5px] uppercase tracking-wider text-zinc-500">Starters</div>
        <div className="flex flex-wrap gap-1">
          {Object.entries(STARTER_PRESETS).map(([n, b]) => (
            <Btn key={n} onClick={() => (st.applyBuild(structuredClone(b)), st.notify(`Loaded starter “${n}”`))}>
              {n}
            </Btn>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Btn onClick={exportBuild}>Download build JSON</Btn>
          <Btn onClick={() => fileRef.current?.click()}>Load build JSON</Btn>
          <Btn variant="danger" onClick={() => st.resetBuild()}>
            Reset to stock
          </Btn>
          <input ref={fileRef} type="file" accept=".json" hidden onChange={(e) => e.target.files?.[0] && importBuild(e.target.files[0])} />
        </div>
      </Section>

      <Section title="CAD / fab export">
        <Seg value={opts.target} onChange={(v) => setOpts({ ...opts, target: v })} options={[{ id: 'full', label: 'Full modified truck' }, { id: 'selected', label: slot ? `Panel: ${slot}` : 'Selected panel' }]} />
        <div className="flex flex-wrap gap-1.5">
          <Seg value={opts.format} onChange={(v) => setOpts({ ...opts, format: v })} options={[{ id: 'glb', label: '.glb' }, { id: 'stl', label: '.stl' }]} />
          <Seg value={opts.units} onChange={(v) => setOpts({ ...opts, units: v })} options={[{ id: 'mm', label: 'mm' }, { id: 'm', label: 'm' }]} />
        </div>
        <Seg
          value={opts.frame}
          onChange={(v) => setOpts({ ...opts, frame: v })}
          options={[
            { id: 'cad_zup', label: 'CAD Z-up', title: 'X right (passenger), Y forward, Z up; origin = front axle centreline on the ground' },
            { id: 'threejs', label: 'Y-up (glTF)', title: 'X right, Y up, Z rearward; origin = front axle centreline on the ground' },
          ]}
        />
        <Btn variant="primary" disabled={busy || (opts.target === 'selected' && !slot)} onClick={doExport}>
          {busy ? 'Exporting…' : `Export ${opts.format.toUpperCase()}`}
        </Btn>
        <Btn onClick={screenshot}>Save viewport PNG</Btn>
        <Note>
          Exports bake the current sculpt, stance and add-ons. GLB in mm is 1000× a glTF-metre file: in Blender set import scale 0.001 (or export in m). CAD Z-up is right-handed with +X passenger and +Y forward.
        </Note>
      </Section>
    </div>
  );
}
