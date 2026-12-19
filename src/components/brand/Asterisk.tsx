import type { CSSProperties } from 'react';

export interface AsteriskProps {
  /** Pixel size of the square box. */
  size?: number;
  /** 'rest' = calm, 'active' = spokes extend and rotate (evidence open), 'draw' = spokes draw in once. */
  state?: 'rest' | 'active' | 'draw';
  /** Stroke colour; defaults to currentColor. */
  color?: string;
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
  /** Decorative by default. Pass a title to expose it to assistive tech. */
  title?: string;
}

/**
 * The Footnotes* eight-spoke asterisk. Brand symbol and the evidence affordance.
 * Spokes are separate lines so each can draw and extend independently.
 */
export function Asterisk({ size = 24, state = 'rest', color = 'currentColor', strokeWidth, className = '', style, title }: AsteriskProps) {
  const sw = strokeWidth ?? (size < 20 ? 2.6 : size < 40 ? 2.2 : 1.8);
  const spokes = Array.from({ length: 8 }, (_, i) => i * 45);
  const active = state === 'active';
  return (
    <svg
      width={size} height={size} viewBox="-12 -12 24 24" className={className} role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true} aria-label={title}
      style={{ transition: 'transform .8s var(--ease)', transform: active ? 'rotate(67.5deg)' : 'rotate(0deg)', overflow: 'visible', ...style }}
    >
      {title && <title>{title}</title>}
      {spokes.map((deg, i) => (
        <line
          key={deg} x1="0" y1="0" x2="0" y2={i % 2 ? -8.6 : -10} stroke={color} strokeWidth={sw} strokeLinecap="round"
          transform={`rotate(${deg})`} pathLength={1}
          style={{
            strokeDasharray: 1, strokeDashoffset: 0,
            transformOrigin: '0 0', transition: `transform .6s var(--ease) ${i * 30}ms`,
            transformBox: 'view-box',
            // when active, alternate spokes extend: reads like a burst of footnotes
            scale: active ? (i % 2 ? '1.25' : '1.08') : '1',
            animation: state === 'draw' ? `spoke-draw .7s var(--ease) ${i * 40}ms both` : undefined,
          } as CSSProperties}
        />
      ))}
      <style>{'@keyframes spoke-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}'}</style>
    </svg>
  );
}
