import { createElement, Fragment, useLayoutEffect, useRef, type ElementType } from 'react';
import { gsap, ScrollTrigger } from '../../lib/smooth';
import { prefersReducedMotion } from '../../lib/hooks';

export type Seg = string | { accent: string } | { br: true };

interface Props {
  as?: ElementType;
  segs: Seg[];
  className?: string;
  id?: string;
  /** Play on mount instead of when scrolled into view. */
  immediate?: boolean;
  delay?: number;
}

/**
 * Staggered word-by-word reveal. Each word slides up from behind a mask.
 * Accent segments use the blue→cyan gradient from the reference design.
 */
export function RevealText({ as = 'h2', segs, className = '', id, immediate = false, delay = 0 }: Props) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const words = el.querySelectorAll<HTMLElement>('.wi');
    const ctx = gsap.context(() => {
      gsap.set(words, { yPercent: 108, rotate: 2.5 });
      const tween = gsap.to(words, {
        yPercent: 0,
        rotate: 0,
        duration: 1.05,
        ease: 'expo.out',
        stagger: 0.045,
        delay,
        paused: !immediate,
      });
      if (!immediate) {
        ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => tween.play() });
      }
    }, el);
    return () => ctx.revert();
  }, [immediate, delay]);

  let key = 0;
  const children = segs.map((seg) => {
    if (typeof seg === 'object' && 'br' in seg) return <br key={key++} />;
    const accent = typeof seg === 'object';
    const text = accent ? seg.accent : seg;
    const parts = text.split(/(\s+)/);
    return (
      <Fragment key={key++}>
        {parts.map((p, i) =>
          /^\s+$/.test(p) ? (
            ' '
          ) : p ? (
            <span className="w" key={i}>
              <span className={`wi${accent ? ' grad-text' : ''}`}>{p}</span>
            </span>
          ) : null,
        )}
      </Fragment>
    );
  });

  return createElement(as, { ref, className: `reveal-text ${className}`, id }, children);
}
