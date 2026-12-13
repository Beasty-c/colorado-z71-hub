import { useStudio } from '../store/useStudio';
import { computeSpecs } from '../lib/specSummary';
import { fmtLen } from '../lib/units';

export function SpecHud() {
  const build = useStudio((s) => s.build);
  const units = useStudio((s) => s.ui.units);
  const rub = useStudio((s) => s.rub);
  const compare = useStudio((s) => s.ui.compare);
  const s = computeSpecs(build);
  const worst = rub.length ? Math.min(...rub.map((r) => r.clearance)) : null;
  const cells: [string, string, string?][] = [
    ['Ground clr', fmtLen(s.groundClearanceMin, units)],
    ['Height', fmtLen(s.overallHeight, units)],
    ['Track', fmtLen(s.trackWidth, units)],
    ['Bulge', fmtLen(s.fenderBulge, units)],
    ['Tyre', fmtLen(s.tireDiameter, units)],
    ['Rub', worst === null ? 'off' : worst < 0 ? `${fmtLen(-worst, units, 1)} hit` : `${fmtLen(worst, units, 1)} clr`, worst !== null && worst < 0 ? 'text-red-300' : worst !== null && worst < 15 ? 'text-amber-300' : undefined],
  ];
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1.5">
      {compare === 'split' && (
        <div className="flex w-full justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          <span>← stock</span>
        </div>
      )}
      <div className="pointer-events-auto flex gap-px overflow-hidden rounded-lg bg-black/55 ring-1 ring-white/10 backdrop-blur">
        {cells.map(([k, v, cls]) => (
          <div key={k} className="px-2.5 py-1.5">
            <div className="text-[9px] uppercase tracking-wider text-zinc-500">{k}</div>
            <div className={`font-mono text-[12px] ${cls ?? 'text-zinc-100'}`}>{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Credit() {
  const source = useStudio((s) => s.modelSource);
  if (source !== 'glb') return null;
  return (
    <div className="absolute right-3 bottom-3 max-w-[340px] text-right text-[9.5px] leading-tight text-zinc-500">
      Based on “
      <a className="underline hover:text-zinc-300" href="https://sketchfab.com/3d-models/chevy-colorado-z71-4x4-2015-3b1f1f7c18b64be69f46a75f9a152da5" target="_blank" rel="noreferrer">
        Chevy Colorado Z71 4x4 2015
      </a>
      ” by{' '}
      <a className="underline hover:text-zinc-300" href="https://sketchfab.com/David_Holiday" target="_blank" rel="noreferrer">
        David_Holiday
      </a>
      , licensed{' '}
      <a className="underline hover:text-zinc-300" href="http://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
        CC-BY-4.0
      </a>
      . Modified.
    </div>
  );
}

export function Toast() {
  const t = useStudio((s) => s.toast);
  if (!t) return null;
  return <div className="absolute top-3 left-1/2 -translate-x-1/2 rounded-md bg-zinc-900/90 px-3 py-1.5 text-xs text-zinc-100 shadow-lg ring-1 ring-white/10">{t}</div>;
}

export function Loading() {
  const status = useStudio((s) => s.modelStatus);
  const p = useStudio((s) => s.modelProgress);
  if (status !== 'loading') return null;
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
      <div className="w-64 rounded-lg bg-zinc-900/90 p-4 text-xs text-zinc-300 ring-1 ring-white/10">
        <div className="mb-2">{p < 1 ? 'Loading model…' : 'Calibrating and tagging parts…'}</div>
        <div className="h-1.5 overflow-hidden rounded bg-zinc-800">
          <div className="h-full bg-sky-500 transition-all" style={{ width: `${Math.round(p * 100)}%` }} />
        </div>
      </div>
    </div>
  );
}

export function Hint() {
  const mode = useStudio((s) => s.ui.mode);
  const sel = useStudio((s) => s.selectedSlot);
  const msg =
    mode === 'map'
      ? 'MAP: click meshes to pick, shift-click to add, then assign in the Part Mapper'
      : mode === 'remove'
        ? 'PULL OFF: click a panel to send it to the Removed Parts tray'
        : mode === 'sculpt'
          ? sel
            ? `SCULPT ${sel}: click a pink handle, drag the gizmo`
            : 'SCULPT: click a panel to build its lattice'
          : null;
  if (!msg) return null;
  return <div className="pointer-events-none absolute top-3 left-3 rounded bg-black/50 px-2 py-1 text-[10.5px] font-medium tracking-wide text-sky-200 ring-1 ring-sky-400/20">{msg}</div>;
}
