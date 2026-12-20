import { useEffect, useId, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { Logo } from '../components/brand/Logo';
import { Asterisk } from '../components/brand/Asterisk';
import { Button } from '../components/ui/Button';
import { Reveal, SplitHeadline } from '../components/ui/Reveal';
import { AnalysisProgress } from '../components/ui/AnalysisProgress';
import { EvidenceTrigger } from '../components/evidence/EvidenceTrigger';
import { JournalHero } from '../components/hero/JournalHero';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import { FaqList, FAQ } from '../screens/Guide';
import { SAMPLE_PERSONAS, type SamplePersona } from '../samples/sampleInputs';
import { useAnalysis } from '../hooks/useAnalysis';
import { href, navigate } from '../hooks/useRoute';

export const PENDING_BELIEF_KEY = 'footnotes.pendingBelief';

/** Marketing / entry page. Every control here either navigates or runs the real pipeline. */
export function Landing() {
  return (
    <div className="overflow-x-clip">
      <a href="#hero" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:bg-ink focus:px-4 focus:py-2 focus:text-cream">Skip to content</a>
      <Nav />
      <Hero />
      <TryIt />
      <PerceptionGapIntro />
      <HowItWorks />
      <CaseStudies />
      <EvidenceAnatomy />
      <PrivacyPreview />
      <PlanningPreview />
      <section id="faq" aria-labelledby="faq-h" className="page-x mx-auto max-w-page py-28">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div><p className="label mb-5">( FAQ ) <span className="index ml-3">08 / 09</span></p><h2 id="faq-h" className="h1">Still <span className="voice font-normal">wondering?</span></h2></div>
          <FaqList items={FAQ} />
        </div>
      </section>
      <FinalCta />
      <SiteFooter />
    </div>
  );
}

function Nav() {
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = scrollY;
    const on = () => {
      const y = scrollY; setSolid(y > 10);
      if (Math.abs(y - last) > 6) { setHidden(y > last && y > 140); last = y; }
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const links = [['How it works', '#how'], ['Privacy', '#privacy'], ['FAQ', '#faq']];
  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-[transform,background,box-shadow] duration-base ease-fn ${hidden ? '-translate-y-full' : ''} ${solid ? 'bg-cream shadow-[0_1px_0_rgba(27,26,34,.15)]' : ''}`}>
      <nav aria-label="Main" className="page-x mx-auto flex h-16 max-w-page items-center justify-between gap-4 sm:h-20">
        <a href="#/" aria-label="Footnotes home"><Logo className="text-[1.6rem] sm:text-[1.75rem]" /></a>
        <ul className="hidden items-center gap-10 text-[0.9375rem] font-medium md:flex">
          {links.map(([l, h]) => <li key={h}><a href={h} onClick={(e) => { e.preventDefault(); document.querySelector(h)?.scrollIntoView({ behavior: 'smooth' }); }} className="relative py-2 after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-base after:ease-fn hover:after:scale-x-100">{l}</a></li>)}
        </ul>
        <Button size="sm" onClick={() => navigate('sources')} className="!min-h-[44px] !px-4">Start</Button>
      </nav>
    </header>
  );
}

function Hero() {
  const section = useRef<HTMLElement>(null);
  // Desktop pins the hero, so opening runs over the pinned stretch; on small screens it runs as the hero scrolls away.
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  const { scrollYProgress: passing } = useScroll({ target: section, offset: ['start start', 'end start'] });
  const progress = useTransform(() => (window.matchMedia('(min-width: 1024px)').matches ? scrollYProgress.get() : passing.get() * 2.2));
  const open = useSpring(useTransform(progress, [0, 0.9], [0, 1], { clamp: true }), { stiffness: 70, damping: 20, mass: 0.9 });
  const hint = useTransform(open, [0, 0.06], [1, 0]);
  return (
    // Desktop: the hero pins for ~1.3 screens while scrolling opens the journal (CSS sticky, no JS pin).
    <section id="hero" ref={section} aria-labelledby="hero-h" className="relative lg:h-[230svh]">
      <div className="relative overflow-hidden pt-20 lg:sticky lg:top-0 lg:h-[100svh]">
      <img src="/assets/leaf-shadow.webp" alt="" aria-hidden className="photo-blend pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50" />
      <div className="page-x relative mx-auto grid max-w-page items-center gap-4 lg:h-[calc(100svh-5rem)] lg:grid-cols-[1.08fr_1fr]">
        <div className="relative z-10 pt-6 lg:pt-0">
          <p className="label mb-6 flex items-center gap-3"><Asterisk size={14} state="draw" className="text-ember" /> An honest year-in-review</p>
          <SplitHeadline as="h1" text="Your life is more than its headlines." voiceWords={['headlines']} className="display text-[clamp(3.4rem,8.6vw,9.5rem)]" />
          <Reveal delay={900}>
            <p className="mt-7 max-w-[42ch] text-lg text-ink/75 sm:text-xl">Bring your journal, calendar, spending and project logs. Footnotes reads them with AI and shows the evidence behind every insight, including the quiet ones.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button size="lg" arrow onClick={() => navigate('sources')}>Start reflecting</Button>
              <Button variant="ghost" onClick={() => document.querySelector('#cases')?.scrollIntoView({ behavior: 'smooth' })}>Try sample input</Button>
            </div>
          </Reveal>
        </div>
        <motion.div initial={{ opacity: 0, y: 48 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', visualDuration: 0.9, bounce: 0.1, delay: 0.2 }}>
          <JournalHero open={open} className="relative -mx-[6vw] aspect-[4/3.6] sm:mx-0 lg:aspect-auto lg:h-[min(88svh,900px)]" />
        </motion.div>
      </div>
      <motion.p aria-hidden style={{ opacity: hint }} className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 font-mono text-[11px] uppercase tracking-[0.22em] text-ink/70 lg:block">Scroll to open · drag to turn</motion.p>
      </div>
    </section>
  );
}

/** Interactive preview: real analysis of a few pasted lines (prefilled with labelled sample input). */
function TryIt() {
  const sample = SAMPLE_PERSONAS[0].files[0].content.split('\n').slice(0, 16).join('\n');
  const [text, setText] = useState(sample);
  const analysis = useAnalysis();
  const busy = analysis.phase.step === 'uploading' || analysis.phase.step === 'analysing';
  const run = async () => {
    try {
      await analysis.uploadAndAnalyse([new File([text], 'pasted-notes.md', { type: 'text/markdown' })], text === sample ? `${SAMPLE_PERSONAS[0].name} (sample input)` : null);
      navigate('discover');
    } catch { /* AnalysisProgress shows the honest error */ }
  };
  return (
    <section aria-labelledby="try-h" className="bg-ink py-24 text-cream sm:py-32">
      <div className="page-x mx-auto grid max-w-page gap-12 lg:grid-cols-[1fr_1.15fr]">
        <Reveal>
          <p className="label mb-5 text-cream/75">( Try it ) <span className="index ml-3">01 / 09</span></p>
          <h2 id="try-h" className="h1">Paste a few lines. <span className="voice font-normal text-ember">See what they mean.</span></h2>
          <p className="mt-6 max-w-[44ch] text-lg text-cream/75">This runs the real analysis on whatever is in the box. It is prefilled with sample input from a fictional founder’s journal; replace it with your own notes if you like.</p>
        </Reveal>
        <Reveal delay={150}>
          <form onSubmit={(e) => { e.preventDefault(); run(); }} className="slip slip-torn p-5 sm:p-7">
            <label htmlFor="try-text" className="mb-3 flex items-center justify-between font-mono text-xs uppercase tracking-[0.14em] text-ink/70">
              <span>{text === sample ? 'Sample input · aanya-journal-2026.md' : 'Your notes'}</span>
              {text !== sample && <button type="button" onClick={() => setText(sample)} className="underline underline-offset-4">Reset</button>}
            </label>
            <textarea id="try-text" value={text} onChange={(e) => setText(e.target.value)} rows={12} spellCheck={false}
              className="w-full resize-y bg-transparent font-mono text-[13px] leading-relaxed text-ink focus:outline-none" />
            <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-dashed border-ink/25 pt-4">
              <Button type="submit" loading={busy} disabled={text.trim().length < 40} arrow>Read these notes</Button>
              <span className="text-sm text-ink/70">Results open in Discover, each with its evidence.</span>
            </div>
            <div className="text-ink"><AnalysisProgress phase={analysis.phase} /></div>
          </form>
        </Reveal>
      </div>
    </section>
  );
}

/** Perception Gap: the user writes a belief now; the model tests it once their files are read. */
function PerceptionGapIntro() {
  const [belief, setBelief] = useState('');
  return (
    <section aria-labelledby="gap-h" className="page-x mx-auto max-w-page py-28 sm:py-36">
      <p className="label mb-5">( The perception gap ) <span className="index ml-3">02 / 09</span></p>
      <SplitHeadline as="h2" text="Some things take a year to see." voiceWords={['see']} className="h1 max-w-[14ch]" />
      <div className="mt-14 grid items-stretch gap-0 border-t border-ink lg:grid-cols-[1fr_auto_1fr]">
        <form className="pt-8" onSubmit={(e) => { e.preventDefault(); if (belief.trim().length < 6) return; try { sessionStorage.setItem(PENDING_BELIEF_KEY, belief.trim()); } catch { /* */ } navigate('discover'); }}>
          <label htmlFor="belief" className="label mb-4 block text-ink/70">You believe</label>
          <input id="belief" value={belief} onChange={(e) => setBelief(e.target.value)} placeholder="“I do my best work under pressure.”"
            className="w-full border-b border-ink/30 bg-transparent pb-3 font-display text-[clamp(1.6rem,3.4vw,3rem)] font-extrabold leading-tight tracking-[-0.03em] placeholder:text-ink/60 focus:border-ink focus:outline-none" />
          <Button type="submit" className="mt-6" disabled={belief.trim().length < 6} arrow>Test it against my year</Button>
        </form>
        <div className="flex items-center justify-center py-10 lg:px-14 lg:py-0" aria-hidden><Asterisk size={64} state={belief ? 'active' : 'rest'} className={belief ? 'text-ember' : 'text-ink/30'} /></div>
        <div className="pt-8">
          <p className="label mb-4 text-ember-deep">The evidence says</p>
          <p className="voice text-[clamp(1.6rem,3.2vw,2.75rem)] leading-[1.08] text-ink/70">Footnotes checks your belief against what your own files show, then sets the two side by side, with the receipts.</p>
        </div>
      </div>
    </section>
  );
}

const steps = [
  { n: '01', t: 'Bring what you have', d: 'Journal notes, calendar exports, expense or activity CSVs, project logs, retros.', img: '/assets/receipt-spike.webp' },
  { n: '02', t: 'AI reads every entry', d: 'Patterns, turning points and blind spots, each tied to specific lines in your files.', img: '/assets/journal-open.webp' },
  { n: '03', t: 'Ask, correct, challenge', d: '“Which months drained me most, and why?” Push back, and it revises or defends with evidence.', img: '/assets/stamp-pad.webp' },
  { n: '04', t: 'Plan and share safely', d: 'A realistic plan for next year and a story that leaves out whatever you mark private.', img: '/assets/calendar-fan.webp' },
];
function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-h" className="bg-cream-deep py-28 sm:py-36">
      <div className="page-x mx-auto max-w-page">
        <p className="label mb-5">( How it works ) <span className="index ml-3">03 / 09</span></p>
        <h2 id="how-h" className="h1 max-w-[18ch]">From scattered files to <span className="voice font-normal">a year you understand.</span></h2>
        <ol className="mt-16">
          {steps.map((s, i) => (
            <Reveal as="li" key={s.n} className={`grid items-center gap-6 border-t border-ink/25 py-8 md:grid-cols-[80px_1fr_1fr_220px] md:gap-10`} delay={i * 60}>
              <span className="index">{s.n}</span>
              <h3 className="font-display text-[clamp(1.75rem,3vw,2.75rem)] font-extrabold leading-none tracking-[-0.035em]">{s.t}</h3>
              <p className="max-w-[40ch] text-ink/75">{s.d}</p>
              <img src={s.img} alt="" loading="lazy" className="photo-soft aspect-[4/3] w-full max-w-[260px] object-cover md:max-w-none" />
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function CaseStudies() {
  const [active, setActive] = useState<SamplePersona>(SAMPLE_PERSONAS[0]);
  const analysis = useAnalysis();
  const busy = analysis.phase.step === 'uploading' || analysis.phase.step === 'analysing';
  const run = async () => { try { await analysis.loadSample(active); navigate('year'); } catch { /* shown below */ } };
  return (
    <section id="cases" aria-labelledby="cases-h" className="page-x mx-auto max-w-page py-28 sm:py-36">
      <p className="label mb-5">( Sample input ) <span className="index ml-3">04 / 09</span></p>
      <h2 id="cases-h" className="h1 max-w-[16ch]">Three years, <span className="voice font-normal">three kinds of evidence.</span></h2>
      <p className="mt-6 max-w-[56ch] text-lg text-ink/75">Fictional people with real-looking files. Pick one to see its raw input, then run the same analysis your own files would get. Nothing here is pre-written.</p>
      <div role="tablist" aria-label="Sample personas" className="mt-12 flex flex-wrap gap-2">
        {SAMPLE_PERSONAS.map((p) => (
          <button key={p.id} role="tab" aria-selected={active.id === p.id} onClick={() => { setActive(p); analysis.reset(); }}
            className={`min-h-[48px] rounded-full border px-5 font-semibold transition-colors duration-quick ${active.id === p.id ? 'border-ink bg-ink text-cream' : 'border-ink/25 hover:border-ink'}`}>
            {p.id === 'founder' ? 'Founder' : p.id === 'student' ? 'Student' : 'Studio Team'}
          </button>
        ))}
      </div>
      <div key={active.id} role="tabpanel" className="mt-8 grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="animate-slip">
          <h3 className="font-display text-[clamp(2.25rem,4.5vw,4rem)] font-extrabold leading-none tracking-[-0.04em]">{active.name}</h3>
          <p className="voice mt-2 text-2xl text-ink/75">{active.role}</p>
          <p className="mt-5 max-w-[44ch] text-lg">{active.blurb}</p>
          <Button className="mt-8" size="lg" onClick={run} loading={busy} arrow>Analyse {active.mode === 'team' ? 'their' : 'this'} year</Button>
          <AnalysisProgress phase={analysis.phase} />
        </div>
        <div className="relative min-h-[360px]">
          {active.files.slice(0, 3).map((f, i) => (
            <figure key={f.name} className="slip slip-torn animate-slip absolute w-[88%] p-4 sm:w-[78%]"
              style={{ top: `${i * 64}px`, left: `${i * 6}%`, rotate: `${[-2, 1.5, -0.6][i]}deg`, animationDelay: `${i * 90}ms`, zIndex: i }}>
              <figcaption className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink/70">Sample input · {f.name}</figcaption>
              <pre className="max-h-[200px] overflow-hidden whitespace-pre-wrap font-mono text-[12px] leading-relaxed">{f.content.split('\n').slice(0, 9).join('\n')}</pre>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/** "Don't take our word for it." A labelled anatomy diagram of the asterisk, interactive. */
function EvidenceAnatomy() {
  const [open, setOpen] = useState(true);
  const id = useId();
  const slips = [
    { n: '¹', src: 'journal.md · Mar 9 entry', body: 'The exact line from your journal that supports the claim.' },
    { n: '²', src: 'calendar.ics · week of Mar 2', body: 'The calendar pattern that agrees with it.' },
    { n: '³', src: 'expenses.csv · row 214', body: 'A spending row that points the same way.' },
  ];
  return (
    <section aria-labelledby="ev-h" className="bg-ink py-28 text-cream sm:py-36">
      <div className="page-x mx-auto max-w-page">
        <p className="label mb-5 text-cream/75">( Evidence ) <span className="index ml-3">05 / 09</span></p>
        <SplitHeadline as="h2" text="Don’t take our word for it." voiceWords={['word']} className="h1 max-w-[14ch]" />
        <div className="mt-16 grid gap-14 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="label mb-4 text-cream/75">Anatomy of an insight · diagram</p>
            <p className="font-display text-[clamp(1.75rem,3.4vw,3rem)] font-extrabold leading-[1.02] tracking-[-0.035em]">
              An insight about your year appears here
              <EvidenceTrigger count={3} expanded={open} onToggle={() => setOpen(!open)} controls={id} onDark size="lg" />
            </p>
            <p className="mt-5 max-w-[46ch] text-cream/70">Tap the asterisk. Every claim unfolds into numbered receipts from your own files. When there aren’t enough, the insight is stamped “Thin evidence” and says why.</p>
          </div>
          <ol id={id} aria-label="Example evidence slips" className={`grid gap-3 transition-opacity duration-base ${open ? 'opacity-100' : 'opacity-0'}`}>
            {open && slips.map((s, i) => (
              <li key={s.n} className="slip slip-torn animate-slip px-5 pt-4" style={{ animationDelay: `${i * 90}ms`, rotate: `${[-0.8, 0.5, -0.3][i]}deg` }}>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink/70"><span className="font-serif text-xl normal-case text-ember-deep">{s.n}</span> {s.src}</p>
                <p className="voice mt-1 text-lg">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function PrivacyPreview() {
  const guarantees = [
    ['Mark anything private', 'Entries marked private are excluded before model analysis and never exported.'],
    ['Per-file permissions', 'Choose what each file may be used for: insights, excerpts, or stories.'],
    ['Delete in one step', 'Remove a file, or everything, whenever you like.'],
    ['No keys in your browser', 'The AI runs on the Footnotes server. Nothing secret ships to this page.'],
  ];
  return (
    <section id="privacy" aria-labelledby="priv-h" className="relative overflow-hidden bg-ink-soft py-28 text-cream sm:py-36">
      <div className="page-x relative mx-auto grid max-w-page items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="label mb-5 text-cream/75">( Privacy centre ) <span className="index ml-3">06 / 09</span></p>
          <SplitHeadline as="h2" text="Some moments are yours alone." voiceWords={['alone']} className="h1 max-w-[13ch]" />
          <ul className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {guarantees.map(([t, d], i) => (
              <Reveal as="li" key={t} delay={i * 70}>
                <p className="flex items-center gap-2 text-lg font-semibold"><Lock size={16} className="text-ember" aria-hidden /> {t}</p>
                <p className="mt-1 text-cream/70">{d}</p>
              </Reveal>
            ))}
          </ul>
          <a href={href('trust')} className="mt-10 inline-flex min-h-[44px] items-center border-b-[1.5px] border-cream font-semibold hover:text-ember">Open the Trust Centre</a>
        </div>
        <Reveal delay={150} className="relative">
          <img src="/assets/padlock-bundle.webp" alt="Letters tied with orange string and a brass padlock" loading="lazy" className="photo-soft-dark w-full" />
          <img src="/assets/redaction-strip.webp" alt="" aria-hidden loading="lazy" className="absolute -bottom-10 -left-8 w-[62%] rotate-[-6deg] rounded-slip shadow-[0_30px_50px_-30px_rgba(0,0,0,.6)]" />
        </Reveal>
      </div>
    </section>
  );
}

function PlanningPreview() {
  const cats = [['Protect', 'What made the good months good.', 'bg-ember'], ['Start', 'What the evidence says is missing.', 'bg-ink'], ['Keep', 'Small things that quietly worked.', 'bg-moss'], ['Stop', 'What drained you, named plainly.', 'border-2 border-ink']];
  return (
    <section aria-labelledby="plan-h" className="page-x mx-auto max-w-page py-28 sm:py-36">
      <div className="grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal><img src="/assets/calendar-fan.webp" alt="Twelve calendar pages fanned out and clipped together" loading="lazy" className="photo-soft w-full" /></Reveal>
        <div>
          <p className="label mb-5">( Next year ) <span className="index ml-3">07 / 09</span></p>
          <SplitHeadline as="h2" text="What deserves a place in your next chapter?" voiceWords={['chapter']} className="h1 max-w-[15ch]" />
          <p className="mt-6 max-w-[48ch] text-lg text-ink/75">Tell Footnotes the hours you really have. It drafts a plan from your own insights and keeps the week honest with a time budget you can edit line by line.</p>
          <ul className="mt-10 border-t border-ink/25">
            {cats.map(([t, d, c]) => (
              <li key={t} className="flex items-center gap-4 border-b border-ink/25 py-4"><i className={`h-3 w-3 shrink-0 rounded-full ${c}`} /><span className="w-24 text-xl font-semibold">{t}</span><span className="text-ink/70">{d}</span></li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section aria-labelledby="cta-h" className="relative overflow-hidden bg-ember py-28 text-ink sm:py-40">
      <div className="page-x mx-auto max-w-page text-center">
        <p className="label mb-8">( Begin ) <span className="index ml-3 !opacity-100">09 / 09</span></p>
        <SplitHeadline as="h2" text="You’ve lived the story. Discover what it means." voiceWords={['means']} className="display mx-auto max-w-[12ch] text-[clamp(3rem,8vw,8.5rem)]" />
        <div className="mt-12 flex flex-wrap justify-center gap-4">
          <Button size="lg" variant="onDark" arrow onClick={() => navigate('sources')} className="!bg-ink !text-cream hover:!bg-ink-soft">Start reflecting</Button>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="bg-ink text-cream">
      <div className="page-x mx-auto grid max-w-page gap-12 py-16 md:grid-cols-[1.2fr_1fr_1fr_1fr]">
        <div><Logo onDark className="text-3xl" /><p className="voice mt-3 text-xl text-cream/70">Your life is more than its headlines.</p></div>
        <div><p className="label mb-3 text-cream/75">Privacy</p><p className="text-sm text-cream/75">Private items are never quoted or exported. Delete any file, or everything, at any time from the <a className="underline" href={href('trust')}>Trust Centre</a>.</p></div>
        <div><p className="label mb-3 text-cream/75">Accessibility</p><p className="text-sm text-cream/75">Keyboard and screen-reader friendly. Reduced-motion settings show every section at rest. Add <code>?static</code> to the address for a still page.</p></div>
        <div><p className="label mb-3 text-cream/75">AI limitations</p><p className="text-sm text-cream/75">Insights are generated by AI from your files and can be wrong. Each shows its evidence and can be corrected. Not medical, legal or financial advice.</p></div>
      </div>
      <div className="page-x mx-auto max-w-page overflow-hidden pb-6">
        <div aria-hidden data-word="Footnotes*" className="display select-none whitespace-nowrap text-[16.5vw] leading-[0.8] text-cream/[.06] before:content-[attr(data-word)]" />
      </div>
    </footer>
  );
}
