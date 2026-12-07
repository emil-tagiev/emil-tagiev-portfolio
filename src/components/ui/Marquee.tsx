import type { CSSProperties, ReactNode } from 'react';

/**
 * Infinite horizontal ticker with faded edges (the video's testimonial rows).
 * Content is duplicated once for a seamless loop; the copy is hidden from
 * assistive tech. Pauses on hover; static under reduced motion.
 */
export function Marquee({ children, reverse = false, duration = 60 }: { children: ReactNode; reverse?: boolean; duration?: number }) {
  return (
    <div className={`marquee${reverse ? ' reverse' : ''}`} style={{ '--dur': `${duration}s` } as CSSProperties}>
      <div className="marquee-track">
        <div className="marquee-group">{children}</div>
        <div className="marquee-group" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
