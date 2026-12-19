import { useReducedMotion } from '../../hooks/useMotionPreference';
export interface JournalHeroProps { open: number; className?: string }
export function JournalHero({open,className=''}:JournalHeroProps) {
 const reduced=useReducedMotion(); const progress=reduced?1:Math.max(0,Math.min(1,open));
 return <div className={`relative ${className}`}>
 <img src="/assets/journal-closed.webp" alt="A leather journal" className="photo-blend absolute inset-0 h-full w-full object-contain transition-opacity duration-slow" style={{opacity:1-progress}} />
 <img src="/assets/journal-open.webp" alt="An open journal with an orange asterisk" className="photo-blend absolute inset-0 h-full w-full object-contain transition-opacity duration-slow" style={{opacity:progress}} />
 </div>
}
