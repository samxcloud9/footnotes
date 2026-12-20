import { useState } from "react";
import { useFootnotes } from "../services/FootnotesProvider";
import { Button } from "../components/ui/Button";
import { navigate } from "../hooks/useRoute";
import { useResource } from "../services/FootnotesProvider";
import { PageHeader } from "../components/layout/AppShell";
import { InsightCard } from "../components/evidence/InsightCard";
import { ErrorState, LoadingState, EmptyState } from "../components/ui/States";
import { Reveal } from "../components/ui/Reveal";
import { Asterisk } from "../components/brand/Asterisk";
import { useInsightActions } from "../hooks/useInsightActions";
import type { Insight, PerceptionGap } from "../types/domain";
import { isShort, splitLead } from "../lib/text";

const filters: { id: Insight["kind"] | "all"; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "drain", label: "Drains" },
  { id: "turning-point", label: "Turning points" },
  { id: "blind-spot", label: "Blind spots" },
  { id: "win", label: "Quiet wins" },
  { id: "pattern", label: "Patterns" },
];

/** Screen 2 — evidence-backed insights, opening with the Perception Gap. */
export function Discover() {
  const insights = useResource((a) => a.getInsights());
  const gaps = useResource((a) => a.getPerceptionGaps());
  const actions = useInsightActions();
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  if (insights.loading) return <LoadingState label="Looking for patterns" />;
  if (insights.error)
    return <ErrorState error={insights.error} onRetry={insights.reload} />;
  if ((insights.data ?? []).length === 0)
    return (
      <>
        <PageHeader
          label="Discover"
          index={2}
          title="Some things take"
          voice="a year to see."
        />
        <EmptyState
          title="No insights yet."
          body="Insights appear only after the model has read your sources. Add files or load a sample persona’s input to begin."
          action={
            <Button onClick={() => navigate("sources")} arrow>
              Add sources
            </Button>
          }
        />
      </>
    );
  // Only offer filters for kinds that actually have insights.
  const present = new Set((insights.data ?? []).map((i) => i.kind));
  const visibleFilters = filters.filter((f) => f.id === "all" || present.has(f.id));
  const list = (insights.data ?? []).filter(
    (i) => filter === "all" || i.kind === filter,
  );
  return (
    <>
      <PageHeader
        label="Discover"
        index={2}
        title="Some things take"
        voice="a year to see."
        dek="Each insight carries an asterisk. Open it to see the receipts, then correct or challenge anything that doesn’t ring true."
      />
      <BeliefTester gaps={gaps.data ?? []} onAdded={gaps.reload} />
      <section aria-labelledby="ins" className="pt-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <h2 id="ins" className="h2">
            What the evidence says
          </h2>
        </div>
        <div
          role="group"
          aria-label="Filter insights"
          className="mb-4 flex flex-wrap gap-2"
        >
          {visibleFilters.map((f) => (
            <button
              key={f.id}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`min-h-[40px] rounded-full border px-4 text-sm font-semibold transition-colors ${filter === f.id ? "border-ink bg-ink text-cream" : "border-ink/25 hover:border-ink"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {list.length === 0 ? (
          <EmptyState
            title="Nothing in this category."
            body="That can be good news. Try another filter."
          />
        ) : (
          list.map((i, n) => (
            <InsightCard
              key={i.id}
              insight={i}
              index={n + 1}
              onInspect={actions.onInspect}
              onCorrect={actions.onCorrect}
              onChallenge={actions.onChallenge}
              defaultOpen={n === 0 && filter === "all"}
            />
          ))
        )}
      </section>
      {actions.dialog}
    </>
  );
}

/** Logic + view: the user states a belief; the model tests it against the evidence. */
function BeliefTester({
  gaps,
  onAdded,
}: {
  gaps: PerceptionGap[];
  onAdded: () => void;
}) {
  const { adapter, invalidate } = useFootnotes();
  const [belief, setBelief] = useState(() => {
    try {
      const b = sessionStorage.getItem("footnotes.pendingBelief") ?? "";
      sessionStorage.removeItem("footnotes.pendingBelief");
      return b;
    } catch {
      return "";
    }
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async () => {
    if (belief.trim().length < 6) return;
    setBusy(true);
    setErr(null);
    try {
      await adapter.testBelief(belief.trim());
      setBelief("");
      onAdded();
      invalidate();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      {gaps.length > 0 && <PerceptionGapView gaps={gaps} />}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="mt-10 grid gap-3 border-t border-ink pt-6 md:grid-cols-[1fr_auto] md:items-end"
      >
        <label className="block">
          <span className="label mb-2 block text-ink/70">
            ( Test a belief about your year )
          </span>
          <input
            value={belief}
            onChange={(e) => setBelief(e.target.value)}
            placeholder="I work best under pressure."
            aria-describedby="belief-hint"
            className="voice w-full text-ellipsis border-b border-ink/30 bg-transparent pb-2 text-[clamp(1.5rem,3vw,2.4rem)] placeholder:text-ink/60 focus:border-ink focus:outline-none"
          />
        </label>
        <Button
          type="submit"
          loading={busy}
          disabled={belief.trim().length < 6}
          className="disabled:!cursor-not-allowed disabled:!bg-transparent disabled:!opacity-100 disabled:!text-ink/70 disabled:shadow-none disabled:ring-1 disabled:ring-inset disabled:ring-ink/30"
          arrow
        >
          Check the evidence
        </Button>
        <p id="belief-hint" className="text-sm text-ink/70 md:col-span-2">
          {belief.trim().length < 6
            ? "Write a belief in a few words to test it."
            : "The model checks it against every entry and shows the receipts."}
        </p>
        {err && (
          <p role="alert" className="text-sm text-[#9F2E12] md:col-span-2">
            {err}
          </p>
        )}
      </form>
    </div>
  );
}

/** The Perception Gap: what you believed vs what the evidence shows. Signature section. */
export function PerceptionGapView({
  gaps,
  onDark = false,
}: {
  gaps: PerceptionGap[];
  onDark?: boolean;
}) {
  const [i, setI] = useState(0);
  const g = gaps[Math.min(i, gaps.length - 1)];
  if (!g) return null;
  return (
    <section
      aria-labelledby="gap"
      className={`relative -mx-[6vw] overflow-hidden px-[6vw] py-14 lg:-mx-[72px] lg:px-[72px] ${onDark ? "" : "bg-ink text-cream"}`}
    >
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h2 id="gap" className="label">
          ( The perception gap )
        </h2>
        <div className="flex gap-1" role="tablist" aria-label="Perception gaps">
          {gaps.map((x, k) => (
            <button
              key={x.id}
              role="tab"
              aria-selected={k === i}
              onClick={() => setI(k)}
              className={`h-11 min-w-[44px] px-3 font-mono text-sm transition-colors ${k === i ? "text-ember" : "text-cream/75 hover:text-cream"}`}
            >
              {String(k + 1).padStart(2, "0")}
            </button>
          ))}
        </div>
      </div>
      <div
        key={g.id}
        className="grid items-stretch gap-0 lg:grid-cols-[1fr_auto_1fr]"
      >
        <Reveal className="is-in">
          <p className="label mb-4 text-cream/75">You believed</p>
          <p className={`font-display font-extrabold tracking-[-0.035em] text-cream/75 ${isShort(g.belief) ? "text-[clamp(1.75rem,3.8vw,3.4rem)] leading-[1]" : "text-2xl leading-snug"}`}>
            “{g.belief}”
          </p>
        </Reveal>
        <div
          className="flex items-center justify-center py-8 lg:px-12 lg:py-0"
          aria-hidden
        >
          <Asterisk size={56} state="active" className="text-ember" />
        </div>
        <div className="animate-slip" style={{ animationDelay: "200ms" }}>
          <p className="label mb-4 text-ember">The evidence says</p>
          <GapFinding gap={g} />
        </div>
      </div>
    </section>
  );
}

/** Short verdict in display serif; the full finding in body size beneath it. */
function GapFinding({ gap }: { gap: PerceptionGap }) {
  const short = gap.headline && isShort(gap.headline) ? gap.headline : null;
  const { lead, rest } = short
    ? { lead: short, rest: gap.finding }
    : splitLead(gap.finding);
  return (
    <>
      {lead && (
        <p className="voice text-[clamp(1.9rem,3.6vw,3.2rem)] leading-[1.04]">
          {lead}
        </p>
      )}
      {rest && rest !== lead && (
        <p className={`max-w-[58ch] text-lg leading-relaxed text-cream/85 ${lead ? "mt-5" : ""}`}>
          {rest}
        </p>
      )}
      {gap.caveat && (
        <p className="mt-4 max-w-[58ch] border-l-2 border-cream/40 pl-3 text-sm text-cream/80">
          <b>Evidence limitation:</b> {gap.caveat}
        </p>
      )}
    </>
  );
}
