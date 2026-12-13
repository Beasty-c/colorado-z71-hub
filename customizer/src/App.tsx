import { useEffect, useState } from 'react';
import { Viewport } from './scene/Viewport';
import { TopBar } from './ui/TopBar';
import { PartMapper, RemovedTray } from './ui/PartMapper';
import { SculptPanel } from './ui/SculptPanel';
import { PaintPanel } from './ui/PaintPanel';
import { StancePanel } from './ui/StancePanel';
import { AddonsPanel } from './ui/AddonsPanel';
import { InspectPanel } from './ui/InspectPanel';
import { ExportPanel } from './ui/ExportPanel';
import { Credit, Hint, Loading, SpecHud, Toast } from './ui/Hud';
import { useStudio } from './store/useStudio';
import { loadFiles, loadStartupModel } from './ui/modelLoader';
import type { UiState } from './store/types';

const RIGHT_TABS: { id: UiState['rightTab']; label: string }[] = [
  { id: 'sculpt', label: 'Sculpt' },
  { id: 'paint', label: 'Paint' },
  { id: 'stance', label: 'Stance' },
  { id: 'addons', label: 'Add-ons' },
  { id: 'inspect', label: 'Inspect' },
  { id: 'export', label: 'Export' },
];

export default function App() {
  const ui = useStudio((s) => s.ui);
  const setUi = useStudio((s) => s.setUi);
  const [drag, setDrag] = useState(false);

  useEffect(() => {
    void loadStartupModel();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'SELECT') return;
      const st = useStudio.getState();
      if (e.key === 'Escape') st.select(null);
      if (e.key === '1') st.setUi({ mode: 'select' });
      if (e.key === '2') st.setUi({ mode: 'map' });
      if (e.key === '3') st.setUi({ mode: 'remove' });
      if (e.key === '4') st.setUi({ mode: 'sculpt' });
      if (e.key === 'c') st.setUi({ compare: st.ui.compare === 'stock' ? 'off' : 'stock' });
      if (e.key === 'g') st.setUi({ ghost: !st.ui.ghost });
      if ((e.key === 'Delete' || e.key === 'Backspace') && st.selectedSlot && st.selectedSlot !== 'unassigned') st.removeSlot(st.selectedSlot);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div
      className="flex h-full flex-col text-zinc-200"
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={(e) => e.currentTarget === e.target && setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length) void loadFiles(files);
      }}
    >
      <TopBar />
      <div className="relative flex min-h-0 flex-1">
        {ui.leftOpen && (
          <aside className="scroll-thin w-72 shrink-0 overflow-y-auto border-r border-white/5 bg-[#0f1216]">
            <div className="sticky top-0 z-10 flex border-b border-white/5 bg-[#0f1216]">
              {(
                [
                  ['mapper', 'Part Mapper'],
                  ['tray', 'Removed / Explode'],
                ] as [UiState['leftTab'], string][]
              ).map(([id, label]) => (
                <button key={id} onClick={() => setUi({ leftTab: id })} className={`flex-1 py-2 text-[11px] font-medium ${ui.leftTab === id ? 'border-b-2 border-sky-400 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'}`}>
                  {label}
                </button>
              ))}
            </div>
            {ui.leftTab === 'mapper' ? <PartMapper /> : <RemovedTray />}
          </aside>
        )}
        <main className="relative min-w-0 flex-1">
          <Viewport />
          <Hint />
          <SpecHud />
          <Credit />
          <Toast />
          <Loading />
          {drag && (
            <div className="pointer-events-none absolute inset-3 flex items-center justify-center rounded-xl border-2 border-dashed border-sky-400/70 bg-sky-500/10 text-sm text-sky-100">
              Drop a .glb (or .gltf + .bin + textures) to load it
            </div>
          )}
        </main>
        {ui.rightOpen && (
          <aside className="flex w-[340px] shrink-0 flex-col border-l border-white/5 bg-[#0f1216]">
            <div className="flex shrink-0 flex-wrap border-b border-white/5">
              {RIGHT_TABS.map((t) => (
                <button key={t.id} onClick={() => setUi({ rightTab: t.id })} className={`flex-1 px-1 py-2 text-[11px] font-medium whitespace-nowrap ${ui.rightTab === t.id ? 'border-b-2 border-sky-400 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'}`}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
              {ui.rightTab === 'sculpt' && <SculptPanel />}
              {ui.rightTab === 'paint' && <PaintPanel />}
              {ui.rightTab === 'stance' && <StancePanel />}
              {ui.rightTab === 'addons' && <AddonsPanel />}
              {ui.rightTab === 'inspect' && <InspectPanel />}
              {ui.rightTab === 'export' && <ExportPanel />}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
