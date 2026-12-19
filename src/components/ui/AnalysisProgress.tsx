import { Asterisk } from '../brand/Asterisk';
import type { Phase } from '../../hooks/useAnalysis';

/** Honest progress for upload + analysis. Never shows placeholder results. */
export function AnalysisProgress({ phase }: { phase: Phase }) {
  if (phase.step === 'idle') return null;
  if (phase.step === 'error') return <p role="alert" className="mt-4 border-l-2 border-[#9F2E12] pl-3 text-[#9F2E12]">{phase.message}</p>;
  if (phase.step === 'done') return (
    <p role="status" className="mt-4 border-l-2 border-moss pl-3">
      Read your year: {phase.result.insights} insight{phase.result.insights === 1 ? '' : 's'} across {phase.result.months} month{phase.result.months === 1 ? '' : 's'}.
      {phase.result.warning && <span className="mt-1 block text-ink/70">Plain admission: {phase.result.warning}</span>}
    </p>
  );
  const pct = phase.step === 'uploading' ? phase.pct : null;
  return (
    <div role="status" aria-live="polite" className="mt-4">
      <p className="flex items-center gap-3">
        <Asterisk size={18} className="text-ember animate-[spin_5s_linear_infinite] motion-reduce:animate-none" />
        {phase.step === 'uploading' ? `Uploading ${phase.file} (${phase.index} of ${phase.total})` : 'The model is reading every entry and tying each insight to evidence…'}
      </p>
      <div className="mt-3 h-1 w-full max-w-md overflow-hidden bg-ink/10">
        <div className={`h-full bg-ink transition-[width] duration-quick ${pct === null ? 'w-1/3 animate-[indet_1.4s_var(--ease)_infinite] motion-reduce:animate-none' : ''}`} style={pct !== null ? { width: `${pct}%` } : undefined} />
      </div>
      <style>{'@keyframes indet{from{transform:translateX(-100%)}to{transform:translateX(300%)}}'}</style>
    </div>
  );
}
