import { useEffect, useLayoutEffect, useRef } from 'react';
import portrait900 from '../../assets/portrait-900.webp';
import portrait560 from '../../assets/portrait-560.webp';
import { profile } from '../../data/profile';
import { gsap } from '../../lib/smooth';
import { isTouchDevice, prefersReducedMotion } from '../../lib/hooks';

/**
 * Emil's photograph in a liquid-glass frame: ambient aura, a soft light that
 * follows the cursor across the glass, gentle 3D tilt, and a scan-line
 * reveal on load. The photo itself is untouched apart from removing the
 * studio background so it sits naturally on the dark page.
 */
export function Portrait() {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.25 });
      tl.from('.portrait-frame', { clipPath: 'inset(100% 0% 0% 0% round 28px)', duration: 1.4, ease: 'expo.inOut' })
        .from('.portrait-img', { scale: 1.18, filter: 'blur(14px) brightness(1.6)', duration: 1.6, ease: 'expo.out' }, 0.35)
        .fromTo('.portrait-scan', { yPercent: -100, opacity: 1 }, { yPercent: 900, opacity: 0, duration: 1.5, ease: 'power2.inOut' }, 0.4)
        .from('.portrait-aura', { opacity: 0, scale: 0.7, duration: 1.8, ease: 'power2.out' }, 0.2)
        .from('.portrait-tag', { y: 20, opacity: 0, duration: 0.9, ease: 'expo.out' }, 1.1)
        .from('.portrait-orbit', { opacity: 0, scale: 0.85, duration: 1.4, ease: 'expo.out' }, 0.9);
    }, el);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || isTouchDevice() || prefersReducedMotion()) return;
    const frame = el.querySelector<HTMLElement>('.portrait-tilt');
    if (!frame) return;
    const rx = gsap.quickTo(frame, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    const ry = gsap.quickTo(frame, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      ry((x - 0.5) * 9);
      rx(-(y - 0.5) * 7);
      el.style.setProperty('--lx', `${(x * 100).toFixed(1)}%`);
      el.style.setProperty('--ly', `${(y * 100).toFixed(1)}%`);
    };
    const leave = () => {
      rx(0);
      ry(0);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div ref={ref} className="portrait">
      <div className="portrait-aura" aria-hidden="true" data-parallax="0.08" />
      <svg className="portrait-orbit" viewBox="0 0 400 400" aria-hidden="true">
        <ellipse cx="200" cy="200" rx="196" ry="70" transform="rotate(-18 200 200)" />
        <circle r="4" className="portrait-sat">
          <animateMotion dur="14s" repeatCount="indefinite" path="M4,200 a196,70 0 1,0 392,0 a196,70 0 1,0 -392,0" rotate="0" />
        </circle>
      </svg>
      <div className="portrait-tilt">
        <div className="portrait-frame">
          <div className="portrait-bg" aria-hidden="true" />
          <img
            className="portrait-img"
            src={portrait900}
            srcSet={`${portrait560} 560w, ${portrait900} 900w`}
            sizes="(max-width: 900px) 80vw, 440px"
            width={900}
            height={1139}
            alt={`Portrait of ${profile.name}`}
            fetchPriority="high"
            decoding="async"
          />
          <div className="portrait-light" aria-hidden="true" />
          <div className="portrait-scan" aria-hidden="true" />
        </div>
        <div className="portrait-tag">
          <span className="live-dot" aria-hidden="true" />
          <span>
            <b>{profile.name}</b>
            <small>
              {profile.major}, {profile.university}
            </small>
          </span>
        </div>
      </div>
    </div>
  );
}
