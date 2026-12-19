import type { Config } from 'tailwindcss';

/**
 * Footnotes* design tokens. Source of truth: src/design/tokens.ts (mirrored here for Tailwind).
 * Palette rule: cream is the reading ground, ink is the night ground, ember is the ONE accent
 * (asterisks, primary buttons, focus). Never use ember as a large field.
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: { DEFAULT: '#F2E6D2', deep: '#E9DAC0', light: '#F7EFE2' },
        ink: { DEFAULT: '#1B1A22', soft: '#26242E', line: 'rgba(27,26,34,0.18)' },
        ember: { DEFAULT: '#E46826', deep: '#B84E16', light: '#F08A4F' },
        moss: '#4F6B4A',
        muted: 'rgba(27,26,34,0.64)',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"Chivo Mono"', 'ui-monospace', 'monospace'],
        body: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { label: '0.22em', tightest: '-0.045em' },
      transitionTimingFunction: { fn: 'cubic-bezier(0.24, 0, 0.14, 1.02)' },
      transitionDuration: { quick: '350ms', base: '800ms', slow: '1200ms' },
      maxWidth: { page: '1600px', read: '68ch' },
      borderRadius: { slip: '2px' },
    },
  },
  plugins: [],
} satisfies Config;
