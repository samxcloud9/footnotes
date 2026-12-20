import { useEffect, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useFootnotes, useResource } from "../services/FootnotesProvider";
import { PageHeader } from "../components/layout/AppShell";
import { TimeBudget } from "../components/charts/TimeBudget";
import { Button } from "../components/ui/Button";
import { ErrorState, LoadingState } from "../components/ui/States";
import type { NextYearPlan, PlanItem } from "../types/domain";

const groups: { c: PlanItem["category"]; title: string; hint: string }[] = [
  { c: "protect", title: "Protect", hint: "What made the good months good." },
  { c: "start", title: "Start", hint: "What the evidence says is missing." },
  { c: "keep", title: "Keep", hint: "Small things that quietly worked." },
  { c: "stop", title: "Stop", hint: "What drained you, named plainly." },
];

/** Screen 3 — personalised plan and weekly time budget. */
export function NextYear() {
  const { adapter } = useFootnotes();
  const res = useResource((a) => a.getPlan());
  const [plan, setPlan] = useState<NextYearPlan | null>(null);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  useEffect(() => {
    if (res.data !== undefined) setPlan(res.data);
  }, [res.data]);
  if (res.loading && !plan) return <LoadingState label="Loading your plan" />;
  if (res.error) return <ErrorState error={res.error} onRetry={res.reload} />;
  if (!plan) return <PlanStarter onDone={setPlan} />;

  const update = (p: NextYearPlan) => {
    setPlan(p);
    setSaved("idle");
  };
  const patch = (id: string, change: Partial<PlanItem>) =>
    update({
      ...plan,
      items: plan.items.map((i) => (i.id === id ? { ...i, ...change } : i)),
    });
  const save = async () => {
    setSaved("saving");
    try {
      setPlan(await adapter.savePlan(plan));
      setSaved("saved");
    } catch {
      setSaved("error");
    }
  };
  return (
    <>
      <PageHeader
        label="Next Year"
        index={3}
        title="What deserves a place in your"
        voice="next chapter?"
        aside={
          <Button onClick={save} loading={saved === "saving"} arrow>
            {saved === "saved" ? "Saved" : "Save plan"}
          </Button>
        }
      />
      {saved === "error" && (
        <p role="alert" className="mb-6 text-[#9F2E12]">
          Could not save. Check the time budget and insight references. Your
          edits are still here.
        </p>
      )}

      <section className="grid gap-8 border-t border-ink pt-8 lg:grid-cols-[1fr_360px]">
        <label className="block">
          <span className="label mb-3 block text-ink/70">
            ( Intention for {plan.year} )
          </span>
          <textarea
            rows={1}
            value={plan.intention}
            onChange={(e) => update({ ...plan, intention: e.target.value })}
            className="voice w-full resize-none [field-sizing:content] border-b border-ink/30 bg-transparent pb-2 text-[clamp(1.9rem,4vw,3.4rem)] leading-tight focus:border-ink focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="label mb-3 block text-ink/70">
            ( Hours you really have each week )
          </span>
          <input
            type="number"
            min={1}
            max={120}
            value={plan.weeklyHoursAvailable}
            onChange={(e) =>
              update({
                ...plan,
                weeklyHoursAvailable: Math.min(
                  120,
                  Math.max(1, Number(e.target.value) || 1),
                ),
              })
            }
            className="w-full border-b border-ink/30 bg-transparent pb-2 font-display text-[clamp(2.5rem,5vw,4rem)] font-extrabold tabular-nums tracking-[-0.04em] focus:border-ink focus:outline-none"
          />
        </label>
      </section>

      <section aria-label="Time budget" className="py-10">
        <TimeBudget items={plan.items} available={plan.weeklyHoursAvailable} />
      </section>

      <div className="grid gap-x-12 gap-y-4 lg:grid-cols-2">
        {groups.map((g) => (
          <section
            key={g.c}
            aria-labelledby={`g-${g.c}`}
            className="border-t border-ink/25 pt-6"
          >
            <div className="mb-3 flex items-baseline justify-between gap-4">
              <h2 id={`g-${g.c}`} className="h3">
                {g.title}
              </h2>
              <p className="text-sm text-muted">{g.hint}</p>
            </div>
            <ul>
              {plan.items
                .filter((i) => i.category === g.c)
                .map((i) => (
                  <li
                    key={i.id}
                    className="grid items-start gap-2 border-b border-dashed border-ink/20 py-4 sm:grid-cols-[1fr_auto] sm:gap-3"
                  >
                    <div className="min-w-0">
                      <input
                        aria-label="Plan item"
                        value={i.title}
                        onChange={(e) => patch(i.id, { title: e.target.value })}
                        className="w-full bg-transparent text-lg font-semibold focus:outline-none focus-visible:underline"
                      />
                      <p className="mt-0.5 text-sm text-ink/70">
                        <span className="text-ember-deep">*</span> {i.why}
                      </p>
                    </div>
                    <div className="-ml-2 flex items-center gap-1 sm:ml-0">
                      {g.c !== "stop" && (
                        <>
                          <button
                            aria-label={`Fewer hours for ${i.title}`}
                            onClick={() =>
                              patch(i.id, {
                                hoursPerWeek: Math.max(0, i.hoursPerWeek - 1),
                              })
                            }
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-ink/10"
                          >
                            <Minus size={16} />
                          </button>
                          <span
                            className="w-12 text-center font-mono text-sm tabular-nums"
                            aria-live="polite"
                          >
                            {i.hoursPerWeek} h
                          </span>
                          <button
                            aria-label={`More hours for ${i.title}`}
                            onClick={() =>
                              patch(i.id, { hoursPerWeek: i.hoursPerWeek + 1 })
                            }
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-ink/10"
                          >
                            <Plus size={16} />
                          </button>
                        </>
                      )}
                      <button
                        aria-label={`Remove ${i.title}`}
                        onClick={() =>
                          update({
                            ...plan,
                            items: plan.items.filter((x) => x.id !== i.id),
                          })
                        }
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink/70 hover:bg-ink/10 hover:text-ink"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </li>
                ))}
            </ul>
            <button
              onClick={() =>
                update({
                  ...plan,
                  items: [
                    ...plan.items,
                    {
                      id: `new-${crypto.randomUUID?.() ?? Date.now()}`,
                      title: "New commitment",
                      why: "Your own idea.",
                      hoursPerWeek: g.c === "stop" ? 0 : 1,
                      category: g.c,
                    },
                  ],
                })
              }
              className="mt-2 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-ink/70 hover:text-ink"
            >
              <Plus size={15} /> Add to {g.title.toLowerCase()}
            </button>
          </section>
        ))}
      </div>
    </>
  );
}

/** Shown until a plan exists: collects real constraints, then asks the model to draft the plan. */
function PlanStarter({ onDone }: { onDone: (p: NextYearPlan) => void }) {
  const { adapter } = useFootnotes();
  const [hours, setHours] = useState(40);
  const [intention, setIntention] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setErr(null);
    try {
      onDone(
        await adapter.generatePlan({
          weeklyHoursAvailable: hours,
          intention: intention.trim() || undefined,
        }),
      );
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeader
        label="Next Year"
        index={3}
        title="What deserves a place in your"
        voice="next chapter?"
        dek="Tell us what time you really have. The plan is drafted from your insights, and every line says which one it came from."
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
        className="grid max-w-3xl gap-8 border-t border-ink pt-8"
      >
        <label className="block">
          <span className="label mb-3 block text-ink/70">
            ( Hours you really have each week )
          </span>
          <input
            type="number"
            min={1}
            max={120}
            value={hours}
            onChange={(e) =>
              setHours(Math.min(120, Math.max(1, Number(e.target.value) || 1)))
            }
            className="w-40 border-b border-ink/30 bg-transparent pb-2 font-display text-5xl font-extrabold tabular-nums tracking-[-0.04em] focus:border-ink focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="label mb-3 block text-ink/70">
            ( An intention, if you have one — optional )
          </span>
          <input
            value={intention}
            onChange={(e) => setIntention(e.target.value)}
            placeholder="Protect the mornings."
            className="voice w-full border-b border-ink/30 bg-transparent pb-2 text-3xl placeholder:text-ink/60 focus:border-ink focus:outline-none"
          />
        </label>
        <div>
          <Button type="submit" loading={busy} arrow>
            Draft my plan
          </Button>
        </div>
        {busy && (
          <p role="status" className="text-ink/70">
            Drafting from your insights…
          </p>
        )}
        {err && (
          <p role="alert" className="text-[#9F2E12]">
            {err}
          </p>
        )}
      </form>
    </>
  );
}
