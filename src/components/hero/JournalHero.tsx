import { useEffect, useRef, useState } from 'react';
import { animate, useMotionValueEvent, type MotionValue } from 'motion/react';
import { hasWebGL, useReducedMotion } from '../../hooks/useMotionPreference';
import type { JournalScene } from './journalScene';

export interface JournalHeroProps {
  /** 0..1, how far the journal is open. The landing page drives it from scroll with a Motion spring. */
  open: MotionValue<number>;
  className?: string;
}

/**
 * The 3D leather journal. three.js loads after first paint, so the page never waits on it.
 * Reduced motion, ?static, or no WebGL keeps the still photograph (whole object, never cropped).
 */
export function JournalHero({ open, className = '' }: JournalHeroProps) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<JournalScene | null>(null);
  const [mode, setMode] = useState<'still' | 'loading' | '3d'>('still');

  useEffect(() => {
    if (reduced || !hasWebGL()) { setMode('still'); return; }
    setMode('loading');
    let disposed = false;
    let intro: ReturnType<typeof animate> | undefined;
    const idle = (cb: () => void) => ('requestIdleCallback' in window
      ? (window as Window & { requestIdleCallback: (c: () => void, o?: { timeout: number }) => number }).requestIdleCallback(cb, { timeout: 1200 })
      : setTimeout(cb, 300));
    idle(() => {
      import('./journalScene').then(({ createJournalScene }) => {
        if (disposed || !canvas.current) return;
        try {
          const s = createJournalScene(canvas.current, { leather: '/assets/leather-cover-2048.jpg', edges: '/assets/page-edges-2048x512.jpg' }, () => {
            if (disposed) return;
            setMode('3d');
            intro = animate(0, 1, { type: 'spring', visualDuration: 1.4, bounce: 0.15, onUpdate: (v) => scene.current?.setIntro(v) });
          });
          s.setOpen(open.get());
          scene.current = s;
        } catch { setMode('still'); }
      }).catch(() => setMode('still'));
    });
    const onResize = () => scene.current?.resize();
    const fine = window.matchMedia('(pointer: fine)').matches;
    const onMove = (e: PointerEvent) => scene.current?.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    window.addEventListener('resize', onResize);
    if (fine) window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      disposed = true;
      intro?.stop();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [reduced, open]);

  useMotionValueEvent(open, 'change', (v) => scene.current?.setOpen(v));

  return (
    <div className={`relative ${className}`}>
      {/* Still image is the base layer: visible instantly, and the permanent fallback. */}
      <img
        src="/assets/journal-closed.webp" alt="A worn leather journal with an orange ribbon and a brass buckle"
        className={`photo-soft absolute inset-0 h-full w-full object-contain transition-opacity duration-slow ease-fn ${mode === '3d' ? 'opacity-0' : 'opacity-100'}`}
        fetchPriority="high"
      />
      {mode !== 'still' && (
        <canvas ref={canvas} aria-hidden className={`absolute inset-0 h-full w-full transition-opacity duration-slow ease-fn ${mode === '3d' ? 'opacity-100' : 'opacity-0'}`} />
      )}
    </div>
  );
}
