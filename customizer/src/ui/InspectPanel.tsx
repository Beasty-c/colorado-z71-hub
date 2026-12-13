import { useStudio } from '../store/useStudio';
import { computeSpecs } from '../lib/specSummary';
import { fmtLen, fmtDelta } from '../lib/units';
import { GM } from '../lib/truckSpecs';
import { Note, Section, Seg } from './controls';
import type { Bookmark, LightingMode } from '../store/types';

export function InspectPanel() {
  const st = useStudio();
  const u = st.ui.units;
  const spec = computeSpecs(st.build);
  return (
    <div>
      <Section title="Lighting">
        <div className="grid grid-cols-2 gap-1">
          {(
            [
              ['overcast', 'Overcast daylight', 'flat light for body lines'],
              ['sun', 'Harsh sun', 'hard shadows'],
              ['zebra', 'Zebra stripes', 'surface curvature check'],
              ['night', 'Night', 'headlights, DRLs, fogs, bars'],
            ] as [LightingMode, string, string][]
          ).map(([id, label, hint]) => (
            <button key={id} title={hint} onClick={() => st.setUi({ lighting: id })} className={`rounded px-2 py-1.5 text-left text-[11px] ring-1 ${st.ui.lighting === id ? 'bg-sky-500/20 ring-sky-400/60' : 'ring-white/10 hover:bg-white/5'}`}>
              {label}
              <div className="text-[9.5px] text-zinc-500">{hint}</div>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Cameras & compare">
        <div className="flex flex-wrap gap-1">
          {(['front', 'rear', 'side', 'top', 'hero'] as Bookmark[]).map((b) => (
            <button key={b} onClick={() => st.requestCam(b)} className="rounded bg-white/5 px-2 py-1 text-[11px] capitalize ring-1 ring-white/10 hover:bg-white/10">
              {b === 'hero' ? '¾ hero' : b}
            </button>
          ))}
        </div>
        <Seg value={st.ui.ortho ? 'o' : 'p'} onChange={(v) => st.setUi({ ortho: v === 'o' })} options={[{ id: 'p', label: 'Perspective' }, { id: 'o', label: 'Orthographic' }]} />
        <Seg
          value={st.ui.compare}
          onChange={(v) => st.setUi({ compare: v })}
          options={[
            { id: 'off', label: 'Modded' },
            { id: 'stock', label: 'Stock' },
            { id: 'split', label: 'Split L stock | R mod' },
          ]}
        />
      </Section>
      <Section title="Live spec summary">
        <table className="w-full text-[11px]">
          <tbody className="font-mono">
            <R k="Ground clearance (min)" v={fmtLen(spec.groundClearanceMin, u, 0)} d={fmtDelta(spec.groundClearanceMin - GM.minGroundClearance, u)} />
            <R k="  front (IFS diff)" v={fmtLen(spec.groundClearanceFront, u, 0)} />
            <R k="  rear axle" v={fmtLen(spec.groundClearanceRear, u, 0)} />
            <R k="Overall height" v={fmtLen(spec.overallHeight, u, 0)} d={fmtDelta(spec.overallHeight - GM.overallHeight, u)} />
            <R k="Track width" v={fmtLen(spec.trackWidth, u, 0)} d={fmtDelta(spec.trackWidth - GM.trackFront, u)} />
            <R k="Fender bulge" v={fmtLen(spec.fenderBulge, u, 0)} />
            <R k="Tyre diameter" v={fmtLen(spec.tireDiameter, u, 0)} d={fmtDelta(spec.tireDiameter - 763.1, u)} />
            <R k="Approach angle (est.)" v={`${spec.approachAngle.toFixed(1)}°`} d={`${(spec.approachAngle - GM.approachAngleDeg >= 0 ? '+' : '')}${(spec.approachAngle - GM.approachAngleDeg).toFixed(1)}°`} />
          </tbody>
        </table>
        <Note>Computed from GM published numbers (order guide + upfitter manual) plus your lift/tyre/wheel deltas, not measured off the mesh. Approach angle is a tangent-line estimate.</Note>
      </Section>
    </div>
  );
}

function R({ k, v, d }: { k: string; v: string; d?: string }) {
  return (
    <tr className="border-b border-white/5">
      <td className="whitespace-pre py-0.5 font-sans text-zinc-400">{k}</td>
      <td className="py-0.5 text-right text-zinc-100">{v}</td>
      <td className="w-20 py-0.5 text-right text-amber-300/90">{d ?? ''}</td>
    </tr>
  );
}
