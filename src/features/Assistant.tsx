import { useEffect, useId, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { Dialog } from "../components/ui/Dialog";
import { EvidenceTrigger } from "../components/evidence/EvidenceTrigger";
import { FootnoteDrawer } from "../components/evidence/FootnoteDrawer";
import { ConfidenceStamp } from "../components/ui/Stamp";
import { useFootnotes } from "../services/FootnotesProvider";
import type { ChatMessage } from "../types/domain";
import { chunkParagraph, paragraphs } from "../lib/text";

const starters = [
  "Which months drained me most, and why?",
  "What was my best turning point?",
  "What did I overlook this year?",
  "What habit should I keep?",
];

/** Conversational assistant in a side sheet. Every answer carries its own asterisk. */
export function Assistant({
  open,
  onClose,
  seed,
}: {
  open: boolean;
  onClose: () => void;
  seed?: string;
}) {
  const { adapter } = useFootnotes();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages, streaming]);
  useEffect(() => {
    if (open && seed) send(seed); /* eslint-disable-next-line */
  }, [open, seed]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || streaming !== null) return;
    const user: ChatMessage = {
      id: crypto.randomUUID?.() ?? String(Date.now()),
      role: "user",
      content: q,
      createdAt: new Date().toISOString(),
    };
    const history = [...messages, user];
    setMessages(history);
    setDraft("");
    setStreaming("");
    setError(null);
    try {
      const reply = await adapter.ask(history, q, (chunk) =>
        setStreaming((s) => (s ?? "") + chunk),
      );
      setMessages((m) => [...m, reply]);
    } catch (e) {
      setError((e as Error).message || "The assistant could not answer.");
    } finally {
      setStreaming(null);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Ask about your year"
      kicker="Assistant"
      placement="side"
    >
      <div className="flex min-h-full flex-col">
        {messages.length === 0 && (
          <div className="mb-6">
            <p className="text-ink/75">
              Ask in plain words. Every answer shows its footnotes, and says so
              when the evidence is thin.
            </p>
            <ul className="mt-5 space-y-2">
              {starters.map((s) => (
                <li key={s}>
                  <button
                    onClick={() => send(s)}
                    className="w-full rounded-slip border border-ink/20 px-4 py-3 text-left font-medium transition-colors hover:border-ink hover:bg-cream-light"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex-1 space-y-5" aria-live="polite">
          {messages.map((m) => (
            <Bubble key={m.id} m={m} />
          ))}
          {streaming !== null && (
            <div className="max-w-[92%] text-[1.0625rem] leading-relaxed">
              {streaming}
              <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 bg-ember [animation:caret_1s_steps(1)_infinite]" />
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-[#9F2E12]">
              {error}
            </p>
          )}
          <div ref={end} />
        </div>
        <form
          className="sticky bottom-0 -mx-6 mt-6 border-t border-ink/15 bg-cream px-6 pb-1 pt-4 sm:-mx-8 sm:px-8"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <label htmlFor="ask" className="sr-only">
            Your question
          </label>
          <div className="flex items-end gap-2 rounded-slip border border-ink/40 bg-cream-light p-1.5 focus-within:border-ink">
            <textarea
              id="ask"
              data-autofocus
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(draft);
                }
              }}
              placeholder="Which months drained me most?"
              className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-2.5 py-2.5 text-base placeholder:text-ink/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draft.trim() || streaming !== null}
              aria-label="Send"
              className="inline-flex h-11 w-11 items-center justify-center rounded-slip bg-ember text-ink disabled:opacity-40"
            >
              <ArrowUp size={18} aria-hidden />
            </button>
          </div>
        </form>
      </div>
    </Dialog>
  );
}

function Bubble({ m }: { m: ChatMessage }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  // Split the answer into paragraphs; the evidence asterisk sits at the end of the last one.
  const [body, limitation] = m.content.split(/\n\nEvidence limitation:\s*/);
  const answer = paragraphs(body ?? "").flatMap((p) => chunkParagraph(p));
  const trigger = m.evidence && m.evidence.length > 0 && (
    <EvidenceTrigger
      count={m.evidence.length}
      expanded={open}
      onToggle={() => setOpen(!open)}
      controls={id}
      size="sm"
    />
  );
  if (m.role === "user")
    return (
      <div className="ml-auto max-w-[85%] rounded-slip bg-ink px-4 py-3 text-cream">
        {m.content}
      </div>
    );
  return (
    <div className="max-w-[96%]">
      <div className="space-y-3 text-[1.0625rem] leading-relaxed">
        {answer.map((p, k) => (
          <p key={k}>
            {p}
            {k === answer.length - 1 && trigger}
          </p>
        ))}
        {limitation && (
          <p className="border-l-2 border-ink/40 pl-3 text-sm text-ink/80">
            <b>Evidence limitation:</b> {limitation}
          </p>
        )}
      </div>
      {m.confidence && (
        <ConfidenceStamp confidence={m.confidence} className="mt-2" />
      )}
      {m.evidence && (
        <FootnoteDrawer id={id} open={open} evidence={m.evidence} />
      )}
    </div>
  );
}
