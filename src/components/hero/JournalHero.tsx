import { useEffect, useRef, useState } from 'react';
import { hasWebGL, useReducedMotion } from '../../hooks/useMotionPreference';

export interface JournalHeroProps {
  /** 0..1 — how far the cover is open; the landing page maps hero scroll progress to this. */
  open: number;
  className?: string;
}

/**
 * The 3D leather journal. three.js is loaded lazily, after first paint, so the page never waits on it.
 * Reduced motion, ?static, or no WebGL → the still photograph (whole object, never cropped).
 */
export function JournalHero({ open, className = '' }: JournalHeroProps) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<import('./journalScene').JournalScene | null>(null);
  const [mode, setMode] = useState<'still' | 'loading' | '3d'>('still');

  useEffect(() => {
    if (reduced || !hasWebGL()) { setMode('still'); return; }
    setMode('loading');
    let disposed = false;
    const idle = (cb: () => void) => ('requestIdleCallback' in window ? (window as Window & { requestIdleCallback: (c: () => void, o?: { timeout: number }) => number }).requestIdleCallback(cb, { timeout: 1200 }) : setTimeout(cb, 300));
    idle(() => {
      import('./journalScene').then(({ createJournalScene }) => {
        if (disposed || !canvas.current) return;
        try {
          scene.current = createJournalScene(canvas.current, { leather: '/assets/leather-cover-2048.jpg', edges: '/assets/page-edges-2048x512.jpg' }, () => !disposed && setMode('3d'));
        } catch { setMode('still'); }
      }).catch(() => setMode('still'));
    });
    const onResize = () => scene.current?.resize();
    const fine = window.matchMedia('(pointer: fine)').matches;
    const onMove = (e: PointerEvent) => scene.current?.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    window.addEventListener('resize', onResize);
    if (fine) window.addEventListener('pointermove', onMove, { passive: true });
    return () => { disposed = true; window.removeEventListener('resize', onResize); window.removeEventListener('pointermove', onMove); scene.current?.dispose(); scene.current = null; };
  }, [reduced]);

  useEffect(() => { scene.current?.setOpen(open); }, [open, mode]);

  return (
    <div className={`relative ${className}`}>
      {/* Still image is the base layer: visible instantly, and the permanent fallback. */}
      <img
        src="/assets/journal-closed.webp" alt="A worn leather journal with an orange ribbon and a brass buckle"
        className={`photo-soft absolute inset-0 h-full w-full object-contain transition-opacity duration-slow ease-fn ${mode === '3d' ? 'opacity-0' : 'opacity-100'}`}
        {...{ fetchpriority: 'high' }}
      />
      {mode !== 'still' && (
        <canvas ref={canvas} aria-hidden className={`absolute inset-0 h-full w-full transition-[opacity,transform] duration-slow ease-fn ${mode === '3d' ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.96]'}`} />
      )}
    </div>
  );
}
