import { useStudio } from '../store/useStudio';
import { Seg } from './controls';
import type { LightingMode } from '../store/types';
import { loadProcedural, loadStartupModel } from './modelLoader';

export function TopBar() {
  const ui = useStudio((s) => s.ui);
  const setUi = useStudio((s) => s.setUi);
  const name = useStudio((s) => s.modelName);
  const source = useStudio((s) => s.modelSource);
  const requestCam = useStudio((s) => s.requestCam);
  return (
    <header className="flex h-11 shrink-0 items-center gap-3 border-b border-white/5 bg-[#0f1216] px-3">
      <button onClick={() => setUi({ leftOpen: !ui.leftOpen })} className="text-zinc-400 hover:text-white" title="Toggle left drawer">
        ☰
      </button>
      <div className="leading-tight">
        <div className="text-[12px] font-semibold tracking-wide text-zinc-100">Colorado Z71 Studio</div>
        <div className="text-[9.5px] text-zinc-500">2015 Crew Cab Short Box 4WD · 1/T2M43 · WB 3,258.8 mm</div>
      </div>
      <div className="mx-2 h-6 w-px bg-white/10" />
      <Seg
        value={ui.mode}
        onChange={(v) => setUi({ mode: v })}
        options={[
          { id: 'select', label: 'Select', title: 'Click a panel to select its slot' },
          { id: 'map', label: 'Map', title: 'Pick meshes for the Part Mapper (shift-click adds)' },
          { id: 'remove', label: 'Pull off', title: 'Click a panel to remove it to the tray' },
          { id: 'sculpt', label: 'Sculpt', title: 'Select a panel and drag its FFD lattice' },
        ]}
      />
      <div className="flex-1" />
      <div className="hidden items-center gap-1 lg:flex">
        {(['front', 'side', 'rear', 'top', 'hero'] as const).map((b) => (
          <button key={b} onClick={() => requestCam(b)} className="rounded px-1.5 py-1 text-[10.5px] capitalize text-zinc-400 hover:bg-white/5 hover:text-zinc-100">
            {b === 'hero' ? '¾' : b}
          </button>
        ))}
        <button onClick={() => setUi({ ortho: !ui.ortho })} className={`rounded px-1.5 py-1 text-[10.5px] ${ui.ortho ? 'text-sky-300' : 'text-zinc-400'} hover:bg-white/5`}>
          {ui.ortho ? 'Ortho' : 'Persp'}
        </button>
      </div>
      <Seg
        size="xs"
        value={ui.compare}
        onChange={(v) => setUi({ compare: v })}
        options={[
          { id: 'off', label: 'Mod' },
          { id: 'stock', label: 'Stock' },
          { id: 'split', label: 'Split' },
        ]}
      />
      <select className="studio-input" value={ui.lighting} onChange={(e) => setUi({ lighting: e.target.value as LightingMode })}>
        <option value="overcast">Overcast</option>
        <option value="sun">Harsh sun</option>
        <option value="zebra">Zebra</option>
        <option value="night">Night</option>
      </select>
      <Seg size="xs" value={ui.units} onChange={(v) => setUi({ units: v })} options={[{ id: 'imperial', label: 'in' }, { id: 'metric', label: 'mm' }]} />
      <div className="hidden max-w-44 truncate text-[10px] text-zinc-500 xl:block" title={name}>
        {source === 'procedural' ? (
          <button className="text-amber-300 hover:underline" onClick={() => void loadStartupModel(true)}>
            procedural · retry GLB
          </button>
        ) : (
          <button className="hover:text-zinc-300" onClick={loadProcedural} title="Switch to the procedural stand-in">
            {name}
          </button>
        )}
      </div>
      <button onClick={() => setUi({ rightOpen: !ui.rightOpen })} className="text-zinc-400 hover:text-white" title="Toggle right drawer">
        ☰
      </button>
    </header>
  );
}
