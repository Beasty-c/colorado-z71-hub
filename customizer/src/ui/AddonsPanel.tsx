import { useStudio } from '../store/useStudio';
import type { AccessoryState } from '../store/types';
import { Note, Section, Seg, Toggle } from './controls';

export function AddonsPanel() {
  const a = useStudio((s) => s.build.accessories);
  const set = useStudio((s) => s.setAccessories);
  const lights = useStudio((s) => s.ui.lights);
  const setUi = useStudio((s) => s.setUi);
  const lighting = useStudio((s) => s.ui.lighting);
  return (
    <div>
      <Section title="Bed covers">
        <div className="grid grid-cols-2 gap-1">
          {(
            [
              ['none', 'None'],
              ['trifold', 'Tri-fold hard'],
              ['rollup', 'Soft roll-up'],
              ['retrax', 'Retractable'],
              ['shell', 'Camper shell'],
            ] as [AccessoryState['bedCover'], string][]
          ).map(([id, label]) => (
            <Choice key={id} on={a.bedCover === id} onClick={() => set({ bedCover: id })}>
              {label}
            </Choice>
          ))}
        </div>
        {a.bedCover === 'shell' && <Toggle label="Shell colour-matched (off = textured)" checked={a.shellColorMatch} onChange={(v) => set({ shellColorMatch: v })} />}
      </Section>

      <Section title="Armor & body">
        <div className="text-xs text-zinc-400">Front bumper</div>
        <Seg
          value={a.frontBumper}
          onChange={(v) => set({ frontBumper: v })}
          options={[
            { id: 'stock', label: 'Stock' },
            { id: 'prerunner', label: 'Prerunner tube' },
            { id: 'plate', label: 'High-clearance plate' },
          ]}
        />
        <div className="text-xs text-zinc-400">Sides</div>
        <Seg
          value={a.sliders}
          onChange={(v) => set({ sliders: v })}
          options={[
            { id: 'none', label: 'None' },
            { id: 'rock', label: 'Rock sliders' },
            { id: 'steps', label: 'Side steps' },
          ]}
        />
        <div className="text-xs text-zinc-400">Fender flares</div>
        <Seg
          value={a.flares}
          onChange={(v) => set({ flares: v })}
          options={[
            { id: 'none', label: 'None' },
            { id: 'pocket', label: 'Pocket (bolted)' },
            { id: 'smooth', label: 'Smooth' },
          ]}
        />
        <Toggle label="Skid plate" checked={a.skid} onChange={(v) => set({ skid: v })} />
        <Toggle label="Hood scoop" checked={a.hoodScoop} onChange={(v) => set({ hoodScoop: v })} />
        <Toggle label="Roof rack" checked={a.roofRack} onChange={(v) => set({ roofRack: v })} />
        <Note>Add-ons ride on the body (follow lift) and flares/bumpers follow the fender bulge width.</Note>
      </Section>

      <Section title="Front-end concepts">
        <Seg
          value={a.frontEnd}
          onChange={(v) => set({ frontEnd: v })}
          options={[
            { id: 'stock', label: 'Stock grille + lamps' },
            { id: 'squarebody', label: 'Squarebody bars + quad LED' },
          ]}
        />
        <Toggle label="Roof LED light bar" checked={a.lightBarRoof} onChange={(v) => set({ lightBarRoof: v })} />
        <Toggle label="Bumper LED light bar" checked={a.lightBarBumper} onChange={(v) => set({ lightBarBumper: v })} />
        <Note>The squarebody overlay hides the mapped grille/headlamp slots. Concept geometry, not a fitment drawing.</Note>
      </Section>

      <Section title="Night lights" defaultOpen={lighting === 'night'}>
        <Toggle label="Headlights" checked={lights.headlights} onChange={(v) => setUi({ lights: { ...lights, headlights: v } })} />
        <Toggle label="DRLs" checked={lights.drl} onChange={(v) => setUi({ lights: { ...lights, drl: v } })} />
        <Toggle label="Fog lights" checked={lights.fogs} onChange={(v) => setUi({ lights: { ...lights, fogs: v } })} />
        <Toggle label="Light bars" checked={lights.lightbars} onChange={(v) => setUi({ lights: { ...lights, lightbars: v } })} />
        <Note>Switch lighting to Night (top bar) to see them.</Note>
      </Section>
    </div>
  );
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`rounded px-2 py-1.5 text-left text-[11px] ring-1 ${on ? 'bg-sky-500/20 ring-sky-400/60' : 'ring-white/10 hover:bg-white/5'}`}>
      {children}
    </button>
  );
}
