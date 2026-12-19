import { useEffect, useState } from "react";
import { Download, Lock, Unlock } from "lucide-react";
import { useFootnotes, useResource } from "../services/FootnotesProvider";
import { PageHeader } from "../components/layout/AppShell";
import { Button } from "../components/ui/Button";
import { ErrorState, LoadingState } from "../components/ui/States";
import { Logo } from "../components/brand/Logo";
import type { Story, StoryChapter } from "../types/domain";

const tones = [
  { id: "warm", label: "Warm", hint: "Reflective, kind to yourself." },
  { id: "plain", label: "Plain", hint: "Just the facts, clearly." },
  { id: "bold", label: "Bold", hint: "Short lines, big moments." },
] as const;

/** Screen 4 — editable narrative, live share card, private-safe export. */
export function MyStory() {
  const { adapter } = useFootnotes();
  const res = useResource((a) => a.getStory());
  const [story, setStory] = useState<Story | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => {
    if (res.data !== undefined) setStory(res.data);
  }, [res.data]);
  if (res.loading && !story) return <LoadingState label="Loading your story" />;
  if (res.error) return <ErrorState error={res.error} onRetry={res.reload} />;
  if (!story) return <StoryStarter onDone={setStory} />;

  const setCh = (id: string, c: Partial<StoryChapter>) =>
    setStory({
      ...story,
      chapters: story.chapters.map((x) => (x.id === id ? { ...x, ...c } : x)),
    });
  const privateChapters = story.chapters.filter((c) => c.privacy === "private");
  const privateIds = new Set(privateChapters.flatMap((c) => c.insightIds));
  const shareable = story.chapters.filter(
    (c) =>
      c.privacy === "shareable" &&
      !c.insightIds.some((id) => privateIds.has(id)) &&
      !privateChapters.some(
        (p) => c.body.includes(p.body) || c.body.includes(p.heading),
      ),
  );
  const doExport = async () => {
    setStatus("Preparing…");
    try {
      await adapter.saveStory(story);
      const out = await adapter.exportStory({
        format: "markdown",
        includePrivate: false,
        chapterIds: shareable.map((c) => c.id),
      });
      const url = out.url ?? (out.blob ? URL.createObjectURL(out.blob) : null);
      if (url) {
        const a = document.createElement("a");
        a.href = url;
        a.download = out.filename;
        a.click();
        if (out.blob) setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
      if (!url) throw new Error("No file was returned.");
      setStatus(
        `Exported ${shareable.length} chapter${shareable.length === 1 ? "" : "s"}. ${story.chapters.length - shareable.length} private or linked chapter(s) left out.`,
      );
    } catch (e) {
      setStatus(`Export failed: ${(e as Error).message}`);
    }
  };

  return (
    <>
      <PageHeader
        label="My Story"
        index={4}
        title="You’ve lived the story."
        voice="Tell it your way."
        dek="Edit anything, then export only what you wish to share. Marking a chapter private also excludes chapters sharing its evidence, and hides the original title and subtitle."
      />
      <div className="grid gap-12 xl:grid-cols-[1fr_440px]">
        <div>
          <textarea
            aria-label="Story title"
            rows={2}
            value={story.title}
            onChange={(e) => setStory({ ...story, title: e.target.value })}
            className="w-full resize-none bg-transparent font-display text-[clamp(2rem,4vw,3.25rem)] font-extrabold leading-[1.02] tracking-[-0.035em] [field-sizing:content] focus:outline-none"
          />
          <textarea
            aria-label="Story subtitle"
            rows={1}
            value={story.dek}
            onChange={(e) => setStory({ ...story, dek: e.target.value })}
            className="voice mt-2 w-full resize-none bg-transparent text-2xl text-ink/75 [field-sizing:content] focus:outline-none"
          />
          <ol className="mt-10 space-y-2">
            {story.chapters.map((c, n) => {
              const priv = c.privacy === "private";
              return (
                <li
                  key={c.id}
                  className={`border-t border-ink/20 py-6 transition-colors ${priv ? "bg-ink/[.03]" : ""}`}
                >
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <span className="index">
                      Chapter {String(n + 1).padStart(2, "0")}
                    </span>
                    <button
                      onClick={() =>
                        setCh(c.id, { privacy: priv ? "shareable" : "private" })
                      }
                      aria-pressed={priv}
                      className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors ${priv ? "border-ink bg-ink text-cream" : "border-ink/30 hover:border-ink"}`}
                    >
                      {priv ? <Lock size={14} /> : <Unlock size={14} />}{" "}
                      {priv ? "Private" : "Shareable"}
                    </button>
                  </div>
                  <input
                    aria-label={`Chapter ${n + 1} heading`}
                    value={c.heading}
                    onChange={(e) => setCh(c.id, { heading: e.target.value })}
                    className="w-full bg-transparent text-2xl font-semibold tracking-[-0.02em] focus:outline-none"
                  />
                  <textarea
                    aria-label={`Chapter ${n + 1} text`}
                    value={c.body}
                    onChange={(e) => setCh(c.id, { body: e.target.value })}
                    rows={3}
                    className="mt-2 w-full resize-none [field-sizing:content] bg-transparent text-lg leading-relaxed text-ink/80 focus:outline-none"
                  />
                  {priv && (
                    <p className="mt-1 flex items-center gap-2 font-mono text-xs text-ink/60">
                      <span className="inline-block h-3 w-12 bg-ink" /> Left out
                      of every export
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        <aside
          aria-label="Share card preview"
          className="xl:sticky xl:top-36 xl:self-start"
        >
          <p className="label mb-4 text-ink/60">( Share card preview )</p>
          <div className="relative mx-auto aspect-[4/5] max-w-[440px] overflow-hidden rounded-slip bg-[#EEE3D2]">
            <img
              src="/assets/share-card.webp"
              alt=""
              className="photo-blend absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-[11%_14%_12%] flex flex-col">
              <p className="label text-[10px] text-ink/60">
                My year in footnotes
              </p>
              <p className="mt-3 font-display text-[clamp(1.4rem,3.2vw,1.9rem)] font-extrabold leading-[1] tracking-[-0.03em]">
                {privateChapters.length ? "My year in Footnotes" : story.title}
              </p>
              <ol className="mt-4 space-y-2.5 overflow-hidden text-[13px] leading-snug">
                {shareable.slice(0, 3).map((c, i) => (
                  <li key={c.id}>
                    <span className="font-serif text-base text-ember-deep">
                      {["¹", "²", "³"][i]}
                    </span>{" "}
                    {c.body}
                  </li>
                ))}
              </ol>
              <div className="mt-auto pt-3">
                <Logo className="text-base" />
              </div>
            </div>
          </div>
          <Button
            className="mt-6 w-full"
            variant="quiet"
            onClick={async () => {
              try {
                setStory(await adapter.saveStory(story));
                setStatus("Saved story.");
              } catch (e) {
                setStatus((e as Error).message);
              }
            }}
          >
            Save story
          </Button>
          <Button
            className="mt-3 w-full"
            disabled={!shareable.length || status === "Preparing…"}
            onClick={doExport}
            icon={<Download size={18} />}
          >
            Export shareable story
          </Button>
          {status && (
            <p role="status" className="mt-3 text-sm text-ink/70">
              {status}
            </p>
          )}
        </aside>
      </div>
    </>
  );
}

/** Shown until a story exists: the model writes a first draft from shareable insights only. */
function StoryStarter({ onDone }: { onDone: (s: Story) => void }) {
  const { adapter } = useFootnotes();
  const [tone, setTone] = useState<(typeof tones)[number]["id"]>("warm");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setErr(null);
    try {
      onDone(await adapter.generateStory({ tone }));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeader
        label="My Story"
        index={4}
        title="You’ve lived the story."
        voice="Discover what it means."
        dek="A first draft is written from your insights. Anything you marked private is never used in it."
      />
      <fieldset className="border-t border-ink pt-8">
        <legend className="label mb-4 text-ink/60">( Choose a voice )</legend>
        <div className="grid max-w-3xl gap-3 sm:grid-cols-3">
          {tones.map((t) => (
            <label
              key={t.id}
              className={`cursor-pointer rounded-slip border p-4 transition-colors ${tone === t.id ? "border-ink bg-cream-light" : "border-ink/20 hover:border-ink/60"}`}
            >
              <input
                type="radio"
                name="tone"
                className="sr-only"
                checked={tone === t.id}
                onChange={() => setTone(t.id)}
              />
              <span className="block text-xl font-semibold">{t.label}</span>
              <span className="text-sm text-muted">{t.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Button className="mt-8" onClick={go} loading={busy} arrow>
        Write my first draft
      </Button>
      {busy && (
        <p role="status" className="mt-3 text-ink/70">
          Writing from your shareable insights…
        </p>
      )}
      {err && (
        <p role="alert" className="mt-3 text-[#9F2E12]">
          {err}
        </p>
      )}
    </>
  );
}
