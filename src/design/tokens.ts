/**
 * Footnotes* design tokens (TypeScript source of truth; tailwind.config.ts mirrors the colours).
 *
 * Identity in one line: an editorial notebook where every claim carries a footnote.
 * - Grounds: cream (reading), ink (night / privacy). Flat colour, no gradients between sections.
 * - One accent: ember. Reserved for the asterisk, primary actions and focus rings.
 * - Type: Bricolage Grotesque (display + UI), Instrument Serif Italic (the human voice, quotes,
 *   one accent word per headline), Chivo Mono (labels, evidence numbers, data).
 */
export const color = {
  cream: '#F2E6D2', creamDeep: '#E9DAC0', creamLight: '#F7EFE2',
  ink: '#1B1A22', inkSoft: '#26242E',
  ember: '#E46826', emberDeep: '#B84E16', emberLight: '#F08A4F',
  moss: '#4F6B4A',
} as const;

/** One easing curve for everything (from the playbook). */
export const ease = 'cubic-bezier(0.24, 0, 0.14, 1.02)';
export const duration = { quick: 350, base: 800, slow: 1200 } as const;
export const stagger = { letter: 40, item: 80 } as const;

export const type = {
  display: { size: 'clamp(3.5rem, 11vw, 12.5rem)', leading: 0.88, tracking: '-0.045em' },
  h1: { size: 'clamp(2.75rem, 6.4vw, 6.5rem)', leading: 0.92, tracking: '-0.04em' },
  h2: { size: 'clamp(2rem, 4vw, 4rem)', leading: 0.95, tracking: '-0.035em' },
  body: { size: '1.125rem', leading: 1.55 },
  label: { size: '0.8125rem', tracking: '0.22em' }, // ( LABEL ) form, mono
} as const;

export const layout = { maxWidth: 1600, columns: 12, margin: 72, gutter: 16, mobileMargin: '6vw' } as const;
