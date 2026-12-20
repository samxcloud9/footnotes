import type { PlanItem } from '../../types/domain';

const tone: Record<PlanItem['category'], string> = { protect: 'bg-ember', start: 'bg-ink', keep: 'bg-moss', stop: 'bg-transparent' };
const names: Record<PlanItem['category'], string> = { protect: 'Protect', start: 'Start', keep: 'Keep', stop: 'Stop' };

/** A single horizontal "ledger line" of weekly hours: committed vs free. */
export function TimeBudget({ items, available }: { items: PlanItem[]; available: number }) {
  const used = items.reduce((s, i) => s + i.hoursPerWeek, 0);
  const over = used > available;
  const cats = (['protect', 'start', 'keep'] as const).map((c) => ({ c, h: items.filter((i) => i.category === c).reduce((s, i) => s + i.hoursPerWeek, 0) }));
  return (
    <figure>
      <div className="flex h-12 w-full overflow-hidden rounded-slip border border-ink/30 bg-cream-light" role="img" aria-label={`${used} of ${available} weekly hours planned`}>
        {cats.map(({ c, h }) => h > 0 && (
          <div key={c} className={`${tone[c]} h-full transition-[width] duration-slow ease-fn`} style={{ width: `${Math.min(100, (h / available) * 100)}%` }} title={`${names[c]}: ${h} h`} />
        ))}
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs">
        {cats.map(({ c, h }) => <span key={c} className="flex items-center gap-2"><i className={`inline-block h-2.5 w-2.5 ${tone[c]}`} />{names[c]} {h} h</span>)}
        <span className={`ml-auto ${over ? 'font-semibold text-[#9F2E12]' : 'text-ink/70'}`}>{used} / {available} h a week{over ? ' — over budget' : ` · ${available - used} h unplanned`}</span>
      </figcaption>
    </figure>
  );
}
