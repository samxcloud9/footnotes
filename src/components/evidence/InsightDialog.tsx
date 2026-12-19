import { useEffect, useState } from 'react';
import type { ChallengeResult, CorrectionInput, Evidence, Insight } from '../../types/domain';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { ConfidenceStamp } from '../ui/Stamp';
import { sup } from './FootnoteDrawer';

export type InsightDialogMode = 'inspect' | 'correct' | 'challenge';

export interface InsightDialogProps {
  open: boolean;
  mode: InsightDialogMode;
  insight: Insight | null;
  /** Evidence the user clicked, if any (inspection focuses it, correction targets it). */
  focus?: Evidence;
  onClose: () => void;
  onModeChange: (mode: InsightDialogMode) => void;
  onSubmitCorrection: (input: CorrectionInput) => Promise<Insight>;
  onSubmitChallenge: (insightId: string, argument: string) => Promise<ChallengeResult>;
}

const correctionTypes: { value: CorrectionInput['type']; label: string; hint: string }[] = [
  { value: 'wrong-fact', label: 'A fact is wrong', hint: 'The data was misread.' },
  { value: 'missing-context', label: 'Missing context', hint: 'Something the files don’t show.' },
  { value: 'wrong-conclusion', label: 'The conclusion is off', hint: 'Facts fine, meaning wrong.' },
  { value: 'mark-private', label: 'Make this private', hint: 'Exclude it from all model requests and exports.' },
  { value: 'remove-evidence', label: 'Don’t use this', hint: 'Remove it from the analysis.' },
];

/** Evidence inspection, correction and challenge in one dialog with three tabs. */
export function InsightDialog({ open, mode, insight, focus, onClose, onModeChange, onSubmitCorrection, onSubmitChallenge }: InsightDialogProps) {
  const [type, setType] = useState<CorrectionInput['type']>('missing-context');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setNote(''); setResult(null); setErr(null); setType(focus ? 'wrong-fact' : 'missing-context'); }, [open, mode, insight?.id, focus]);
  if (!insight) return null;

  const tabs: { id: InsightDialogMode; label: string }[] = [
    { id: 'inspect', label: 'Evidence' }, { id: 'correct', label: 'Correct' }, { id: 'challenge', label: 'Challenge' },
  ];
  const submit = async () => {
    setBusy(true); setErr(null);
    try {
      if (mode === 'correct') {
        await onSubmitCorrection({ insightId: insight.id, evidenceId: focus?.id, type, note });
        setResult('Thank you. The insight has been updated and your note sits beside it.');
      } else {
        const r = await onSubmitChallenge(insight.id, note);
        setResult(`${r.verdict === 'revised' ? 'Revised.' : r.verdict === 'defended' ? 'Still standing.' : 'Withdrawn.'} ${r.explanation}`);
      }
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} title={insight.title} kicker="Don’t take our word for it" wide>
      <div role="tablist" aria-label="Evidence actions" className="mb-6 flex gap-1 border-b border-ink/15">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={mode === t.id} onClick={() => onModeChange(t.id)}
            className={`-mb-px min-h-[44px] border-b-2 px-3 font-semibold transition-colors ${mode === t.id ? 'border-ember text-ink' : 'border-transparent text-ink/55 hover:text-ink'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {mode === 'inspect' && (
        <div role="tabpanel">
          <div className="mb-5 flex flex-wrap items-center gap-3"><ConfidenceStamp confidence={insight.confidence} animate /><span className="text-sm text-muted">Built from {insight.evidence.length} entries across {new Set(insight.evidence.map((e) => e.sourceId)).size} source(s).</span></div>
          {insight.caveat && <p className="mb-5 border-l-2 border-ink/40 pl-3 text-sm"><b>Plain admission:</b> {insight.caveat}</p>}
          <ol className="space-y-4">
            {insight.evidence.map((e, i) => (
              <li key={e.id} className={`slip p-4 ${focus?.id === e.id ? 'ring-2 ring-ember' : ''}`}>
                <div className="flex justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink/60">
                  <span><span className="font-serif text-lg normal-case text-ember-deep">{sup(i + 1)}</span> {e.sourceName} · {e.locator}</span>
                  <span>{e.date}</span>
                </div>
                {e.private ? <p className="mt-2 font-mono text-sm">[ private — used for the insight, never displayed ]</p> : <blockquote className="voice mt-2 text-lg">“{e.excerpt}”</blockquote>}
              </li>
            ))}
          </ol>
          <h3 className="label mt-8 text-ink/60">( How this was worked out )</h3>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink/80">
            <li>Entries from your sources were matched to the months in question.</li>
            <li>The server verifies that every cited entry exists in the permitted evidence. A citation can still be misinterpreted by AI.</li>
            <li>Sparse or single-source findings cannot get the strongest confidence stamp.</li>
          </ol>
          <div className="mt-6 flex flex-wrap gap-3"><Button variant="quiet" onClick={() => onModeChange('correct')}>Something’s not right</Button><Button variant="quiet" onClick={() => onModeChange('challenge')}>I disagree</Button></div>
        </div>
      )}

      {mode !== 'inspect' && (
        <div role="tabpanel">
          {result ? (
            <div aria-live="polite"><p className="h3">{result}</p><Button className="mt-6" onClick={onClose}>Done</Button></div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
              {mode === 'correct' && (
                <fieldset className="mb-5">
                  <legend className="label mb-3 text-ink/60">( What needs fixing{focus ? ` in footnote ${sup(insight.evidence.findIndex((x) => x.id === focus.id) + 1)}` : ''} )</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {correctionTypes.filter((c) => focus || (c.value !== 'mark-private' && c.value !== 'remove-evidence')).map((c) => (
                      <label key={c.value} className={`flex cursor-pointer items-start gap-3 rounded-slip border p-3 transition-colors ${type === c.value ? 'border-ink bg-ink/[.04]' : 'border-ink/20 hover:border-ink/50'}`}>
                        <input type="radio" name="ctype" value={c.value} checked={type === c.value} onChange={() => setType(c.value)} className="mt-1 accent-[#E46826]" />
                        <span><span className="block font-semibold">{c.label}</span><span className="text-sm text-muted">{c.hint}</span></span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <label className="block">
                <span className="label mb-2 block text-ink/60">( {mode === 'correct' ? 'Tell us more' : 'Make your case'} )</span>
                <textarea data-autofocus required minLength={3} value={note} onChange={(e) => setNote(e.target.value)} rows={4}
                  placeholder={mode === 'correct' ? 'For example: that week was a planned sprint, not burnout.' : 'For example: March was hard because of a move, not work.'}
                  className="w-full resize-y rounded-slip border border-ink/30 bg-cream-light p-3 text-base placeholder:text-ink/40 focus:border-ink focus:outline-none" />
              </label>
              {err && <p role="alert" className="mt-3 text-sm text-[#9F2E12]">{err}</p>}
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <Button type="submit" loading={busy} arrow>{mode === 'correct' ? 'Send correction' : 'Challenge the insight'}</Button>
                <span className="text-sm text-muted">{mode === 'challenge' ? 'The assistant will revise, defend with evidence, or withdraw.' : 'Your correction is kept with the insight.'}</span>
              </div>
            </form>
          )}
        </div>
      )}
    </Dialog>
  );
}
