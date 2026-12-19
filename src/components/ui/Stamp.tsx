import type { Confidence } from '../../types/domain';

const copy: Record<Confidence, string> = { strong: 'Well evidenced', moderate: 'Some evidence', thin: 'Thin evidence' };

/** Ink-stamp confidence marker. Thin evidence is stated plainly, never hidden. */
export function ConfidenceStamp({ confidence, animate = false, className = '' }: { confidence: Confidence; animate?: boolean; className?: string }) {
  const tone = confidence === 'thin' ? 'text-ink/70 border-dashed border-ink/60' : confidence === 'moderate' ? 'text-moss border-moss' : 'text-ember-deep border-ember-deep';
  return (
    <span className={`inline-flex -rotate-[4deg] items-center border-2 px-2 py-1 font-mono text-[0.6875rem] font-medium uppercase tracking-[0.2em] ${tone} ${animate ? 'animate-press' : ''} ${className}`}>
      {copy[confidence]}
    </span>
  );
}
