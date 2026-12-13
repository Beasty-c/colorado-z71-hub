import { useState, type ReactNode } from 'react';
import { useStudio } from '../store/useStudio';
import { fmtLen } from '../lib/units';

export function Section({ title, children, defaultOpen = true, right }: { title: string; children: ReactNode; defaultOpen?: boolean; right?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-white/5">
      <button className="flex w-full items-center justify-between px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200" onClick={() => setOpen(!open)}>
        <span>
          <span className="mr-1.5 inline-block w-2 text-zinc-500">{open ? '▾' : '▸'}</span>
          {title}
        </span>
        {right}
      </button>
      {open && <div className="space-y-2.5 px-3 pb-3">{children}</div>}
    </div>
  );
}

/** Length slider: value in mm, display in the active unit system. */
export function LenSlider({ label, value, min, max, step = 1, onChange, digits = 0, hint }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; digits?: number; hint?: string }) {
  const units = useStudio((s) => s.ui.units);
  return <Slider label={label} value={value} min={min} max={max} step={step} onChange={onChange} format={(v) => fmtLen(v, units, digits)} hint={hint} />;
}

export function Slider({ label, value, min, max, step = 1, onChange, format, hint }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string; hint?: string }) {
  return (
    <label className="block" title={hint}>
      <div className="mb-1 flex items-baseline justify-between text-xs">
        <span className="text-zinc-300">{label}</span>
        <span className="font-mono text-[11px] text-sky-300">{format ? format(value) : value}</span>
      </div>
      <input type="range" className="studio-range w-full" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} onDoubleClick={() => onChange(Math.min(max, Math.max(min, 0)))} />
    </label>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-zinc-300" title={hint}>
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-4.5 w-8 shrink-0 rounded-full transition ${checked ? 'bg-sky-500' : 'bg-zinc-700'}`}
      >
        <span className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white transition ${checked ? 'left-4' : 'left-0.5'}`} />
      </button>
    </label>
  );
}

export function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <label className="flex items-center justify-between gap-2 text-xs text-zinc-300">
      <span className="shrink-0">{label}</span>
      <select className="studio-input max-w-[60%] flex-1" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Seg<T extends string>({ value, options, onChange, size = 'sm' }: { value: T; options: { id: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void; size?: 'sm' | 'xs' }) {
  return (
    <div className="inline-flex rounded-md bg-zinc-900/80 p-0.5 ring-1 ring-white/10">
      {options.map((o) => (
        <button
          key={o.id}
          title={o.title}
          onClick={() => onChange(o.id)}
          className={`rounded px-2 ${size === 'xs' ? 'py-0.5 text-[10px]' : 'py-1 text-[11px]'} font-medium transition ${value === o.id ? 'bg-sky-500/90 text-white' : 'text-zinc-400 hover:text-zinc-100'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Btn({ children, onClick, variant = 'ghost', title, disabled, className = '' }: { children: ReactNode; onClick?: () => void; variant?: 'ghost' | 'primary' | 'danger'; title?: string; disabled?: boolean; className?: string }) {
  const v =
    variant === 'primary'
      ? 'bg-sky-500 text-white hover:bg-sky-400'
      : variant === 'danger'
        ? 'bg-red-500/15 text-red-300 hover:bg-red-500/25 ring-1 ring-red-500/30'
        : 'bg-white/5 text-zinc-200 hover:bg-white/10 ring-1 ring-white/10';
  return (
    <button title={title} disabled={disabled} onClick={onClick} className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-40 ${v} ${className}`}>
      {children}
    </button>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="text-[10.5px] leading-snug text-zinc-500">{children}</p>;
}
