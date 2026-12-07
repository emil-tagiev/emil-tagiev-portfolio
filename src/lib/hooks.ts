import { useEffect, useRef, useState, type RefObject } from 'react';
import gsap from 'gsap';

function useMedia(query: string, initial = false) {
  const [match, setMatch] = useState(() =>
    typeof window === 'undefined' ? initial : window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/** True when the visitor asked the OS for less motion. */
export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)');

/** True on devices whose primary pointer cannot hover (phones, tablets). */
export const useIsTouch = () => useMedia('(hover: none), (pointer: coarse)');

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isTouchDevice = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: none), (pointer: coarse)').matches;

/**
 * Magnetic hover: the element drifts a little toward the cursor and springs
 * back when the cursor leaves. Disabled on touch and for reduced motion.
 */
export function useMagnetic<T extends HTMLElement>(strength = 0.28): RefObject<T> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || isTouchDevice() || prefersReducedMotion()) return;
    // Animate a proxy and write the CSS `translate` property, so the offset
    // composes with any CSS `transform` (e.g. the hover scale) instead of replacing it.
    const pos = { x: 0, y: 0 };
    const apply = () => {
      el.style.translate = `${pos.x.toFixed(2)}px ${pos.y.toFixed(2)}px`;
    };
    const xTo = gsap.quickTo(pos, 'x', { duration: 0.6, ease: 'power3.out', onUpdate: apply });
    const yTo = gsap.quickTo(pos, 'y', { duration: 0.6, ease: 'power3.out', onUpdate: apply });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * strength);
      yTo((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const leave = () => {
      xTo(0);
      yTo(0);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      gsap.killTweensOf(pos);
      el.style.translate = '';
    };
  }, [strength]);
  return ref;
}

/** Tracks whether the element is within the viewport. */
export function useInView<T extends Element>(rootMargin = '0px'): [RefObject<T>, boolean] {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);
  return [ref, inView];
}

/** Sets --mx/--my (in px, relative to the element) for cursor-lit surfaces. */
export function usePointerLight<T extends HTMLElement>(): RefObject<T> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || isTouchDevice()) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    el.addEventListener('pointermove', move);
    return () => el.removeEventListener('pointermove', move);
  }, []);
  return ref;
}
