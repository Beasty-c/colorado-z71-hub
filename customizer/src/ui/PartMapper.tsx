import { useMemo, useRef, useState } from 'react';
import { useStudio } from '../store/useStudio';
import { registry } from '../scene/registry';
import { SLOTS, UNASSIGNED, isSlot, slotColor, type SlotOrNone } from '../scene/slots';
import { Btn, Note, Section, Toggle } from './controls';

function useCounts() {
  const partMap = useStudio((s) => s.partMap);
  const version = useStudio((s) => s.modelVersion);
  return useMemo(() => {
    void partMap;
    void version;
    const c = new Map<SlotOrNone, number>();
    for (const p of registry.model?.parts ?? []) if (!p.isLine) c.set(p.slot, (c.get(p.slot) ?? 0) + 1);
    return c;
  }, [partMap, version]);
}

export function PartMapper() {
  const st = useStudio();
  const counts = useCounts();
  const [level, setLevel] = useState(0);
  const [filter, setFilter] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const m = registry.model;
  const key = st.selectedKey;
  const part = key ? m?.byKey.get(key) : undefined;
  const chain = part?.chain ?? [];
  const lvl = Math.min(level, Math.max(0, chain.length - 1));
  const targetKey = chain[lvl];
  const node = targetKey ? m?.nodes.get(targetKey) : undefined;
  const targetMeshes = node ? node.meshes.length || 1 : st.pickedKeys.length;

  const assignTo = (slot: SlotOrNone) => {
    if (!m) return;
    if (st.pickedKeys.length > 1 && lvl === 0) {
      for (const k of st.pickedKeys) st.assign(k, slot, []);
      st.notify(`Assigned ${st.pickedKeys.length} meshes → ${slot}`);
    } else if (targetKey) {
      const desc = node?.meshes ?? [];
      const descGroups: string[] = [];
      const walk = (k: string) => node && m.nodes.get(k)?.children.forEach((c) => (descGroups.push(c), walk(c)));
      walk(targetKey);
      st.assign(targetKey, slot, [...desc, ...descGroups].filter((d) => d !== targetKey));
      st.notify(`Assigned ${targetMeshes} mesh${targetMeshes === 1 ? '' : 'es'} → ${slot}`);
    }
    if (isSlot(slot)) useStudio.setState({ selectedSlot: slot });
  };

  const exportMap = () => {
    const full: Record<string, SlotOrNone> = {};
    for (const p of m?.parts ?? []) if (!p.isLine) full[p.key] = p.slot;
    const blob = new Blob([JSON.stringify({ model: st.modelName, signature: st.modelSignature, overrides: st.partMap, resolved: full }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `partmap_${st.modelSignature.replace(/:/g, '-')}.json`;
    a.click();
  };
  const importMap = async (f: File) => {
    try {
      const j = JSON.parse(await f.text()) as { signature?: string; overrides?: Record<string, SlotOrNone>; resolved?: Record<string, SlotOrNone>; partMap?: Record<string, SlotOrNone> };
      if (j.signature && j.signature !== st.modelSignature) st.notify(`Warning: map was made for model ${j.signature}, current is ${st.modelSignature}`);
      st.setPartMap(j.overrides ?? j.partMap ?? j.resolved ?? {});
      st.notify('Part map imported');
    } catch (e) {
      st.notify(`Import failed: ${(e as Error).message}`);
    }
  };

  const meshList = useMemo(() => {
    if (!m) return [];
    const f = filter.toLowerCase();
    return m.parts.filter((p) => !p.isLine && (!f || p.key.includes(f) || p.name.toLowerCase().includes(f) || p.materialName.toLowerCase().includes(f) || p.slot.includes(f))).slice(0, 150);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, filter, st.partMap]);

  return (
    <div>
      <Section title="Mapper tools">
        <div className="flex flex-wrap gap-1.5">
          <Btn variant={st.ui.mode === 'map' ? 'primary' : 'ghost'} onClick={() => st.setUi({ mode: st.ui.mode === 'map' ? 'select' : 'map' })} title="Click meshes in the viewport to pick them; shift-click to add">
            {st.ui.mode === 'map' ? '● Picking meshes' : 'Pick meshes'}
          </Btn>
          <Btn onClick={exportMap}>Export JSON</Btn>
          <Btn onClick={() => fileRef.current?.click()}>Import JSON</Btn>
          <Btn variant="danger" onClick={() => (st.setPartMap({}), st.notify('Reset to auto-guess'))}>Reset</Btn>
          <input ref={fileRef} type="file" accept=".json" hidden onChange={(e) => e.target.files?.[0] && importMap(e.target.files[0])} />
        </div>
        <Toggle label="Tint meshes by slot" checked={st.ui.mapperColors} onChange={(v) => st.setUi({ mapperColors: v })} />
        <Toggle label="Show SketchUp edge lines" checked={st.ui.showEdges} onChange={(v) => st.setUi({ showEdges: v })} />
        <Note>Auto-guess uses each mesh's position (the Sketchfab names are generic). Saved per model in this browser; export JSON to back it up.</Note>
      </Section>

      <Section title="Picked mesh">
        {part ? (
          <div className="space-y-2 text-xs">
            <div className="rounded-md bg-black/30 p-2 font-mono text-[10.5px] leading-relaxed text-zinc-400">
              <div>
                key <span className="text-zinc-200">{part.key}</span>
                {st.pickedKeys.length > 1 && <span className="text-amber-300"> (+{st.pickedKeys.length - 1} more)</span>}
              </div>
              <div>name {part.name || '—'}</div>
              <div>material {part.materialName || '—'}</div>
              <div>
                slot <span style={{ color: slotColor(part.slot) }}>{part.slot}</span> {part.guess !== part.slot && <span className="text-zinc-500">(auto: {part.guess})</span>}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-400">Group level</span>
              <Btn onClick={() => setLevel(Math.max(0, lvl - 1))} disabled={lvl === 0}>
                ↓ child
              </Btn>
              <Btn onClick={() => setLevel(Math.min(chain.length - 1, lvl + 1))} disabled={lvl >= chain.length - 1}>
                ↑ parent
              </Btn>
              <span className="font-mono text-[10px] text-zinc-500">
                {targetKey} · {targetMeshes} mesh
              </span>
            </div>
            <select className="studio-input w-full" value="" onChange={(e) => e.target.value && assignTo(e.target.value as SlotOrNone)}>
              <option value="">Assign {st.pickedKeys.length > 1 && lvl === 0 ? `${st.pickedKeys.length} meshes` : `${targetMeshes} mesh(es)`} to slot…</option>
              {[...SLOTS, UNASSIGNED].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <Note>Turn on “Pick meshes”, then click the truck. Use ↑ parent to grab a whole SketchUp group.</Note>
        )}
      </Section>

      <Section title={`Slots (${SLOTS.length})`}>
        <div className="grid grid-cols-2 gap-1">
          {[...SLOTS, UNASSIGNED].map((s) => {
            const n = counts.get(s) ?? 0;
            const active = st.selectedSlot === s;
            const removed = isSlot(s) && st.build.removed.includes(s);
            return (
              <button
                key={s}
                onClick={() => st.select(active ? null : s)}
                className={`flex items-center justify-between rounded px-1.5 py-1 text-left text-[10.5px] ring-1 transition ${active ? 'bg-sky-500/20 ring-sky-400/60' : 'ring-white/5 hover:bg-white/5'} ${n === 0 ? 'opacity-40' : ''}`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: slotColor(s) }} />
                  <span className={removed ? 'line-through' : ''}>{s}</span>
                </span>
                <span className="font-mono text-zinc-500">{n}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Mesh browser" defaultOpen={false}>
        <input className="studio-input w-full" placeholder="filter by key, name, material, slot…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <div className="scroll-thin max-h-64 overflow-y-auto font-mono text-[10px]">
          {meshList.map((p) => (
            <button
              key={p.key}
              onClick={() => useStudio.setState({ selectedKey: p.key, pickedKeys: [p.key], selectedSlot: p.slot })}
              className={`flex w-full justify-between gap-2 px-1 py-0.5 text-left hover:bg-white/5 ${st.selectedKey === p.key ? 'bg-sky-500/15' : ''}`}
            >
              <span className="truncate text-zinc-300">
                {p.key} <span className="text-zinc-500">{p.materialName}</span>
              </span>
              <span style={{ color: slotColor(p.slot) }}>{p.slot}</span>
            </button>
          ))}
          {meshList.length === 150 && <div className="px-1 py-1 text-zinc-500">first 150 shown, refine the filter</div>}
        </div>
      </Section>
    </div>
  );
}

export function RemovedTray() {
  const removed = useStudio((s) => s.build.removed);
  const restore = useStudio((s) => s.restoreSlot);
  const setBuild = useStudio((s) => s.setBuild);
  const explode = useStudio((s) => s.build.explode);
  const mode = useStudio((s) => s.ui.mode);
  const setUi = useStudio((s) => s.setUi);
  return (
    <div>
      <Section title="Pull off panels">
        <div className="flex flex-wrap gap-1.5">
          <Btn variant={mode === 'remove' ? 'danger' : 'ghost'} onClick={() => setUi({ mode: mode === 'remove' ? 'select' : 'remove' })}>
            {mode === 'remove' ? '● Click a panel to pull it off' : 'Pull-off mode'}
          </Btn>
        </div>
        <label className="block text-xs text-zinc-300">
          <div className="mb-1 flex justify-between">
            <span>Exploded view</span>
            <span className="font-mono text-sky-300">{Math.round(explode * 100)}%</span>
          </div>
          <input type="range" className="studio-range w-full" min={0} max={1} step={0.01} value={explode} onChange={(e) => setBuild({ explode: Number(e.target.value) })} />
        </label>
      </Section>
      <Section title={`Removed parts tray (${removed.length})`}>
        {removed.length === 0 && <Note>Nothing removed. Use pull-off mode or the Remove button in the Sculpt tab.</Note>}
        <div className="space-y-1">
          {removed.map((s) => (
            <div key={s} className="flex items-center justify-between rounded bg-white/5 px-2 py-1 text-xs">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: slotColor(s) }} />
                {s}
              </span>
              <Btn onClick={() => restore(s)}>Restore</Btn>
            </div>
          ))}
        </div>
        {removed.length > 1 && (
          <Btn onClick={() => setBuild({ removed: [] })} className="mt-2">
            Restore all
          </Btn>
        )}
      </Section>
    </div>
  );
}
