import { useId, useMemo, useState } from "react";
import { useResource } from "../services/FootnotesProvider";
import { PageHeader } from "../components/layout/AppShell";
import { YearRibbon } from "../components/charts/YearRibbon";
import { EvidenceTrigger } from "../components/evidence/EvidenceTrigger";
import { FootnoteDrawer } from "../components/evidence/FootnoteDrawer";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import { Button } from "../components/ui/Button";
import { Reveal } from "../components/ui/Reveal";
import { navigate } from "../hooks/useRoute";
import type {
  Evidence,
  Insight,
  TimelineEvent,
  YearOverview,
} from "../types/domain";
import { isShort, splitLead } from "../lib/text";

/** Screen 1 — annual overview and interactive timeline. */
export function MyYear() {
  const year = useResource((a) => a.getYear());
  const insights = useResource((a) => a.getInsights());
  if (year.loading || insights.loading) return <LoadingState />;
  if (year.error)
    return <ErrorState error={year.error} onRetry={year.reload} />;
  if (!year.data)
    return (
      <EmptyState
        title="Your year hasn’t been read yet."
        body="Add a journal, calendar, expense or activity export, or load a sample persona’s input files. Nothing appears here until the model has read them."
        action={
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => navigate("sources")} arrow>
              Add sources
            </Button>
            <Button variant="quiet" onClick={() => navigate("guide")}>
              Try sample input
            </Button>
          </div>
        }
      />
    );
  return <MyYearView year={year.data} insights={insights.data ?? []} />;
}

export function MyYearView({
  year,
  insights,
}: {
  year: YearOverview;
  insights: Insight[];
}) {
  const [month, setMonth] = useState<number | null>(
    () =>
      year.months.reduce((b, m) => (m.load > b.load ? m : b), year.months[0])
        .month,
  );
  const evidenceById = useMemo(
    () =>
      new Map<string, Evidence>([
        ...(year.evidence ?? []).map((e) => [e.id, e] as const),
        ...insights.flatMap((i) => i.evidence.map((e) => [e.id, e] as const)),
      ]),
    [insights, year.evidence],
  );
  const headlineEvidence = (year.headlineIds ?? [])
    .map((id) => evidenceById.get(id))
    .filter(Boolean) as Evidence[];
  const [headlineOpen, setHeadlineOpen] = useState(false);
  const headlineControls = useId();
  // Long AI copy is never set at display size: a short lead (if any) in serif, the rest in body.
  const footnote = splitLead(year.footnote);
  const trigger = headlineEvidence.length > 0 && (
    <EvidenceTrigger
      count={headlineEvidence.length}
      expanded={headlineOpen}
      onToggle={() => setHeadlineOpen(!headlineOpen)}
      controls={headlineControls}
      size="sm"
    />
  );
  const highlighted = [...new Set(insights.flatMap((i) => i.months ?? []))];
  const m = month !== null ? year.months[month] : null;
  const [monthOpen, setMonthOpen] = useState(false);
  const monthControls = useId();
  const monthEvidence = (m?.evidenceIds ?? [])
    .map((id) => evidenceById.get(id))
    .filter(Boolean) as Evidence[];
  const monthInsights = insights.filter(
    (i) => month !== null && i.months?.includes(month),
  );
  return (
    <>
      <PageHeader
        label="My Year"
        index={1}
        title={`${year.ownerName}’s ${year.year},`}
        voice="in footnotes."
      />

      {/* Headline vs footnote — the core idea of the brand in one spread */}
      <Reveal
        as="section"
        className="grid gap-10 border-t border-ink pb-16 pt-8 lg:grid-cols-2"
      >
        <div>
          <p className="label mb-4 text-ink/70">( The headline )</p>
          {isShort(year.headline) ? (
            <p className="font-display text-[clamp(1.75rem,3.6vw,3.25rem)] font-extrabold leading-[1] tracking-[-0.035em] text-ink/70 line-through decoration-ink/50 decoration-2">
              {year.headline}
            </p>
          ) : (
            <p className="max-w-[52ch] text-xl font-semibold leading-snug text-ink/75">
              {year.headline}
            </p>
          )}
        </div>
        <div>
          <p className="label mb-4 text-ember-deep">( The footnote )</p>
          {footnote.lead && (
            <p className="voice text-[clamp(1.9rem,3.8vw,3.5rem)] leading-[1.04]">
              {footnote.lead}
              {!footnote.rest && trigger}
            </p>
          )}
          {footnote.rest && (
            <p className={`max-w-[58ch] text-lg leading-relaxed text-ink/85 ${footnote.lead ? "mt-4" : ""}`}>
              {footnote.rest}
              {trigger}
            </p>
          )}
          <FootnoteDrawer
            id={headlineControls}
            open={headlineOpen}
            evidence={headlineEvidence}
          />
        </div>
      </Reveal>

      {year.warning && (
        <p className="border-l-2 border-ember px-4 py-3 text-muted">
          Evidence limitation: {year.warning}
        </p>
      )}
      <section
        aria-labelledby="stats"
        className="grid grid-cols-2 border-t border-ink/20 lg:grid-cols-4"
      >
        <h2 id="stats" className="sr-only">
          Year in numbers
        </h2>
        {year.stats.map((s, i) => (
          <Stat
            key={s.label}
            stat={s}
            evidence={
              (s.evidenceIds ?? [])
                .map((id) => evidenceById.get(id))
                .filter(Boolean) as Evidence[]
            }
            i={i}
          />
        ))}
      </section>

      <section aria-labelledby="ribbon" className="pt-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 id="ribbon" className="h2">
            Month by month
          </h2>
          <p className="font-mono text-xs text-ink/70">
            Height = relative number of dated entries · activity is not energy ·{" "}
            <span className="text-ember">*</span> = an insight
          </p>
        </div>
        <YearRibbon
          months={year.months}
          selected={month}
          onSelect={setMonth}
          highlighted={highlighted}
        />
        {m && (
          <div
            key={m.month}
            className="animate-slip mt-8 grid gap-6 border-t border-ink/20 pt-6 md:grid-cols-[200px_1fr]"
          >
            <p className="display text-[clamp(3.5rem,8vw,6rem)]">{m.label}</p>
            <div>
              <p className={isShort(m.headline) ? "h3" : "max-w-[60ch] text-xl font-semibold leading-snug"}>
                {m.headline}
                {monthEvidence.length > 0 && (
                  <EvidenceTrigger
                    count={monthEvidence.length}
                    expanded={monthOpen}
                    onToggle={() => setMonthOpen(!monthOpen)}
                    controls={monthControls}
                    size="sm"
                  />
                )}
              </p>
              <FootnoteDrawer
                id={monthControls}
                open={monthOpen}
                evidence={monthEvidence}
              />
              {m.footnote && (
                <p className={`voice mt-2 text-ink/85 ${isShort(m.footnote) ? "text-2xl" : "max-w-[60ch] text-xl leading-snug"}`}>
                  * {m.footnote}
                </p>
              )}
              <div className="mt-4 flex gap-6 font-mono text-xs uppercase tracking-[0.12em] text-ink/70">
                <span>{m.recordCount ?? 0} entries</span>
                <span>Energy not measured</span>
              </div>
              {monthInsights.length > 0 && (
                <ul className="mt-5 space-y-2">
                  {monthInsights.map((i) => (
                    <li key={i.id}>
                      <a
                        href="#/app/discover"
                        className="font-semibold underline decoration-ember underline-offset-4"
                      >
                        {i.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="tl" className="pt-20">
        <h2 id="tl" className="h2 mb-8">
          Turning points
        </h2>
        <ol className="relative border-l border-ink/30 pl-8">
          {[...year.events]
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((e) => (
              <EventRow
                key={e.id}
                e={e}
                evidence={
                  (e.evidenceIds ?? [])
                    .map((id) => evidenceById.get(id))
                    .filter(Boolean) as Evidence[]
                }
              />
            ))}
        </ol>
      </section>
    </>
  );
}

function Stat({
  stat,
  evidence,
  i,
}: {
  stat: YearOverview["stats"][number];
  evidence: Evidence[];
  i: number;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div
      className={`border-ink/20 py-6 pr-4 ${i % 2 ? "pl-4 border-l" : ""} lg:border-l lg:pl-6 ${i === 0 ? "lg:border-l-0 lg:pl-0" : ""} ${open ? "col-span-2 lg:col-span-4 lg:border-l-0 lg:pl-0" : ""}`}
    >
      <p className="font-display text-[clamp(2.25rem,4.5vw,4rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums">
        {stat.value}
        {evidence.length > 0 && (
          <EvidenceTrigger
            count={evidence.length}
            expanded={open}
            onToggle={() => setOpen(!open)}
            controls={id}
            size="sm"
          />
        )}
      </p>
      <p className="label mt-2 text-[0.6875rem] text-ink/70">{stat.label}</p>
      <FootnoteDrawer id={id} open={open} evidence={evidence} />
    </div>
  );
}

const kindTone: Record<TimelineEvent["kind"], string> = {
  milestone: "bg-ink",
  "turning-point": "bg-ember",
  "quiet-win": "bg-moss",
  setback: "bg-cream border-2 border-ink",
};
function EventRow({ e, evidence }: { e: TimelineEvent; evidence: Evidence[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className="relative pb-8 last:pb-0">
      <span
        className={`absolute -left-[38px] top-2 h-3.5 w-3.5 rounded-full ${kindTone[e.kind]}`}
        aria-hidden
      />
      <time
        dateTime={e.date}
        className="font-mono text-xs uppercase tracking-[0.14em] text-ink/70"
      >
        {new Date(e.date + "T00:00").toLocaleDateString(undefined, {
          month: "long",
          day: "numeric",
        })}{" "}
        · {e.kind.replace("-", " ")}
      </time>
      <p className="mt-1 text-xl font-semibold tracking-[-0.01em]">
        {e.title}
        {evidence.length > 0 && (
          <EvidenceTrigger
            count={evidence.length}
            expanded={open}
            onToggle={() => setOpen(!open)}
            controls={id}
            size="sm"
          />
        )}
      </p>
      <FootnoteDrawer id={id} open={open} evidence={evidence} />
    </li>
  );
}
