import { useEffect, useState } from 'react';
import { Dialog } from './Dialog';
import { Button } from './Button';

export interface ConfirmOptions {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
}

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };
let show: ((p: Pending) => void) | null = null;

/** Promise-based confirmation that uses the app's own dialog (not window.confirm). */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (!show) { resolve(window.confirm(`${options.title}\n\n${options.body}`)); return; }
    show({ ...options, resolve });
  });
}

/** Mount once near the root. Renders whichever confirmation is pending. */
export function ConfirmHost() {
  const [pending, setPending] = useState<Pending | null>(null);
  useEffect(() => {
    show = setPending;
    return () => { show = null; };
  }, []);
  const answer = (ok: boolean) => { pending?.resolve(ok); setPending(null); };
  return (
    <Dialog open={!!pending} onClose={() => answer(false)} title={pending?.title ?? ''} kicker="Please confirm">
      {pending && (
        <div>
          <p className="text-lg text-ink/80">{pending.body}</p>
          <div className="mt-8 flex flex-wrap justify-end gap-3">
            <Button variant="quiet" onClick={() => answer(false)} data-autofocus>{pending.cancelLabel ?? 'Cancel'}</Button>
            <Button onClick={() => answer(true)} arrow>{pending.confirmLabel}</Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
