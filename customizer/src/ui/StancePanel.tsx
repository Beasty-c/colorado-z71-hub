import { useStudio } from '../store/useStudio';
import { TIRE_PRESETS, WHEEL_STYLES, tireFromPreset, metricTire, STOCK_TIRE, type WheelStyle } from '../lib/tires';
import { fmtLen, fmtDelta, IN } from '../lib/units';
import { GM } from '../lib/truckSpecs';
import { computeSpecs } from '../lib/specSummary';
import { Btn, LenSlider, Note, Section, Select, Slider, Toggle } from './controls';
import { registry } from '../scene/registry';

export function StancePanel() {
  const st = useStudio();
  const s = st.build.stance;
  const units = st.ui.units;
  const spec = computeSpecs(st.build);

  const setPreset = (id: string) => {
    const p = TIRE_PRESETS.find((t) => t.id === id);
    if (!p) return st.setStance({ tirePreset: 'custom' });
    const t = tireFromPreset(p);
    st.setStance({ tirePreset: id, tireWidth: t.width, tireDiameter: t.diameter, tireRim: t.rimIn, wheelDiameter: t.rimIn });
  };
  const aspect = Math.round(((s.tireDiameter - s.tireRim * IN) / 2 / s.tireWidth) * 100);
  const m = registry.model;

  return (
    <div>
      <Section title="Suspension lift">
        <LenSlider label="Front level / lift (0–6″)" value={s.liftFront} min={0} max={6 * IN} step={IN / 8} digits={1} onChange={(v) => st.setStance({ liftFront: v })} />
        <LenSlider label="Rear lift (0–4″)" value={s.liftRear} min={0} max={4 * IN} step={IN / 8} digits={1} onChange={(v) => st.setStance({ liftRear: v })} />
        <div className="flex flex-wrap gap-1">
          {[
            ['Stock', 0, 0],
            ['2″ level', 2, 0],
            ['3″/1″', 3, 1],
            ['4.5″/2″', 4.5, 2],
            ['6″/4″', 6, 4],
          ].map(([n, f, r]) => (
            <Btn key={String(n)} onClick={() => st.setStance({ liftFront: Number(f) * IN, liftRear: Number(r) * IN })}>
              {n}
            </Btn>
          ))}
        </div>
        <Note>Body and frame rise on the springs; tyres stay on the ground. Rake {spec.pitchDeg.toFixed(2)}° (nose {spec.pitchDeg < 0 ? 'up' : 'down'}).</Note>
      </Section>

      <Section title="Tyre calculator">
        <Select label="Size" value={TIRE_PRESETS.some((p) => p.id === s.tirePreset) ? s.tirePreset : 'custom'} options={[...TIRE_PRESETS.map((p) => ({ id: p.id, label: p.label })), { id: 'custom', label: 'Custom…' }]} onChange={setPreset} />
        {s.tirePreset === 'custom' && (
          <div className="grid grid-cols-3 gap-1.5 text-[10.5px] text-zinc-400">
            <label>
              Width mm
              <input className="studio-input w-full" type="number" value={s.tireWidth} onChange={(e) => {
                const t = metricTire(Number(e.target.value), aspect, s.tireRim);
                st.setStance({ tireWidth: t.width, tireDiameter: t.diameter });
              }} />
            </label>
            <label>
              Aspect %
              <input className="studio-input w-full" type="number" value={aspect} onChange={(e) => {
                const t = metricTire(s.tireWidth, Number(e.target.value), s.tireRim);
                st.setStance({ tireDiameter: t.diameter });
              }} />
            </label>
            <label>
              Rim in
              <input className="studio-input w-full" type="number" value={s.tireRim} onChange={(e) => {
                const rim = Number(e.target.value);
                const t = metricTire(s.tireWidth, aspect, rim);
                st.setStance({ tireRim: rim, wheelDiameter: rim, tireDiameter: t.diameter });
              }} />
            </label>
          </div>
        )}
        <table className="w-full text-[11px]">
          <tbody className="font-mono">
            <Row k="Overall diameter" v={fmtLen(s.tireDiameter, units, 1)} d={fmtDelta(s.tireDiameter - STOCK_TIRE.diameter, units)} />
            <Row k="Section width" v={fmtLen(s.tireWidth, units, 1)} d={fmtDelta(s.tireWidth - STOCK_TIRE.width, units)} />
            <Row k="Sidewall" v={fmtLen((s.tireDiameter - s.tireRim * IN) / 2, units, 1)} />
            <Row k="Lift from tyre (radius)" v={fmtDelta(spec.deltaRadius, units)} />
            <Row k="Speedo reads" v={Math.abs(spec.speedoErrorPct) < 0.05 ? 'accurate' : `${Math.abs(spec.speedoErrorPct).toFixed(1)}% ${spec.speedoErrorPct > 0 ? 'low' : 'high'}`} />
            <Row k="Revs / mile" v={`${spec.revsPerMileChange >= 0 ? '+' : ''}${spec.revsPerMileChange.toFixed(0)}`} />
          </tbody>
        </table>
      </Section>

      <Section title="Wheel">
        <Select label="Style" value={s.wheelStyle} options={WHEEL_STYLES} onChange={(v: WheelStyle) => st.setStance({ wheelStyle: v })} />
        <Slider label="Diameter" value={s.wheelDiameter} min={15} max={22} step={1} format={(v) => `${v}″`} onChange={(v) => st.setStance({ wheelDiameter: v, tireRim: v, tirePreset: 'custom', tireDiameter: v * IN + (s.tireDiameter - s.tireRim * IN) })} />
        <Slider label="Width" value={s.wheelWidth} min={6} max={12} step={0.5} format={(v) => `${v}″`} onChange={(v) => st.setStance({ wheelWidth: v })} />
        <Slider label="Offset (ET)" value={s.wheelOffset} min={-44} max={45} step={1} format={(v) => `${v > 0 ? '+' : ''}${v} mm`} onChange={(v) => st.setStance({ wheelOffset: v })} />
        <table className="w-full text-[11px]">
          <tbody className="font-mono">
            <Row k="Track width" v={fmtLen(spec.trackWidth, units, 0)} d={fmtDelta(spec.trackWidth - GM.trackFront, units)} />
            <Row k="Width over tyres" v={fmtLen(spec.overallWidthAtTires, units, 0)} />
            <Row k="Backspacing" v={fmtLen((s.wheelWidth * IN) / 2 + 12.7 + s.wheelOffset, units, 1)} />
          </tbody>
        </table>
        <Note>Stock Z71: 17×8 +33 mm, 6×120, 66.9 mm bore. Track = 1586 + 2 × (33 − ET).</Note>
      </Section>

      <Section title="Articulation & rub check">
        <Slider label="Steering angle (inner wheel)" value={s.steer} min={-38} max={38} step={0.5} format={(v) => `${v > 0 ? 'L ' : v < 0 ? 'R ' : ''}${Math.abs(v).toFixed(1)}°`} onChange={(v) => st.setStance({ steer: v })} />
        <LenSlider label="Front compression (+) / droop (−)" value={s.compress} min={-110} max={110} step={1} onChange={(v) => st.setStance({ compress: v })} />
        <div className="flex gap-1.5">
          <Btn onClick={() => st.setStance({ steer: 38, compress: 75 })}>Full lock + stuff</Btn>
          <Btn onClick={() => st.setStance({ steer: 0, compress: 0 })}>Centre</Btn>
        </div>
        <Toggle label="Rub checker" checked={s.rubCheck} onChange={(v) => st.setStance({ rubCheck: v })} />
        {st.rub.map((r) => (
          <div key={r.corner} className={`flex items-center justify-between rounded px-2 py-1 text-[11px] ${r.clearance < 0 ? 'bg-red-500/20 text-red-200' : r.clearance < 15 ? 'bg-amber-500/15 text-amber-200' : 'bg-emerald-500/10 text-emerald-200'}`}>
            <span>{r.corner === 'FL' ? 'Front left' : 'Front right'}</span>
            <span className="font-mono">
              {r.clearance < 0 ? `RUB ${fmtLen(-r.clearance, units, 1)} deep` : `${fmtLen(r.clearance, units, 1)} clear`} · {r.nearest}
            </span>
          </div>
        ))}
        <Toggle label="Model's baked tyre = stock 255/65R17" checked={s.modelTireIsStock} onChange={(v) => st.setStance({ modelTireIsStock: v })} hint="On: tyres are drawn relative to the model's own (oversized) tyre so the wheel-well fit matches the artist's model. Off: tyres drawn at true mm on a body calibrated to the wheelbase." />
        <Note>
          Approximate: vertex/centroid vs analytic tyre cylinder against the third-party mesh. Model tyre measures {m ? Math.round(m.modelTireDiameter * 1000) : '—'} mm vs GM 763 mm, so the sheet-metal is ~{m ? Math.round((m.modelTireDiameter / 0.763 - 1) * 100) : 0}% oversize around the wheels. Treat results as relative, verify with a tape.
        </Note>
      </Section>
    </div>
  );
}

function Row({ k, v, d }: { k: string; v: string; d?: string }) {
  return (
    <tr className="border-b border-white/5">
      <td className="py-0.5 font-sans text-zinc-400">{k}</td>
      <td className="py-0.5 text-right text-zinc-100">{v}</td>
      <td className="w-20 py-0.5 text-right text-amber-300/90">{d ?? ''}</td>
    </tr>
  );
}
