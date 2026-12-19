import { useEffect, useRef, useState, type DragEvent } from "react";
import {
  CalendarDays,
  FileText,
  NotebookPen,
  Receipt,
  Activity,
  Users,
  Trash2,
  UploadCloud,
  RefreshCw,
} from "lucide-react";
import { useFootnotes, useResource } from "../services/FootnotesProvider";
import { PageHeader } from "../components/layout/AppShell";
import { Button } from "../components/ui/Button";
import { Toggle } from "../components/ui/Toggle";
import { Dialog } from "../components/ui/Dialog";
import { AnalysisProgress } from "../components/ui/AnalysisProgress";
import { ErrorState, LoadingState } from "../components/ui/States";
import { useAnalysis } from "../hooks/useAnalysis";
import type { Source, ReviewProfile } from "../types/domain";

const icons = {
  journal: NotebookPen,
  calendar: CalendarDays,
  expenses: Receipt,
  activity: Activity,
  "project-log": FileText,
  retro: Users,
  other: FileText,
};
const ACCEPT = ".md,.txt,.csv,.ics,.json";
const MAX_MB = 1;
const fmt = (b: number) =>
  b > 1e6
    ? `${(b / 1e6).toFixed(1)} MB`
    : `${Math.max(1, Math.round(b / 1e3))} KB`;

/** Screen 5 — file management and per-source privacy permissions. */
export function Sources() {
  const { adapter, invalidate } = useFootnotes();
  const profileRes = useResource((a) => a.getProfile());
  const [profile, setProfile] = useState<ReviewProfile | null>(null);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    if (profileRes.data) setProfile(profileRes.data);
  }, [profileRes.data]);
  const res = useResource((a) => a.listSources());
  const analysis = useAnalysis();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [reject, setReject] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Source | null>(null);
  const [dirty, setDirty] = useState(false);

  const accept = (list: FileList | null) => {
    if (!list?.length || busy) return;
    const files = [...list];
    const bad = files.find(
      (f) =>
        !new RegExp(
          `(${ACCEPT.replace(/\./g, "\\.").replace(/,/g, "|")})$`,
          "i",
        ).test(f.name) || f.size > MAX_MB * 1e6,
    );
    if (bad) {
      setReject(
        `${bad.name} can’t be added. Use ${ACCEPT.replace(/,/g, ", ")} files up to ${MAX_MB} MB.`,
      );
      return;
    }
    setReject(null);
    if (localStorage.getItem("footnotes.sample.v1")) {
      setReject(
        "This is a sample review. Delete the sample in Trust Centre before adding personal files.",
      );
      return;
    }
    setUploading(true);
    (async () => {
      try {
        for (const file of files) await adapter.uploadSource(file);
        setDirty(true);
        analysis.reset();
      } catch (e) {
        setReject((e as Error).message);
      } finally {
        setUploading(false);
        invalidate();
        res.reload();
      }
    })();
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    accept(e.dataTransfer.files);
  };
  const setPerm = async (
    s: Source,
    key: keyof Source["permissions"],
    v: boolean,
  ) => {
    try {
      const updated = await adapter.updateSourcePermissions(s.id, {
        ...s.permissions,
        [key]: v,
      });
      res.setData((res.data ?? []).map((x) => (x.id === s.id ? updated : x)));
      setDirty(true);
      invalidate();
    } catch (e) {
      setReject((e as Error).message);
    }
  };
  const busy =
    uploading ||
    analysis.phase.step === "uploading" ||
    analysis.phase.step === "analysing";

  return (
    <>
      <PageHeader
        label="Sources"
        index={5}
        title="What you bring,"
        voice="and what it may be used for."
        dek="Journal notes, calendar exports, expense or activity CSVs, project logs and retrospectives. You decide, file by file, what the assistant may read, quote, or put in a story."
      />
      {profile && (
        <form
          className="mb-8 grid gap-3 sm:grid-cols-4"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await adapter.saveProfile(profile);
              setDirty(true);
              invalidate();
              setReject(null);
            } catch (err) {
              setReject((err as Error).message);
            }
          }}
        >
          <label className="text-sm font-semibold">
            Review name
            <input
              className="mt-1 w-full border border-ink/30 bg-cream-light px-3 py-2"
              value={profile.name}
              maxLength={100}
              required
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
          </label>
          <label className="text-sm font-semibold">
            Year
            <input
              className="mt-1 w-full border border-ink/30 bg-cream-light px-3 py-2"
              type="number"
              min={1900}
              max={2200}
              value={profile.year}
              required
              onChange={(e) =>
                setProfile({ ...profile, year: Number(e.target.value) })
              }
            />
          </label>
          <label className="text-sm font-semibold">
            Review type
            <select
              className="mt-1 w-full border border-ink/30 bg-cream-light px-3 py-2"
              value={profile.mode}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  mode: e.target.value as ReviewProfile["mode"],
                })
              }
            >
              <option value="individual">Individual</option>
              <option value="team">Team</option>
            </select>
          </label>
          <Button type="submit" disabled={busy} variant="quiet">
            Save review details
          </Button>
        </form>
      )}
      <p className="mb-4 text-sm text-muted">
        Review source permissions before analysing. Limit: 20 sources, 2,000
        entries, 180,000 characters per review. Add [private] beside any private
        entry in your file; those entries are excluded. Gemini receives only
        allowed evidence.
      </p>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className={`relative flex flex-col items-center justify-center gap-4 overflow-hidden rounded-slip border-2 border-dashed px-6 py-12 text-center transition-colors ${drag ? "border-ember bg-ember/5" : "border-ink/30"}`}
      >
        <img
          src="/assets/receipt-roll.webp"
          alt=""
          className="photo-blend pointer-events-none absolute -right-6 top-1/2 hidden h-[130%] -translate-y-1/2 opacity-70 lg:block"
        />
        <UploadCloud size={30} aria-hidden />
        <p className="h3 max-w-md">Drop files here</p>
        <p className="max-w-md text-sm text-muted">
          {ACCEPT.replace(/,/g, " ")} · up to {MAX_MB} MB each. Files are parsed
          on Footnotes; allowed entries go to Gemini when you choose Analyse.
        </p>
        <Button onClick={() => input.current?.click()} disabled={busy}>
          {uploading ? "Uploading…" : "Choose files"}
        </Button>
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => {
            accept(e.target.files);
            e.target.value = "";
          }}
          aria-label="Choose files to upload"
        />
      </div>
      {reject && (
        <p role="alert" className="mt-3 text-[#9F2E12]">
          {reject}
        </p>
      )}
      <AnalysisProgress phase={analysis.phase} />

      <section aria-labelledby="your-sources" className="pt-14">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <h2 id="your-sources" className="h2">
            Your sources
          </h2>
          {!!res.data?.length && (
            <Button
              icon={<RefreshCw size={16} />}
              onClick={() => {
                analysis.reanalyse();
                setDirty(false);
              }}
              disabled={busy}
            >
              {dirty ? "Analyse with current permissions" : "Analyse sources"}
            </Button>
          )}
        </div>
        {res.loading ? (
          <LoadingState label="Loading sources" />
        ) : res.error ? (
          <ErrorState error={res.error} onRetry={res.reload} />
        ) : (res.data ?? []).length === 0 ? (
          <p className="py-8 text-muted">
            No sources yet. Add your own files, or load a sample persona’s input
            from the Guide.
          </p>
        ) : (
          <ul>
            {(res.data ?? []).map((s) => {
              const Icon = icons[s.kind] ?? FileText;
              return (
                <li
                  key={s.id}
                  className="grid gap-4 border-t border-ink/20 py-6 lg:grid-cols-[1fr_minmax(0,560px)]"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <span className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-cream">
                      <Icon size={18} aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold">{s.name}</p>
                      <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink/60">
                        {s.kind} · {fmt(s.sizeBytes)}
                        {s.itemCount ? ` · ${s.itemCount} entries` : ""} ·{" "}
                        {s.status}
                      </p>
                      {s.error && (
                        <p className="mt-1 text-sm text-[#9F2E12]">{s.error}</p>
                      )}
                      <button
                        onClick={() => setConfirm(s)}
                        className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-ink/60 hover:text-[#9F2E12]"
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                  <div className="divide-y divide-ink/10 rounded-slip bg-cream-light px-4">
                    <Toggle
                      checked={s.permissions.useForInsights}
                      onChange={(v) => setPerm(s, "useForInsights", v)}
                      disabled={busy}
                      label="Use for insights"
                      description="The model may read this file."
                    />
                    <Toggle
                      checked={s.permissions.allowQuotes}
                      onChange={(v) => setPerm(s, "allowQuotes", v)}
                      label="Show excerpts as evidence"
                      description="Off: evidence is cited by location only."
                      disabled={busy || !s.permissions.useForInsights}
                    />
                    <Toggle
                      checked={s.permissions.allowInStory}
                      onChange={(v) => setPerm(s, "allowInStory", v)}
                      label="Allow in shared story"
                      description="Off: it can inform you, never a story."
                      disabled={busy || !s.permissions.useForInsights}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Dialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={`Remove ${confirm?.name ?? ""}?`}
        kicker="Sources"
      >
        <p>
          The file and all generated results in this session will be cleared.
          Analyse the remaining sources again. Cloud backups are managed
          separately in Trust Centre.
        </p>
        <div className="mt-6 flex gap-3">
          <Button
            variant="danger"
            onClick={async () => {
              if (!confirm) return;
              try {
                await adapter.removeSource(confirm.id);
                setConfirm(null);
                setDirty(true);
                invalidate();
                res.reload();
              } catch (e) {
                setReject((e as Error).message);
                setConfirm(null);
              }
            }}
          >
            Remove source
          </Button>
          <Button variant="quiet" onClick={() => setConfirm(null)}>
            Keep it
          </Button>
        </div>
      </Dialog>
    </>
  );
}
