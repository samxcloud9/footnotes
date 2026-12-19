import { useEffect, useState, type ReactNode } from 'react';
import { MessageCircle, ShieldCheck, LifeBuoy } from 'lucide-react';
import { Logo } from '../brand/Logo';
import { Asterisk } from '../brand/Asterisk';
import { href, type Route } from '../../hooks/useRoute';

export interface AppShellProps {
  route: Route;
  children: ReactNode;
  onOpenAssistant: () => void;
  /** Shown as a ribbon when a fictional sample persona is loaded. */
  sampleName?: string | null;
  onExitSample?: () => void;
}

const primary: { r: Route; label: string }[] = [
  { r: 'year', label: 'My Year' }, { r: 'discover', label: 'Discover' }, { r: 'next', label: 'Next Year' },
  { r: 'story', label: 'My Story' }, { r: 'sources', label: 'Sources' },
];

/** Product chrome: header, primary tabs (scrollable on phones), sample ribbon, floating Ask button. */
export function AppShell({ route, children, onOpenAssistant, sampleName, onExitSample }: AppShellProps) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <div className="min-h-[100dvh]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:bg-ink focus:px-4 focus:py-2 focus:text-cream">Skip to content</a>
      {sampleName && (
        <div className="bg-ink text-cream">
          <div className="page-x flex min-h-[40px] items-center justify-between gap-4 py-1.5 text-sm">
            <span className="flex items-center gap-2"><Asterisk size={14} className="shrink-0 text-ember" /><span>Reviewing sample input from <b className="font-semibold">{sampleName}</b>, a fictional persona.</span></span>
            {onExitSample && <a href={href('sources')} onClick={onExitSample} className="shrink-0 underline underline-offset-4">Use my own files</a>}
          </div>
        </div>
      )}
      <header className={`sticky top-0 z-40 bg-cream/95 backdrop-blur-[2px] transition-shadow duration-quick ${scrolled ? 'shadow-[0_1px_0_rgba(27,26,34,.18)]' : ''}`}>
        <div className="page-x flex h-16 items-center justify-between gap-4">
          <a href={href('landing')} aria-label="Footnotes home"><Logo className="text-[1.5rem]" /></a>
          <div className="flex items-center gap-1 sm:gap-2">
            <a href={href('guide')} className={`hidden min-h-[44px] items-center gap-2 rounded-slip px-3 text-sm font-medium hover:bg-ink/[.06] md:inline-flex ${route === 'guide' ? 'bg-ink/[.06]' : ''}`}><LifeBuoy size={16} aria-hidden /> Guide &amp; FAQ</a>
            <a href={href('trust')} className={`hidden min-h-[44px] items-center gap-2 rounded-slip px-3 text-sm font-medium hover:bg-ink/[.06] md:inline-flex ${route === 'trust' ? 'bg-ink/[.06]' : ''}`}><ShieldCheck size={16} aria-hidden /> Trust Centre</a>
            <button onClick={onOpenAssistant} className="inline-flex min-h-[44px] items-center gap-2 rounded-slip bg-ink px-4 text-sm font-semibold text-cream hover:bg-ink-soft" data-tour="ask">
              <MessageCircle size={16} aria-hidden /> Ask
            </button>
          </div>
        </div>
        <nav aria-label="Primary" className="page-x -mb-px overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <ul className="flex min-w-max gap-6 border-b border-ink/15 sm:gap-9">
            {[...primary, { r: 'guide' as Route, label: 'Guide' }, { r: 'trust' as Route, label: 'Trust' }].map(({ r, label }, i) => (
              <li key={r} className={i >= primary.length ? 'md:hidden' : ''}>
                <a href={href(r)} aria-current={route === r ? 'page' : undefined}
                  className={`relative flex min-h-[44px] items-center gap-1.5 pb-px text-[0.9375rem] font-semibold transition-colors ${route === r ? 'text-ink' : 'text-ink/55 hover:text-ink'}`}>
                  {route === r && <Asterisk size={11} className="text-ember" strokeWidth={2.4} />}
                  {label}
                  <span className={`absolute inset-x-0 bottom-0 h-[2px] origin-left bg-ink transition-transform duration-base ease-fn ${route === r ? 'scale-x-100' : 'scale-x-0'}`} />
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main" className="page-x pb-32">{children}</main>
      <footer className="page-x border-t border-ink/15 py-8 text-sm text-ink/60">
        <p className="max-w-3xl">Footnotes* can be wrong. Every insight shows its evidence, and you can correct or challenge any of it. Entries marked private are excluded from analysis and exports.</p>
      </footer>
    </div>
  );
}

/** Editorial page header used on every product screen. */
export function PageHeader({ label, index, title, voice, dek, aside }: { label: string; index: number; title: string; voice?: string; dek?: string; aside?: ReactNode }) {
  return (
    <div className="grid gap-6 pb-10 pt-10 sm:pt-14 lg:grid-cols-[1fr_auto] lg:items-end">
      <div>
        <p className="label mb-5 flex gap-4"><span>( {label} )</span><span className="index">{String(index).padStart(2, '0')} / 07</span></p>
        <h1 className="h1 max-w-[16ch]">{title}{voice && <> <span className="voice font-normal">{voice}</span></>}</h1>
        {dek && <p className="mt-5 max-w-[52ch] text-lg text-ink/75">{dek}</p>}
      </div>
      {aside}
    </div>
  );
}
