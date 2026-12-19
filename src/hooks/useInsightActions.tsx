import { useCallback, useState } from 'react';
import { useFootnotes } from '../services/FootnotesProvider';
import type { Evidence, Insight } from '../types/domain';
import { InsightDialog, type InsightDialogMode } from '../components/evidence/InsightDialog';

/**
 * Logic hook: owns the inspect / correct / challenge dialog state and wires it to the adapter.
 * Returns handlers for <InsightCard> and the dialog element to render once per screen.
 */
export function useInsightActions(onChanged?: (i: Insight) => void) {
  const { adapter, invalidate } = useFootnotes();
  const [state, setState] = useState<{ open: boolean; mode: InsightDialogMode; insight: Insight | null; focus?: Evidence }>({ open: false, mode: 'inspect', insight: null });
  const openWith = (mode: InsightDialogMode) => (insight: Insight, focus?: Evidence) => setState({ open: true, mode, insight, focus });
  const close = useCallback(() => { setState((s) => ({ ...s, open: false })); }, []);
  const dialog = (
    <InsightDialog
      {...state}
      onClose={() => { close(); invalidate(); }}
      onModeChange={(mode) => setState((s) => ({ ...s, mode }))}
      onSubmitCorrection={async (input) => { const i = await adapter.submitCorrection(input); onChanged?.(i); return i; }}
      onSubmitChallenge={async (id, arg) => { const r = await adapter.challengeInsight(id, arg); onChanged?.(r.insight); return r; }}
    />
  );
  return { onInspect: openWith('inspect'), onCorrect: openWith('correct'), onChallenge: (i: Insight) => openWith('challenge')(i), dialog };
}
