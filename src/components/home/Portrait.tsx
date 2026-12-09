import { useEffect, useLayoutEffect, useRef } from 'react';
import portrait900 from '../../assets/portrait-900.webp';
import portrait560 from '../../assets/portrait-560.webp';
import { profile } from '../../data/profile';
import { gsap } from '../../lib/smooth';
import { isTouchDevice, prefersReducedMotion } from '../../lib/hooks';

/** Longest we hold the entrance for a slow photo before showing the frame anyway. */
const PHOTO_WAIT_MS = 1800;

/** Resolves when the photo is downloaded and decoded (true) or failed to load (false). */
function photoReady(img: HTMLImageElement | null): Promise<boolean> {
  if (!img) return Promise.resolve(false);
  // decode() waits for the download too, and resolves at once for a cached image
  return img.decode().then(
    () => true,
    () => img.complete && img.naturalWidth > 0,
  );
}

/**
 * Emil's photograph in a liquid-glass frame: ambient aura, a soft light that
 * follows the cursor across the glass and a gentle 3D tilt. The photo itself
 * is untouched apart from removing the studio background so it sits
 * naturally on the dark page.
 *
 * Entrance: the frame stays hidden until the photo is decoded, then the glass
 * card rises in while the photo comes into focus (opacity, scale and blur on
 * the .portrait-photo wrapper). The image's own CSS filter is never animated:
 * tweening it from a different list of filter functions is what used to turn
 * the photo black for two seconds before it snapped back.
 */
export function Portrait() {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const img = el.querySelector<HTMLImageElement>('.portrait-img');
    const mounted = performance.now();
    let cancelled = false;
    let fallback = 0;

    // Hidden before the first paint, so an unloaded frame is never on screen
    const ctx = gsap.context(() => {
      gsap.set(['.portrait-aura', '.portrait-tilt', '.portrait-tag'], { autoAlpha: 0 });
      gsap.set('.portrait-photo', { opacity: 0 });
    }, el);

    const revealPhoto = (at: gsap.Position, tl: gsap.core.Timeline) =>
      tl.fromTo(
        '.portrait-photo',
        { opacity: 0, scale: 1.06, filter: 'blur(10px)' },
        { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.5, ease: 'expo.out', clearProps: 'opacity,transform,filter' },
        at,
      );

    let entered = false;
    const enter = (withPhoto: boolean) => {
      if (cancelled || entered) return;
      entered = true;
      window.clearTimeout(fallback);
      ctx.add(() => {
        // Line up with the hero text, which starts a moment after mounting
        const tl = gsap.timeline({ delay: Math.max(0, 0.2 - (performance.now() - mounted) / 1000) });
        tl.fromTo('.portrait-aura', { autoAlpha: 0, scale: 0.86 }, { autoAlpha: 1, scale: 1, duration: 1.9, ease: 'power2.out' }, 0)
          .fromTo('.portrait-tilt', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1.3, ease: 'expo.out' }, 0.05)
          .fromTo('.portrait-tag', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', clearProps: 'transform' }, 0.6);
        if (withPhoto) revealPhoto(0.1, tl);
      });
    };

    // Normal case: start as soon as the photo is ready. On a very slow
    // connection, show the frame after a short wait and bring the photo in
    // on its own when it arrives, instead of leaving an empty hero.
    fallback = window.setTimeout(() => enter(false), PHOTO_WAIT_MS);
    photoReady(img).then(() => {
      if (cancelled) return;
      if (!entered) enter(true);
      else ctx.add(() => revealPhoto(0, gsap.timeline()));
    });

    return () => {
      cancelled = true;
      window.clearTimeout(fallback);
      ctx.revert();
    };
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
      <div className="portrait-tilt">
        <div className="portrait-frame">
          <div className="portrait-bg" aria-hidden="true" />
          <div className="portrait-photo">
            {/* srcset/sizes must match the preload link in index.html, so the photo downloads once */}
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
          </div>
          <div className="portrait-light" aria-hidden="true" />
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
