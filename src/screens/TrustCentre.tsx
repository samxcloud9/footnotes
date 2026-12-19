import { lazy, Suspense, useEffect, useState } from "react";
import { X } from "lucide-react";
import { useFootnotes, useResource } from "../services/FootnotesProvider";
import { useEngineHealth } from "../hooks/useAnalysis";
import { PageHeader } from "../components/layout/AppShell";
import { Toggle } from "../components/ui/Toggle";
import { Button } from "../components/ui/Button";
import { Dialog } from "../components/ui/Dialog";
import { ErrorState, LoadingState } from "../components/ui/States";
import type { PrivacySettings } from "../types/domain";

const CloudBackup = lazy(() =>
  import("../features/CloudBackup").then((m) => ({ default: m.CloudBackup })),
);
/** Screen 7 — privacy management, engine status and AI limitations. */
export function TrustCentre() {
  const { adapter, invalidate } = useFootnotes();
  const res = useResource((a) => a.getPrivacy());
  const health = useEngineHealth();
  const [s, setS] = useState<PrivacySettings | null>(null);
  const [kw, setKw] = useState("");
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const [del, setDel] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleted, setDeleted] = useState(false);
  useEffect(() => {
    if (res.data) setS(res.data);
  }, [res.data]);
  if (res.loading && !s)
    return <LoadingState label="Loading privacy settings" />;
  if (res.error) return <ErrorState error={res.error} onRetry={res.reload} />;
  if (!s) return null;
  const upd = (p: Partial<PrivacySettings>) => {
    setS({ ...s, ...p });
    setSaved("idle");
  };
  const save = async () => {
    setSaved("saving");
    try {
      setS(await adapter.savePrivacy(s));
      setSaved("saved");
      invalidate();
    } catch {
      setSaved("error");
    }
  };

  return (
    <>
      <PageHeader
        label="Trust Centre"
        index={7}
        title="Some moments are"
        voice="yours alone."
        aside={
          <Button onClick={save} loading={saved === "saving"}>
            {saved === "saved" ? "Saved" : "Save settings"}
          </Button>
        }
      />
      {saved === "error" && (
        <p role="alert" className="mb-6 text-[#9F2E12]">
          Could not save. Your changes are still here.
        </p>
      )}

      <div className="grid gap-x-16 gap-y-12 border-t border-ink pt-8 lg:grid-cols-2">
        <section aria-labelledby="ret">
          <h2 id="ret" className="h3 mb-4">
            How long we keep your files
          </h2>
          <p className="text-muted">
            Guest data lives in server memory. It expires after one hour of
            inactivity or a server restart. Optional cloud backups below are
            kept until you delete them.
          </p>
          <div className="mt-6 divide-y divide-ink/10">
            <Toggle
              checked={s.redactAmounts}
              onChange={(v) => upd({ redactAmounts: v })}
              label="Redact money amounts"
              description="Recognised currency and amount fields are masked before analysis. Other numbers may remain."
            />
          </div>
        </section>

        <section aria-labelledby="kw">
          <h2 id="kw" className="h3 mb-2">
            Always private
          </h2>
          <p className="mb-4 text-muted">
            Entries containing these words are excluded before any model
            request. After saving privacy changes, analyse your sources again.
          </p>
          <ul className="mb-3 flex flex-wrap gap-2">
            {s.privateKeywords.map((k) => (
              <li
                key={k}
                className="inline-flex items-center gap-1 rounded-full bg-ink py-1 pl-3 pr-1 text-sm text-cream"
              >
                {k}
                <button
                  aria-label={`Remove ${k}`}
                  onClick={() =>
                    upd({
                      privateKeywords: s.privateKeywords.filter((x) => x !== k),
                    })
                  }
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-cream/20"
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const k = kw.trim().toLowerCase();
              if (k && !s.privateKeywords.includes(k))
                upd({ privateKeywords: [...s.privateKeywords, k] });
              setKw("");
            }}
            className="flex gap-2"
          >
            <label htmlFor="kw-in" className="sr-only">
              Add a private word
            </label>
            <input
              id="kw-in"
              value={kw}
              onChange={(e) => setKw(e.target.value)}
              placeholder="e.g. therapy"
              className="min-h-[44px] flex-1 rounded-slip border border-ink/30 bg-cream-light px-3 focus:border-ink focus:outline-none"
            />
            <Button type="submit" variant="quiet">
              Add
            </Button>
          </form>
        </section>
      </div>

      <section
        aria-labelledby="engine"
        className="mt-16 -mx-[6vw] bg-ink px-[6vw] py-14 text-cream lg:-mx-[72px] lg:px-[72px]"
      >
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 id="engine" className="label mb-4 text-cream/60">
              ( The AI, honestly )
            </h2>
            <p className="font-display text-[clamp(1.75rem,3.4vw,2.8rem)] font-extrabold leading-[1.02] tracking-[-0.03em]">
              {health.data?.ai === "ready" ? (
                <>
                  Engine ready
                  {health.data.model ? (
                    <span className="voice font-normal">
                      {" "}
                      · {health.data.model}
                    </span>
                  ) : null}
                  .
                </>
              ) : health.data?.ai === "configured" ? (
                "Model configured · awaiting a live analysis."
              ) : health.data?.ai === "missing-key" ? (
                "The AI engine isn’t configured yet."
              ) : health.loading ? (
                "Checking the engine…"
              ) : (
                "The analysis server can’t be reached."
              )}
            </p>
            {health.data?.ai === "missing-key" && (
              <p className="mt-3 text-cream/75">
                The server has no model API key. Nothing can be analysed until
                an administrator adds one on the server. Keys are never stored
                in this app.
              </p>
            )}
            {health.data?.ai === "unreachable" && (
              <p className="mt-3 text-cream/75">
                {health.data.message ??
                  "Check your connection, then try again."}{" "}
                <button
                  onClick={health.reload}
                  className="underline underline-offset-4"
                >
                  Retry
                </button>
              </p>
            )}
          </div>
          <ul className="space-y-4 text-cream/85">
            <li>
              <b className="text-cream">It can be wrong.</b> It reads only what
              you give it and can misread a row or miss context.
            </li>
            <li>
              <b className="text-cream">It shows its working.</b> No insight
              appears without numbered evidence from your files.
            </li>
            <li>
              <b className="text-cream">It admits doubt.</b> Thin evidence is
              stamped and explained in plain words.
            </li>
            <li>
              <b className="text-cream">It doesn’t diagnose.</b> Footnotes is
              reflection, not medical, legal or financial advice.
            </li>
          </ul>
        </div>
      </section>

      <div className="pt-14">
        <Suspense fallback={<p role="status">Loading cloud controls…</p>}>
          <CloudBackup />
        </Suspense>
      </div>
      <section aria-labelledby="danger" className="pt-14">
        <h2 id="danger" className="h3">
          Delete current review
        </h2>
        <p className="mt-2 max-w-[60ch] text-muted">
          Removes all sources and results in this guest session. Manage cloud
          backups separately above. This cannot be undone.
        </p>
        {deleted ? (
          <p role="status" className="mt-4 font-semibold">
            Your current session data has been deleted.
          </p>
        ) : (
          <Button
            variant="danger"
            className="mt-4"
            onClick={() => setDel(true)}
          >
            Delete current review
          </Button>
        )}
      </section>

      <Dialog
        open={del}
        onClose={() => {
          setDel(false);
          setTyped("");
        }}
        title="Delete your current review?"
        kicker="Trust Centre"
      >
        <p>
          Type <b>DELETE</b> to confirm. Files, insights, plans and stories will
          be removed permanently.
        </p>
        <label htmlFor="del-in" className="sr-only">
          Type DELETE
        </label>
        <input
          id="del-in"
          data-autofocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          className="mt-4 min-h-[44px] w-full rounded-slip border border-ink/30 bg-cream-light px-3 font-mono focus:border-ink focus:outline-none"
        />
        <div className="mt-6 flex gap-3">
          <Button
            variant="danger"
            disabled={typed !== "DELETE"}
            onClick={async () => {
              try {
                await adapter.deleteAllData();
                localStorage.removeItem("footnotes.sample.v1");
                setDel(false);
                setDeleted(true);
                invalidate();
              } catch {
                setDel(false);
                setSaved("error");
              }
            }}
          >
            Delete permanently
          </Button>
          <Button variant="quiet" onClick={() => setDel(false)}>
            Cancel
          </Button>
        </div>
      </Dialog>
    </>
  );
}
