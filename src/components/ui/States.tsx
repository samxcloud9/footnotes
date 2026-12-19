import type { ReactNode } from 'react';
import { Asterisk } from '../brand/Asterisk';
import { Button } from './Button';

export function LoadingState({ label = 'Reading your year' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-3 py-16 text-ink/70">
      <Asterisk size={22} state="draw" className="text-ember animate-[spin_6s_linear_infinite] motion-reduce:animate-none" />
      <span className="label">{label}…</span>
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div role="alert" className="slip my-8 max-w-xl p-6">
      <p className="label text-ember-deep">( Something went wrong )</p>
      <p className="mt-2">{error.message || 'We could not load this.'} Nothing you added has been lost.</p>
      {onRetry && <Button className="mt-4" variant="quiet" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="py-16">
      <p className="h3 max-w-xl">{title}</p>
      <p className="mt-3 max-w-lg text-muted">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
