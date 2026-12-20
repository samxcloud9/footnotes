/**
 * Text helpers for AI-written copy.
 * Rule: display / large serif styles are only for short text. Anything longer is set in body size
 * with a short lead (its first sentence, when that sentence is itself short).
 */

/** Words at or under this count may be set in display type. */
export const DISPLAY_MAX_WORDS = 18;

export const wordCount = (text: string): number => (text.trim() ? text.trim().split(/\s+/).length : 0);

export const isShort = (text: string, max = DISPLAY_MAX_WORDS): boolean => wordCount(text) <= max;

/** First sentence (ending in . ! ? or a closing quote after one), else null. */
export function firstSentence(text: string): string | null {
  const m = text.trim().match(/^(.+?[.!?])(?=["”’)]?\s+[A-Z0-9“"‘(]|["”’)]?\s*$)/s);
  return m ? m[1].trim() : null;
}

/**
 * Split long copy into a short lead (display-safe) and the remaining body.
 * - Short text: lead = whole text, rest = ''.
 * - Long text whose first sentence is short: lead = that sentence, rest = the remainder.
 * - Otherwise: lead = null (set everything in body size).
 */
export function splitLead(text: string, max = DISPLAY_MAX_WORDS): { lead: string | null; rest: string } {
  const t = text.trim();
  if (isShort(t, max)) return { lead: t, rest: '' };
  const first = firstSentence(t);
  if (first && isShort(first, max) && first.length < t.length) return { lead: first, rest: t.slice(first.length).trim() };
  return { lead: null, rest: t };
}

/** Paragraphs from model text: blank lines split paragraphs; single newlines become spaces. */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean);
}

/**
 * Safety strip for evidence excerpts (the server does this too): markdown heading markers,
 * list bullets, quote markers, emphasis markers, and a leading line that only repeats the date.
 */
export function cleanExcerpt(text: string, date?: string): string {
  const lines = text
    .split(/\r?\n/)
    .map((l) =>
      l
        .replace(/^\s{0,3}#{1,6}\s+/, '')
        .replace(/^\s*>\s?/, '')
        .replace(/^\s*(?:[-*+•]|\d+[.)])\s+/, '')
        .replace(/(\*\*|__)(.+?)\1/g, '$2')
        .trim(),
    )
    .filter(Boolean);
  if (lines.length && date) {
    const first = lines[0];
    if (first.startsWith(date)) {
      const rest = first.slice(date.length).replace(/^[\s·:–—-]+/, '').trim();
      if (rest) lines[0] = rest;
      else lines.shift();
    }
  }
  if (lines.length > 1 && /^\d{4}-\d{2}-\d{2}\s*$/.test(lines[0])) lines.shift();
  return lines.join(' ').replace(/\s{2,}/g, ' ').trim();
}

/** Break a dense paragraph (over `maxWords`) into groups of sentences so it reads as prose, not a wall. */
export function chunkParagraph(text: string, maxWords = 70): string[] {
  if (wordCount(text) <= maxWords) return [text];
  const sentences = text.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g)?.map((x) => x.trim()).filter(Boolean) ?? [text];
  const out: string[] = [];
  let cur = '';
  for (const sentence of sentences) {
    const next = cur ? `${cur} ${sentence}` : sentence;
    if (cur && wordCount(next) > maxWords * 0.75) { out.push(cur); cur = sentence; } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}
