import { useCallback, useState } from "react";
import { useFootnotes, useResource } from "../services/FootnotesProvider";
import {
  SAMPLE_PERSONAS,
  sampleFilesAsFiles,
  type SamplePersona,
} from "../samples/sampleInputs";
import type { AnalysisResult } from "../services/adapter";
import type { Source } from "../types/domain";
import { confirmDialog } from "../components/ui/ConfirmHost";
import { ONBOARDED_KEY } from "../features/Onboarding";

const SAMPLE_FILE_NAMES = new Set(
  SAMPLE_PERSONAS.flatMap((p) => p.files.map((f) => f.name)),
);
/** Sources the user brought themselves (not a fictional sample's files, not the landing paste box). */
const ownSources = (sources: Source[]) =>
  sources.filter(
    (s) => !SAMPLE_FILE_NAMES.has(s.name) && s.name !== "pasted-notes.md",
  );
/** Someone who runs an analysis has started using the app: never interrupt results with the tour. */
const markOnboarded = () => {
  try {
    localStorage.setItem(ONBOARDED_KEY, "1");
  } catch {
    /* private mode */
  }
};
/** Ask before replacing files the user uploaded; sample data is replaced without asking. */
async function confirmReplace(existing: Source[], what: string) {
  const own = ownSources(existing);
  if (!own.length) return true;
  return confirmDialog({
    title: "Replace your own files?",
    body: `You have ${own.length} file${own.length === 1 ? "" : "s"} of your own in this session (${own
      .slice(0, 3)
      .map((s) => s.name)
      .join(", ")}${own.length > 3 ? ", …" : ""}). ${what} removes them and their insights from this session. Save a cloud backup first if you want to keep them.`,
    confirmLabel: "Replace my files",
    cancelLabel: "Keep my files",
  });
}

const SAMPLE_KEY = "footnotes.sample.v1";
export const getActiveSample = (): string | null => {
  try {
    return localStorage.getItem(SAMPLE_KEY);
  } catch {
    return null;
  }
};
const setActiveSample = (name: string | null) => {
  try {
    if (name) localStorage.setItem(SAMPLE_KEY, name);
    else localStorage.removeItem(SAMPLE_KEY);
  } catch {
    /* ignore */
  }
};

export type Phase =
  | { step: "idle" }
  | {
      step: "uploading";
      file: string;
      pct: number;
      index: number;
      total: number;
    }
  | { step: "analysing" }
  | { step: "done"; result: AnalysisResult }
  | { step: "error"; message: string };

/** Logic hook: upload files (user's or a sample persona's raw input) and run the real AI analysis. */
export function useAnalysis() {
  const { adapter, invalidate } = useFootnotes();
  const [phase, setPhase] = useState<Phase>({ step: "idle" });

  const uploadAndAnalyse = useCallback(
    async (files: File[], sampleName: string | null) => {
      try {
        markOnboarded();
        const existing = await adapter.listSources();
        const active = getActiveSample();
        if (existing.length && (sampleName || active)) {
          if (!(await confirmReplace(existing, "Starting this review")))
            throw new Error("Cancelled. Your files were kept.");
          await adapter.deleteAllData();
        }
        if (sampleName) {
          const p = await adapter.getProfile();
          if (p.name !== sampleName)
            await adapter.saveProfile({
              name: sampleName,
              mode: "individual",
              year: 2026,
            });
        }
        if (sampleName !== undefined) setActiveSample(sampleName);
        for (let i = 0; i < files.length; i++) {
          setPhase({
            step: "uploading",
            file: files[i].name,
            pct: 0,
            index: i + 1,
            total: files.length,
          });
          await adapter.uploadSource(files[i], (pct) =>
            setPhase({
              step: "uploading",
              file: files[i].name,
              pct,
              index: i + 1,
              total: files.length,
            }),
          );
        }
        if (sampleName !== undefined) setActiveSample(sampleName);
        setPhase({ step: "analysing" });
        const result = await adapter.runAnalysis();
        if (sampleName !== undefined) setActiveSample(sampleName);
        setPhase({ step: "done", result });
        invalidate();
        return result;
      } catch (e) {
        setPhase({ step: "error", message: (e as Error).message });
        invalidate();
        throw e;
      }
    },
    [adapter, invalidate],
  );

  const loadSample = useCallback(
    async (p: SamplePersona) => {
      markOnboarded();
      const existing = await adapter.listSources();
      if (
        existing.length &&
        !(await confirmReplace(existing, `Loading ${p.name}’s sample year`))
      )
        throw new Error("Sample cancelled. Your files were kept.");
      if (existing.length) await adapter.deleteAllData();
      await adapter.saveProfile({ name: p.name, mode: p.mode, year: 2026 });
      setActiveSample(p.name);
      invalidate();
      return uploadAndAnalyse(sampleFilesAsFiles(p), p.name);
    },
    [uploadAndAnalyse, adapter, invalidate],
  );
  const reanalyse = useCallback(async () => {
    setPhase({ step: "analysing" });
    try {
      const result = await adapter.runAnalysis();
      setPhase({ step: "done", result });
      invalidate();
    } catch (e) {
      setPhase({ step: "error", message: (e as Error).message });
    }
  }, [adapter, invalidate]);
  const clearSampleLabel = () => setActiveSample(null);

  return {
    phase,
    uploadAndAnalyse,
    loadSample,
    reanalyse,
    clearSampleLabel,
    reset: () => setPhase({ step: "idle" }),
  };
}

/** Engine status for honest "no API key" / "server unreachable" states. */
export function useEngineHealth() {
  return useResource((a) => a.health());
}
