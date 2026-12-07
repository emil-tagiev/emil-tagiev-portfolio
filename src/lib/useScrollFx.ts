import { useLayoutEffect, type RefObject } from 'react';
import { gsap, ScrollTrigger } from './smooth';
import { prefersReducedMotion } from './hooks';

/**
 * Page-level scroll choreography:
 *  - [data-reveal]      fades and lifts in when it enters the viewport (batched + staggered)
 *  - [data-parallax=n]  drifts vertically at n × scroll speed while on screen
 */
export function useScrollFx(scope: RefObject<HTMLElement>, deps: unknown[] = []) {
  useLayoutEffect(() => {
    const root = scope.current;
    if (!root) return;
    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>('[data-reveal]', root);
      gsap.set(items, { autoAlpha: 0, y: 28, filter: 'blur(6px)' });
      ScrollTrigger.batch(items, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            filter: 'blur(0px)',
            duration: 1,
            ease: 'expo.out',
            stagger: 0.08,
            clearProps: 'filter',
          }),
      });

      gsap.utils.toArray<HTMLElement>('[data-parallax]', root).forEach((el) => {
        const speed = parseFloat(el.dataset.parallax || '0.15');
        gsap.fromTo(
          el,
          { y: () => window.innerHeight * speed * 0.5 },
          {
            y: () => -window.innerHeight * speed * 0.5,
            ease: 'none',
            scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        );
      });
    }, root);

    const t = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    return () => {
      window.clearTimeout(t);
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
