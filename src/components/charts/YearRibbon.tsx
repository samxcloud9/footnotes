import { useState } from 'react';
import type { MonthSummary } from '../../types/domain';

export interface YearRibbonProps {
  months: MonthSummary[];
  selected: number | null;
  onSelect: (month: number) => void;
  /** Months to mark with an ember asterisk (from insights). */
  highlighted?: number[];
}

/**
 * Twelve paper strips, one per month. Height = how much happened (load), ink fill = energy.
 * Keyboard: arrow keys move between months (roving tabindex).
 */
export function YearRibbon({ months, selected, onSelect, highlighted = [] }: YearRibbonProps) {
  const [hover, setHover] = useState<number | null>(null);
  const move = (dir: number) => {
    const cur = selected ?? 0;
    const next = (cur + dir + 12) % 12;
    onSelect(next);
    requestAnimationFrame(() => document.getElementById(`month-${next}`)?.focus());
  };
  return (
    <div role="radiogroup" aria-label="Months of the year" className="grid grid-cols-12 items-end gap-[3px] sm:gap-1.5" onKeyDown={(e) => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}>
      {months.map((m) => {
        const sel = selected === m.month;
        const hi = highlighted.includes(m.month);
        return (
          <button
            id={`month-${m.month}`} key={m.month} role="radio" aria-checked={sel} tabIndex={sel || (selected === null && m.month === 0) ? 0 : -1}
            aria-label={`${m.label}: ${m.headline}. ${m.recordCount ?? 0} dated entries.`}
            onClick={() => onSelect(m.month)} onMouseEnter={() => setHover(m.month)} onMouseLeave={() => setHover(null)}
            className="group flex flex-col items-center gap-2 focus-visible:outline-offset-4"
          >
            <span className="relative flex h-[clamp(120px,22vw,240px)] w-full items-end">
              <span
                className={`relative w-full overflow-hidden rounded-t-[2px] border transition-[height,transform,background] duration-base ease-fn ${sel ? 'border-ink bg-cream-light' : 'border-ink/25 bg-cream-deep group-hover:border-ink/60'}`}
                style={{ height: `${m.load===0?6:12 + m.load * 0.88}%`, transform: sel || hover === m.month ? 'translateY(-6px)' : undefined }}
              >
                <span className={`absolute inset-x-0 bottom-0 transition-[height] duration-slow ease-fn ${sel ? 'bg-ember' : 'bg-ink'}`} style={{ height: `${m.load ? 100 : 0}%` }} />
              </span>
              {hi && <span aria-hidden className="absolute -top-5 left-1/2 -translate-x-1/2 font-display text-lg font-extrabold leading-none text-ember">*</span>}
            </span>
            <span className={`font-mono text-[10px] uppercase tracking-[0.1em] sm:text-xs ${sel ? 'text-ink' : 'text-ink/70'}`}>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}
