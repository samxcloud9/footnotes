import { createElement, useEffect, useRef, useState, type ReactNode, type JSX } from 'react';

/** Plays a single fade-up when 15% visible. Content is always in the DOM and readable. */
export function Reveal({ children, as = 'div', delay = 0, className = '' }: { children: ReactNode; as?: keyof JSX.IntrinsicElements; delay?: number; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  return createElement(as, { ref, className: `reveal ${inView ? 'is-in' : ''} ${className}`, style: { transitionDelay: `${delay}ms` } }, children);
}

export function useInView(ref: React.RefObject<Element | null>, threshold = 0.15) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    if (!('IntersectionObserver' in window)) { setInView(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect(); } }, { threshold, rootMargin: '0px 0px -5% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold, inView]);
  return inView;
}

/** Headline whose letters rise with a 40 ms stagger. Screen readers get the plain string. */
export function SplitHeadline({ text, className = '', as = 'h1', voiceWords = [] }: { text: string; className?: string; as?: 'h1' | 'h2' | 'h3' | 'p'; voiceWords?: string[] }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, 0.2);
  let n = 0;
  const words = text.split(' ');
  return createElement(
    as,
    { ref, className: `${className} ${inView ? 'is-in' : ''}`, 'aria-label': text },
    words.map((w, wi) => {
      const voice = voiceWords.includes(w.replace(/[.,!?]/g, ''));
      return (
        <span key={wi} aria-hidden className={`inline-block whitespace-nowrap ${voice ? 'voice font-normal tracking-[-0.02em] text-[1.06em]' : ''}`}>
          {[...w].map((ch, ci) => (
            <span key={ci} className="letter" style={{ transitionDelay: `${Math.min(n++ * 40, 1400)}ms` }}>{ch}</span>
          ))}
          {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      );
    }),
  );
}
