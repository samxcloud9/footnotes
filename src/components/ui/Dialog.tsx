import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Optional mono kicker above the title. */
  kicker?: string;
  children: ReactNode;
  /** 'center' modal or 'side' sheet (full screen on phones either way). */
  placement?: 'center' | 'side';
  wide?: boolean;
}

/** Accessible modal: focus moves in, Tab is trapped, Esc and backdrop close, focus returns. */
export function Dialog({ open, onClose, title, kicker, children, placement = 'center', wide }: DialogProps) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>('[data-autofocus], button, textarea, input, [href]')?.focus(), 30);
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, textarea, select, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.(); };
  }, [open, onClose]);

  if (!open) return null;
  const side = placement === 'side';
  // Portal to <body> so transformed ancestors (page transitions) never trap the fixed overlay.
  return createPortal(
    <div className={`fixed inset-0 z-50 flex ${placement === 'side' ? '' : 'sm:p-4'}`} role="presentation">
      <div className="absolute inset-0 bg-ink/45 animate-[fade_.35s_var(--ease)_both]" onClick={onClose} />
      <style>{'@keyframes fade{from{opacity:0}}@keyframes rise{from{opacity:0;transform:translateY(24px)}}@keyframes slide{from{transform:translateX(100%)}}'}</style>
      <div
        ref={panel} role="dialog" aria-modal="true" aria-labelledby="dlg-title"
        className={`relative z-10 flex max-h-[100dvh] w-full flex-col bg-cream text-ink ${side
          ? 'ml-auto h-[100dvh] sm:max-w-[520px] animate-[slide_.6s_var(--ease)_both] border-l border-ink/15'
          : `m-auto h-[100dvh] sm:h-auto sm:max-h-[88dvh] ${wide ? 'sm:max-w-[880px]' : 'sm:max-w-[640px]'} animate-[rise_.6s_var(--ease)_both] sm:shadow-[0_40px_80px_-30px_rgba(27,26,34,.5)]`}`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-ink/15 px-6 pb-4 pt-5 sm:px-8">
          <div>
            {kicker && <p className="label mb-1 text-ink/60">{kicker}</p>}
            <h2 id="dlg-title" className="h3">{title}</h2>
          </div>
          <button onClick={onClose} className="-mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-ink/10" aria-label="Close">
            <X size={20} aria-hidden />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-6 sm:px-8">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
