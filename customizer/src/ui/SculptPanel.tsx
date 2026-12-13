import { useStudio } from '../store/useStudio';
import { isSlot, mirrorSlot } from '../scene/slots';
import { getLattice, resetLattice } from '../sculpt/lattice';
import { fmtDelta } from '../lib/units';
import { DEFAULT_SCULPT } from '../store/defaults';
import { Btn, LenSlider, Note, Section, Slider, Toggle } from './controls';
import { coupledWith } from '../sculpt/coupling';

export function SculptPanel() {
  const st = useStudio();
  const sc = st.build.sculpt;
  const sym = st.build.symmetry;
  const units = st.ui.units;
  const slot = st.selectedSlot && isSlot(st.selectedSlot) ? st.selectedSlot : null;
  const lat = slot ? (st.build.lattices[slot] ?? getLattice(slot)) : null;

  const side = (L: keyof typeof sc, R: keyof typeof sc, v: number, which: 'L' | 'R') => {
    if (sym) st.setSculpt({ [L]: v, [R]: v });
    else st.setSculpt({ [which === 'L' ? L : R]: v });
  };
  const sideSel: 'L' | 'R' = slot && /_(L|LF|LR)$/.test(slot) ? 'L' : 'R';

  return (
    <div>
      <Section title="Mode">
        <div className="flex flex-wrap gap-1.5">
          <Btn variant={st.ui.mode === 'sculpt' ? 'primary' : 'ghost'} onClick={() => st.setUi({ mode: st.ui.mode === 'sculpt' ? 'select' : 'sculpt' })}>
            {st.ui.mode === 'sculpt' ? '● Sculpt mode' : 'Enter sculpt mode'}
          </Btn>
          {slot && (
            <Btn variant="danger" onClick={() => st.removeSlot(slot)}>
              Pull off {slot}
            </Btn>
          )}
        </div>
        <Toggle label="L/R symmetry lock (mirror across X=0)" checked={sym} onChange={(v) => st.setBuild({ symmetry: v })} />
        <Toggle label="Coupled seams (neighbours conform)" checked={st.build.coupling} onChange={(v) => st.setBuild({ coupling: v })} />
        <Toggle label="OEM ghost overlay" checked={st.ui.ghost} onChange={(v) => st.setUi({ ghost: v })} />
        <div className="rounded-md bg-black/30 p-2 text-[11px]">
          <div className="flex justify-between">
            <span className="text-zinc-400">Selected</span>
            <span className="font-mono text-zinc-200">{st.selectedSlot ?? 'none'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Max delta vs OEM</span>
            <span className="font-mono text-amber-300">{fmtDelta(st.sculptStats.maxDisp * 1000, units)}</span>
          </div>
          {slot && st.build.coupling && coupledWith(slot).length > 0 && (
            <div className="mt-1 text-[10px] text-zinc-500">conforms: {coupledWith(slot).join(', ')}</div>
          )}
        </div>
      </Section>

      <Section title="FFD control lattice">
        {slot && lat ? (
          <>
            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <span>Grid</span>
              {(
                [
                  [3, 3, 3],
                  [4, 3, 3],
                  [5, 3, 4],
                ] as [number, number, number][]
              ).map((d) => (
                <Btn key={d.join()} variant={lat.dims.join() === d.join() ? 'primary' : 'ghost'} onClick={() => resetLattice(slot, d)}>
                  {d.join('×')}
                </Btn>
              ))}
              <Btn variant="danger" onClick={() => resetLattice(slot)}>
                Reset
              </Btn>
            </div>
            <Toggle label="Show lattice handles" checked={st.ui.latticeVisible} onChange={(v) => st.setUi({ latticeVisible: v })} />
            <Note>
              In sculpt mode, click a pink handle and drag the gizmo. {sym && mirrorSlot(slot) ? `Mirrors to ${mirrorSlot(slot)}.` : sym ? 'Mirrors left↔right within the panel.' : ''}
            </Note>
          </>
        ) : (
          <Note>Select a mapped panel (click it in Sculpt mode) to get a lattice.</Note>
        )}
      </Section>

      <Section title="Fender bulge / flare width">
        <LenSlider label={sym ? 'Bulge (both sides)' : 'Bulge driver (L)'} value={sc.bulgeL} min={-20} max={150} onChange={(v) => side('bulgeL', 'bulgeR', v, 'L')} />
        {!sym && <LenSlider label="Bulge passenger (R)" value={sc.bulgeR} min={-20} max={150} onChange={(v) => side('bulgeL', 'bulgeR', v, 'R')} />}
      </Section>

      <Section title="Front wheel-arch opening">
        <LenSlider label={`Arch radius ${sym ? '' : sideSel}`} value={sideSel === 'L' ? sc.archRadiusL : sc.archRadiusR} min={-30} max={120} onChange={(v) => side('archRadiusL', 'archRadiusR', v, sideSel)} />
        <LenSlider label={`Arch raise ${sym ? '' : sideSel}`} value={sideSel === 'L' ? sc.archHeightL : sc.archHeightR} min={-20} max={120} onChange={(v) => side('archHeightL', 'archHeightR', v, sideSel)} />
        {!sym && <Note>Unlocked: edits the {sideSel === 'L' ? 'driver' : 'passenger'} side (select a fender to switch).</Note>}
        <LenSlider label="Rear arch radius (bedsides)" value={sc.rearArchRadius} min={-30} max={120} onChange={(v) => st.setSculpt({ rearArchRadius: v })} />
        <LenSlider label="Rear arch raise" value={sc.rearArchHeight} min={-20} max={120} onChange={(v) => st.setSculpt({ rearArchHeight: v })} />
      </Section>

      <Section title="Hood & bumper">
        <LenSlider label="Hood cowl height" value={sc.cowl} min={0} max={120} onChange={(v) => st.setSculpt({ cowl: v })} />
        <Slider label="Bumper chop / approach rake" value={sc.chop} min={0} max={35} step={0.5} format={(v) => `${v.toFixed(1)}°`} onChange={(v) => st.setSculpt({ chop: v })} />
        <Btn onClick={() => st.setSculpt(DEFAULT_SCULPT)}>Reset sliders</Btn>
      </Section>
    </div>
  );
}
