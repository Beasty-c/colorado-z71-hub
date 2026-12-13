import { useRef, useState } from 'react';
import { useStudio } from '../store/useStudio';
import { FINISHES, type Finish, type WrapLayer, type WrapMapping } from '../store/types';
import { isSlot, PAINT_SLOTS, SLOTS, type Slot } from '../scene/slots';
import { WRAP_PRESETS } from '../scene/materials';
import { Btn, Note, Section, Seg, Select, Slider, Toggle } from './controls';

/** 2015 Colorado paint codes (approximate sRGB swatches, not paint-matched). */
const GM_COLORS = [
  { name: 'Black GBA', hex: '#0d0e10' },
  { name: 'Summit White GAZ', hex: '#eef0ef' },
  { name: 'Silver Ice GAN', hex: '#b7bcc1' },
  { name: 'Cyber Gray GBV', hex: '#4b4f55' },
  { name: 'Red Rock G7P', hex: '#6e1d1a' },
  { name: 'Red Hot G7C', hex: '#b5121b' },
  { name: 'Rainforest Green G7J', hex: '#2f3c33' },
  { name: 'Brownstone GWX', hex: '#4a3a2c' },
  { name: 'Desert tan', hex: '#b9a27a' },
  { name: 'Prerunner matte black', hex: '#141416' },
];

export function PaintPanel() {
  const st = useStudio();
  const [target, setTarget] = useState<'body' | 'slot'>('body');
  const [finish, setFinish] = useState<Finish>(st.build.paint?.finish ?? 'matte');
  const [color, setColor] = useState(st.build.paint?.color ?? '#141416');
  const slot = st.selectedSlot && isSlot(st.selectedSlot) ? st.selectedSlot : null;

  const apply = (f = finish, c = color) => {
    if (target === 'body') st.setBuild({ paint: { color: c, finish: f } });
    else if (slot) st.setBuild({ slotPaint: { ...st.build.slotPaint, [slot]: { color: c, finish: f } } });
    else st.notify('Select a panel first (or switch target to Full body)');
  };

  return (
    <div>
      <Section title="Paint & finish">
        <div className="flex items-center justify-between">
          <Seg
            value={target}
            onChange={setTarget}
            options={[
              { id: 'body', label: 'Full body' },
              { id: 'slot', label: slot ? `Panel: ${slot}` : 'Selected panel' },
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-1">
          {FINISHES.map((f) => (
            <button
              key={f.id}
              onClick={() => {
                setFinish(f.id);
                apply(f.id, color);
              }}
              className={`rounded px-2 py-1.5 text-left text-[11px] ring-1 ${finish === f.id ? 'bg-sky-500/20 ring-sky-400/60' : 'ring-white/10 hover:bg-white/5'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {GM_COLORS.map((c) => (
            <button
              key={c.hex}
              title={c.name}
              onClick={() => {
                setColor(c.hex);
                apply(finish, c.hex);
              }}
              className={`h-6 w-6 rounded-full ring-2 ${color === c.hex ? 'ring-sky-400' : 'ring-white/10'}`}
              style={{ background: c.hex }}
            />
          ))}
          <input
            type="color"
            value={color}
            onChange={(e) => {
              setColor(e.target.value);
              apply(finish, e.target.value);
            }}
            className="h-6 w-8 cursor-pointer rounded bg-transparent"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Btn variant="primary" onClick={() => apply()}>
            Apply
          </Btn>
          <Btn onClick={() => st.setBuild({ paint: null })}>Body → original model paint</Btn>
          {slot && st.build.slotPaint[slot] && (
            <Btn
              onClick={() => {
                const sp = { ...st.build.slotPaint };
                delete sp[slot];
                st.setBuild({ slotPaint: sp });
              }}
            >
              Clear {slot}
            </Btn>
          )}
        </div>
        <Note>Full body covers: {PAINT_SLOTS.length} panel slots. Per-panel finishes override it. Swatches are approximations of the GM codes.</Note>
      </Section>

      <Section title="Trim & beltline blackout">
        <Toggle label="Blackout badges, grille, mirrors, trim" checked={st.build.blackout.on} onChange={(v) => st.setBuild({ blackout: { ...st.build.blackout, on: v } })} />
        <Seg
          value={st.build.blackout.style}
          onChange={(v) => st.setBuild({ blackout: { ...st.build.blackout, style: v } })}
          options={[
            { id: 'gloss', label: 'Gloss black' },
            { id: 'satin', label: 'Satin black' },
          ]}
        />
        <Note>Applies to the grille, badge, trim and mirror slots. Map the rear-door beltline moulding to “trim” in the Part Mapper to include it.</Note>
      </Section>

      <WrapStudio />
    </div>
  );
}

function WrapStudio() {
  const st = useStudio();
  const fileRef = useRef<HTMLInputElement>(null);
  const [presetColor, setPresetColor] = useState('#e8e8e8');
  const wraps = st.build.wraps;
  const update = (id: string, p: Partial<WrapLayer>) => st.setBuild({ wraps: wraps.map((w) => (w.id === id ? { ...w, ...p } : w)) });
  const add = (w: Omit<WrapLayer, 'id'>) => {
    if (wraps.length >= 4) return st.notify('Up to 4 wrap layers per build');
    st.setBuild({ wraps: [...wraps, { ...w, id: Math.random().toString(36).slice(2, 8) }] });
  };
  const upload = (f: File) => {
    const r = new FileReader();
    r.onload = () => add({ name: f.name, target: 'body', src: String(r.result), scale: 1.5, offsetX: 0, offsetY: 0, rotation: 0, mapping: 'side', opacity: 1, tile: false });
    r.readAsDataURL(f);
  };
  return (
    <Section title={`Wrap & decal studio (${wraps.length}/4)`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <Btn onClick={() => fileRef.current?.click()}>Upload PNG / SVG</Btn>
        <input ref={fileRef} type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <input type="color" value={presetColor} onChange={(e) => setPresetColor(e.target.value)} className="h-6 w-8 rounded bg-transparent" title="Graphic colour" />
      </div>
      <div className="grid grid-cols-2 gap-1">
        {WRAP_PRESETS.map((p) => (
          <Btn
            key={p.id}
            onClick={() => add({ name: p.label, target: 'body', src: `preset:${p.id}:${presetColor}:#111111`, scale: p.scale, offsetX: p.offsetX ?? 0, offsetY: p.offsetY, rotation: 0, mapping: p.mapping, opacity: 1, tile: p.tile })}
          >
            + {p.label}
          </Btn>
        ))}
      </div>
      {wraps.map((w) => (
        <div key={w.id} className="space-y-2 rounded-md bg-black/25 p-2 ring-1 ring-white/5">
          <div className="flex items-center justify-between text-xs">
            <span className="truncate text-zinc-200">{w.name}</span>
            <Btn variant="danger" onClick={() => st.setBuild({ wraps: wraps.filter((x) => x.id !== w.id) })}>
              ✕
            </Btn>
          </div>
          <Select label="Target" value={w.target} options={[{ id: 'body', label: 'Full body' }, ...SLOTS.map((s) => ({ id: s, label: s }))]} onChange={(v) => update(w.id, { target: v as 'body' | Slot })} />
          <Select
            label="Mapping"
            value={w.mapping}
            options={[
              { id: 'triplanar', label: 'Triplanar' },
              { id: 'side', label: 'Side (X) projection' },
              { id: 'top', label: 'Top (Y) projection' },
              { id: 'front', label: 'Front (Z) projection' },
              { id: 'uv', label: 'Mesh UVs' },
            ] as { id: WrapMapping; label: string }[]}
            onChange={(v) => update(w.id, { mapping: v })}
          />
          <Slider label="Scale (m per image)" value={w.scale} min={0.1} max={6} step={0.05} format={(v) => `${v.toFixed(2)} m`} onChange={(v) => update(w.id, { scale: v })} />
          <Slider label="Offset X" value={w.offsetX} min={-1} max={1} step={0.005} format={(v) => v.toFixed(3)} onChange={(v) => update(w.id, { offsetX: v })} />
          <Slider label="Offset Y" value={w.offsetY} min={-1} max={1} step={0.005} format={(v) => v.toFixed(3)} onChange={(v) => update(w.id, { offsetY: v })} />
          <Slider label="Rotation" value={w.rotation} min={-180} max={180} step={1} format={(v) => `${v}°`} onChange={(v) => update(w.id, { rotation: v })} />
          <Slider label="Opacity" value={w.opacity} min={0} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => update(w.id, { opacity: v })} />
          <Toggle label="Tile (repeat) instead of single decal" checked={w.tile} onChange={(v) => update(w.id, { tile: v })} />
        </div>
      ))}
      <Note>Most Sketchfab meshes have no usable UVs, so projection mapping (side/top/triplanar in truck metres) is the default.</Note>
    </Section>
  );
}
