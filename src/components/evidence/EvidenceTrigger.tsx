import { forwardRef } from 'react';
import { Asterisk } from '../brand/Asterisk';

export interface EvidenceTriggerProps {
  count: number;
  expanded: boolean;
  onToggle: () => void;
  /** id of the drawer this trigger controls (aria-controls). */
  controls: string;
  size?: 'sm' | 'md' | 'lg';
  onDark?: boolean;
}

/**
 * The signature interaction: a raised asterisk beside a claim. Tapping it rotates the spokes,
 * turns the mark ember and unfurls the numbered footnotes. The count shows how many receipts back it.
 */
export const EvidenceTrigger = forwardRef<HTMLButtonElement, EvidenceTriggerProps>(function EvidenceTrigger(
  { count, expanded, onToggle, controls, size = 'md', onDark }, ref,
) {
  const px = size === 'lg' ? 34 : size === 'sm' ? 18 : 24;
  return (
    <button
      ref={ref} type="button" onClick={onToggle} aria-expanded={expanded} aria-controls={controls}
      aria-label={`${expanded ? 'Hide' : 'Show'} ${count} piece${count === 1 ? '' : 's'} of evidence`}
      className={`group relative -my-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center align-super transition-colors duration-quick ease-fn
        ${expanded ? 'text-ember' : onDark ? 'text-cream/80 hover:text-ember' : 'text-ink/80 hover:text-ember'}`}
    >
      <span className={`absolute inset-1.5 rounded-full transition-[transform,background] duration-base ease-fn ${expanded ? 'scale-100 bg-ember/15' : 'scale-50 bg-transparent group-hover:scale-90 group-hover:bg-ember/10'}`} />
      <Asterisk size={px} state={expanded ? 'active' : 'rest'} className="relative transition-transform duration-base ease-fn group-hover:rotate-[22.5deg]" />
      <span className={`absolute -right-0.5 top-0.5 font-mono text-[10px] font-medium leading-none tabular-nums ${onDark ? (expanded ? 'text-ember' : 'text-cream') : expanded ? 'text-ember-deep' : 'text-ink'}`}>{count}</span>
    </button>
  );
});
