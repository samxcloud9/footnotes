import { useState } from "react";
import { Dialog } from "../components/ui/Dialog";
import { Button } from "../components/ui/Button";
import { Asterisk } from "../components/brand/Asterisk";

const steps = [
  {
    kicker: "Step 1 of 4",
    title: "Bring what you already have.",
    body: "Journal notes, calendar exports, expense or activity CSVs, project logs, retros. Or explore a fictional sample first.",
    img: "/assets/receipt-spike.webp",
  },
  {
    kicker: "Step 2 of 4",
    title: "Tap the asterisk.",
    body: "Every insight carries an asterisk. Tap it to unfold the numbered receipts behind the claim, straight from your files.",
    img: null,
  },
  {
    kicker: "Step 3 of 4",
    title: "Argue back.",
    body: "Correct a fact, add context, or challenge a conclusion. The assistant will revise, defend with evidence, or withdraw.",
    img: "/assets/stamp-pad.webp",
  },
  {
    kicker: "Step 4 of 4",
    title: "Some moments are yours alone.",
    body: "Mark anything private. It can inform your own view, and it never leaves in a shared story.",
    img: "/assets/padlock-bundle.webp",
  },
];

export const ONBOARDED_KEY = "footnotes.onboarded.v1";

/** Four-step walkthrough. Skippable at any point; re-openable from Guide & FAQ. */
export function Onboarding({
  open,
  onClose,
  onTrySample,
}: {
  open: boolean;
  onClose: () => void;
  onTrySample?: () => void;
}) {
  const [i, setI] = useState(0);
  const s = steps[i];
  const finish = () => {
    try {
      localStorage.setItem(ONBOARDED_KEY, "1");
    } catch {
      /* private mode */
    }
    setI(0);
    onClose();
  };
  return (
    <Dialog open={open} onClose={finish} title={s.title} kicker={s.kicker}>
      <div key={i} className="animate-slip">
        <div className="mb-6 flex aspect-[16/9] items-center justify-center overflow-hidden rounded-slip bg-[#ECE2D1]">
          {s.img ? (
            <img
              src={s.img}
              alt=""
              className="photo-blend h-full w-full object-cover"
            />
          ) : (
            <p className="px-6 text-center font-display text-[clamp(1.4rem,4vw,2rem)] font-extrabold leading-tight tracking-[-0.03em]">
              March drained you most
              <span className="inline-flex align-super text-ember">
                <Asterisk size={30} state="active" />
              </span>
            </p>
          )}
        </div>
        <p className="text-lg text-ink/80">{s.body}</p>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-1.5" aria-hidden>
            {steps.map((_, k) => (
              <span
                key={k}
                className={`h-1.5 w-6 rounded-full transition-colors ${k <= i ? "bg-ink" : "bg-ink/20"}`}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {i === 0 && onTrySample && (
              <Button
                variant="quiet"
                onClick={() => {
                  onTrySample();
                  finish();
                }}
              >
                Try a sample
              </Button>
            )}
            {i > 0 && (
              <Button variant="quiet" onClick={() => setI(i - 1)}>
                Back
              </Button>
            )}
            {i < steps.length - 1 ? (
              <Button onClick={() => setI(i + 1)} arrow>
                Next
              </Button>
            ) : (
              <Button onClick={finish} arrow>
                Start reading
              </Button>
            )}
          </div>
        </div>
        <button
          onClick={finish}
          className="mt-4 min-h-[44px] text-sm text-ink/60 underline underline-offset-4"
        >
          Skip walkthrough
        </button>
      </div>
    </Dialog>
  );
}
