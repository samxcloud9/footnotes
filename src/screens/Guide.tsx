import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { PageHeader } from "../components/layout/AppShell";
import { Button } from "../components/ui/Button";
import { AnalysisProgress } from "../components/ui/AnalysisProgress";
import { Asterisk } from "../components/brand/Asterisk";
import { SAMPLE_PERSONAS, type SamplePersona } from "../samples/sampleInputs";
import { useAnalysis } from "../hooks/useAnalysis";
import { navigate } from "../hooks/useRoute";

export const FAQ: { q: string; a: string }[] = [
  {
    q: "What can I upload?",
    a: "Journal notes (.md, .txt), calendar exports (.ics or .csv), expense or activity CSVs, project logs and retrospectives. Up to 1 MB per file, 20 sources, 2,000 entries and 180,000 characters per review.",
  },
  {
    q: "Where does an insight come from?",
    a: "Gemini reads allowed entries through the Footnotes server and must tie each insight to specific entries. Tap the asterisk beside any insight to see those entries, numbered.",
  },
  {
    q: "What if the evidence is thin?",
    a: "The insight says so plainly, with a “Thin evidence” stamp and a written admission. Footnotes would rather say “I’m not sure” than guess.",
  },
  {
    q: "Can I disagree with it?",
    a: "Yes. Correct a fact, add missing context, or challenge the conclusion. The assistant revises, defends with evidence, or withdraws the insight.",
  },
  {
    q: "What does “private” mean?",
    a: "Private entries are excluded before model analysis. Files not allowed in stories may still inform your personal review.",
  },
  {
    q: "Can a team use it?",
    a: "Yes. Upload retros, timesheets and project logs. The Studio Team sample shows how team input looks.",
  },
  {
    q: "Is the AI ever wrong?",
    a: "Yes. It can misread data or miss context that isn’t in your files. That is why every claim shows its evidence and can be challenged.",
  },
];

/** Screen 6 — interactive help, sample personas (raw input only) and FAQ. */
export function Guide({ onRestartTour }: { onRestartTour: () => void }) {
  const analysis = useAnalysis();
  const [loading, setLoading] = useState<string | null>(null);
  const [preview, setPreview] = useState<SamplePersona | null>(null);
  const run = async (p: SamplePersona) => {
    setLoading(p.id);
    try {
      await analysis.loadSample(p);
      navigate("year");
    } catch {
      /* shown by AnalysisProgress */
    } finally {
      setLoading(null);
    }
  };
  return (
    <>
      <PageHeader
        label="Guide & FAQ"
        index={6}
        title="How to read"
        voice="a footnote."
        aside={
          <Button variant="quiet" onClick={onRestartTour}>
            Replay the walkthrough
          </Button>
        }
      />

      <section
        aria-labelledby="how"
        className="grid gap-10 border-t border-ink pt-8 lg:grid-cols-[1fr_1fr]"
      >
        <h2 id="how" className="sr-only">
          The asterisk
        </h2>
        <p className="font-display text-[clamp(1.75rem,3.6vw,3rem)] font-extrabold leading-[1.02] tracking-[-0.035em]">
          Every claim carries an asterisk
          <span className="inline-flex align-super text-ember">
            <Asterisk size={34} state="active" />
          </span>
        </p>
        <ol className="space-y-4 text-lg">
          <li>
            <span className="font-serif text-2xl text-ember-deep">¹</span> Tap
            it to unfold the numbered evidence behind the claim.
          </li>
          <li>
            <span className="font-serif text-2xl text-ember-deep">²</span> Each
            slip quotes your own file, with its date and location.
          </li>
          <li>
            <span className="font-serif text-2xl text-ember-deep">³</span> “Not
            right?” lets you correct it. “Challenge this” lets you argue.
          </li>
        </ol>
      </section>

      <section aria-labelledby="personas" className="pt-20">
        <h2 id="personas" className="h2">
          Try it with sample input
        </h2>
        <p className="mt-3 max-w-[60ch] text-ink/75">
          Three fictional people and teams, each with the raw files they might
          upload. Choosing one sends those files through the same analysis as
          your own. Nothing is pre-written.
        </p>
        <AnalysisProgress phase={analysis.phase} />
        <div className="mt-8 grid gap-px overflow-hidden rounded-slip bg-ink/15 md:grid-cols-3">
          {SAMPLE_PERSONAS.map((p) => (
            <article key={p.id} className="flex flex-col bg-cream p-6">
              <p className="label text-ink/55">
                {p.mode === "team" ? "Team" : "Individual"} · sample input
              </p>
              <h3 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.03em]">
                {p.name}
              </h3>
              <p className="voice text-xl text-ink/75">{p.role}</p>
              <p className="mt-3 text-ink/75">{p.blurb}</p>
              <ul className="mt-4 space-y-1 font-mono text-xs text-ink/65">
                {p.files.map((f) => (
                  <li key={f.name}>▸ {f.name}</li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap gap-2 pt-6">
                <Button
                  onClick={() => run(p)}
                  loading={loading === p.id}
                  disabled={!!loading && loading !== p.id}
                  arrow
                >
                  Analyse this input
                </Button>
                <Button
                  variant="quiet"
                  onClick={() => setPreview(preview?.id === p.id ? null : p)}
                  aria-expanded={preview?.id === p.id}
                >
                  View files
                </Button>
              </div>
            </article>
          ))}
        </div>
        {preview && (
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {preview.files.map((f) => (
              <figure key={f.name} className="slip slip-torn animate-slip p-4">
                <figcaption className="mb-2 font-mono text-xs uppercase tracking-[0.12em] text-ink/60">
                  Sample input · {f.name}
                </figcaption>
                <pre className="max-h-64 overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed">
                  {f.content}
                </pre>
              </figure>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="faq" className="pt-20">
        <h2 id="faq" className="h2 mb-6">
          Questions
        </h2>
        <FaqList items={FAQ} />
      </section>
    </>
  );
}

export function FaqList({
  items,
  onDark = false,
}: {
  items: { q: string; a: string }[];
  onDark?: boolean;
}) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <ul className={`border-b ${onDark ? "border-cream/20" : "border-ink/20"}`}>
      {items.map((f, i) => (
        <li
          key={f.q}
          className={`border-t ${onDark ? "border-cream/20" : "border-ink/20"}`}
        >
          <h3>
            <button
              aria-expanded={open === i}
              aria-controls={`faq-${i}`}
              onClick={() => setOpen(open === i ? null : i)}
              className="flex min-h-[64px] w-full items-center justify-between gap-6 py-4 text-left text-xl font-semibold tracking-[-0.01em]"
            >
              {f.q}
              <ChevronDown
                size={20}
                aria-hidden
                className={`shrink-0 transition-transform duration-base ease-fn ${open === i ? "rotate-180" : ""}`}
              />
            </button>
          </h3>
          <div
            id={`faq-${i}`}
            className={`grid transition-[grid-template-rows] duration-base ease-fn ${open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
          >
            <p
              className={`overflow-hidden max-w-[62ch] ${onDark ? "text-cream/75" : "text-ink/75"} ${open === i ? "pb-6" : ""}`}
            >
              {f.a}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
