import { useId, useRef, useState } from 'react';
import { Swords } from 'lucide-react';
import type { Evidence, Insight } from '../../types/domain';
import { EvidenceTrigger } from './EvidenceTrigger';
import { FootnoteDrawer } from './FootnoteDrawer';
import { ConfidenceStamp } from '../ui/Stamp';

const kindLabel: Record<Insight['kind'], string> = {
  pattern: 'Pattern', 'turning-point': 'Turning point', 'blind-spot': 'Blind spot', win: 'Quiet win', drain: 'Drain',
};

export interface InsightCardProps {
  insight: Insight;
  index: number;
  onInspect: (insight: Insight, evidence?: Evidence) => void;
  onCorrect: (insight: Insight, evidence?: Evidence) => void;
  onChallenge: (insight: Insight) => void;
  /** Start with footnotes open (used in previews). */
  defaultOpen?: boolean;
  layout?: 'row' | 'compact';
}

/** An editorial claim with its asterisk. Not a card grid: rows separated by rules, numbered like a ledger. */
export function InsightCard({ insight, index, onInspect, onCorrect, onChallenge, defaultOpen = false, layout = 'row' }: InsightCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const status = insight.status && insight.status !== 'original' ? insight.status : null;
  return (
    <article
      className={`relative border-t border-ink/20 ${layout === 'row' ? 'grid gap-x-10 gap-y-3 py-8 md:grid-cols-[88px_1fr]' : 'py-6'}`}
      onKeyDown={(e) => { if (e.key === 'Escape' && open) { setOpen(false); triggerRef.current?.focus(); } }}
    >
      {layout === 'row' && <span className="index pt-2">{String(index).padStart(2, '0')}</span>}
      <div>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="label text-ink/60">{kindLabel[insight.kind]}</span>
          <ConfidenceStamp confidence={insight.confidence} />
          {status && <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-moss">· {status === 'challenged' ? 'You challenged this' : status === 'corrected' ? 'You corrected this' : status}</span>}
        </div>
        <h3 className="max-w-[26ch] font-display text-[clamp(1.6rem,3vw,2.5rem)] font-extrabold leading-[1] tracking-[-0.035em]">
          {insight.title}
          <EvidenceTrigger ref={triggerRef} count={insight.evidence.length} expanded={open} onToggle={() => setOpen((o) => !o)} controls={id} />
        </h3>
        <p className="mt-3 max-w-read text-ink/80">{insight.body}</p>
        {insight.caveat && (
          <p className="mt-3 max-w-read border-l-2 border-ink/40 pl-3 text-sm text-ink/75"><span className="font-semibold">Plain admission: </span>{insight.caveat}</p>
        )}
        {insight.userNote && <p className="voice mt-3 max-w-read text-ink/70">Your note: “{insight.userNote}”</p>}
        <FootnoteDrawer id={id} open={open} evidence={insight.evidence} onInspect={(e) => onInspect(insight, e)} onCorrect={(e) => onCorrect(insight, e)} />
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-1">
          <button className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold underline decoration-ink/30 underline-offset-4 hover:decoration-ember" onClick={() => onChallenge(insight)}>
            <Swords size={15} aria-hidden /> Challenge this
          </button>
          <button className="inline-flex min-h-[44px] items-center text-sm font-semibold underline decoration-ink/30 underline-offset-4 hover:decoration-ember" onClick={() => onInspect(insight)}>
            How was this worked out?
          </button>
        </div>
      </div>
    </article>
  );
}
