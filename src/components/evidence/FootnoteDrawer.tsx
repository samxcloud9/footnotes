import { CalendarDays, FileText, Lock, NotebookPen, Receipt, ScanSearch, Activity, Users, MessageSquareWarning } from 'lucide-react';
import type { Evidence, SourceKind } from '../../types/domain';
import { cleanExcerpt } from '../../lib/text';

const icon: Record<SourceKind, typeof FileText> = {
  journal: NotebookPen, calendar: CalendarDays, expenses: Receipt, activity: Activity, 'project-log': FileText, retro: Users, other: FileText,
};
const superscripts = ['¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
export const sup = (n: number) => superscripts[n - 1] ?? `${n}`;

export interface FootnoteDrawerProps {
  id: string;
  open: boolean;
  evidence: Evidence[];
  /** Opens the inspection dialog focused on one piece of evidence. */
  onInspect?: (evidence: Evidence) => void;
  /** Opens the correction dialog for one piece of evidence. */
  onCorrect?: (evidence: Evidence) => void;
  onDark?: boolean;
}

/**
 * The footnotes themselves. A hairline footnote rule draws across, then numbered receipts
 * drop in one by one. Private evidence is redacted with a black strip: it informed the insight
 * but is never displayed or exported.
 */
export function FootnoteDrawer({ id, open, evidence, onInspect, onCorrect, onDark }: FootnoteDrawerProps) {
  return (
    <div
      id={id} role="region" aria-label="Supporting evidence" aria-hidden={!open}
      className={`grid ${open ? 'is-open grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      style={{ transition: `grid-template-rows .8s var(--ease), visibility 0s linear ${open ? '0s' : '.8s'}`, visibility: open ? 'visible' : 'hidden' }}
    >
      <div className="overflow-hidden">
        <div className="pt-5">
          <div className={`draw-rule mb-4 h-px w-28 ${onDark ? 'bg-cream/50' : 'bg-ink/50'}`} />
          <ol key={String(open)} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {evidence.map((e, i) => {
              const Icon = icon[e.sourceKind] ?? FileText;
              return (
                <li key={e.id} className={`slip slip-torn px-4 pt-3.5 ${open ? 'animate-slip' : ''}`} style={{ animationDelay: `${120 + i * 80}ms`, rotate: `${(i % 2 ? 0.4 : -0.5)}deg` }}>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink/70">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="font-serif text-xl normal-case not-italic leading-none text-ember-deep">{sup(i + 1)}</span>
                      <Icon size={13} aria-hidden className="shrink-0" />
                      <span className="truncate">{e.sourceName}</span>
                    </span>
                    {e.date && <time dateTime={e.date} className="shrink-0">{new Date(e.date + 'T00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time>}
                  </div>
                  {e.private ? (
                    <div className="mt-3 flex items-center gap-2">
                      <span className="h-5 flex-1 bg-ink" aria-hidden />
                      <span className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em]"><Lock size={12} aria-hidden /> Private</span>
                      <span className="sr-only">This evidence is private. It informed the insight but is never shown or shared.</span>
                    </div>
                  ) : (
                    <blockquote className="voice mt-2 text-[1.0625rem] leading-snug">“{cleanExcerpt(e.excerpt, e.date)}”</blockquote>
                  )}
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-ink/25 pt-2">
                    <span className="font-mono text-[11px] text-ink/70">{e.locator}</span>
                    <span className="flex gap-1">
                      {onInspect && !e.private && (
                        <button onClick={() => onInspect(e)} className="inline-flex min-h-[36px] items-center gap-1 rounded-slip px-2 text-xs font-semibold hover:bg-ink/10" aria-label={`Inspect evidence ${i + 1}`}>
                          <ScanSearch size={14} aria-hidden /> Inspect
                        </button>
                      )}
                      {onCorrect && (
                        <button onClick={() => onCorrect(e)} className="inline-flex min-h-[36px] items-center gap-1 rounded-slip px-2 text-xs font-semibold hover:bg-ink/10" aria-label={`Correct evidence ${i + 1}`}>
                          <MessageSquareWarning size={14} aria-hidden /> Not right?
                        </button>
                      )}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
