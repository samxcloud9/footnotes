import { Asterisk } from './Asterisk';

/** Wordmark: "Footnotes" set in display weight with the ember asterisk raised as a superscript. */
export function Logo({ className = '', onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span className={`inline-flex items-start font-display font-extrabold tracking-[-0.04em] leading-none ${onDark ? 'text-cream' : 'text-ink'} ${className}`}>
      Footnotes
      <Asterisk size={14} className="text-ember ml-[2px] -mt-[2px]" strokeWidth={2.4} />
      <span className="sr-only"> (Footnotes asterisk)</span>
    </span>
  );
}
