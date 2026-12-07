import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { hrefFor, parseHash, routeTitles, type Route } from './router';
import { prefersReducedMotion } from './hooks';
import { scrollToTop } from './smooth';

export interface NavOptions {
  /** Screen point the warp transition grows from (e.g. a clicked 3D object). */
  origin?: { x: number; y: number };
  /** Colour of the warp light. */
  color?: string;
}

export interface WarpState {
  id: number;
  x: number;
  y: number;
  color: string;
  phase: 'in' | 'out';
}

interface NavContextValue {
  route: Route;
  navigate: (route: Route, options?: NavOptions) => void;
  warp: WarpState | null;
}

const NavContext = createContext<NavContextValue | null>(null);

const WARP_IN_MS = 620;
const WARP_HOLD_MS = 460;
const WARP_OUT_MS = 760;

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(() => parseHash());
  const [warp, setWarp] = useState<WarpState | null>(null);
  const timers = useRef<number[]>([]);
  const busy = useRef(false);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.title = routeTitles[route];
  }, [route]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const navigate = useCallback(
    (next: Route, options?: NavOptions) => {
      if (busy.current) return;
      if (next === parseHash()) {
        scrollToTop(false);
        return;
      }
      const go = () => {
        window.location.hash = hrefFor(next);
      };
      if (!options?.origin || prefersReducedMotion()) {
        go();
        return;
      }
      busy.current = true;
      const id = Date.now();
      setWarp({ id, x: options.origin.x, y: options.origin.y, color: options.color ?? '#5aa9ff', phase: 'in' });
      later(() => {
        go();
        later(() => setWarp((w) => (w && w.id === id ? { ...w, phase: 'out' } : w)), WARP_HOLD_MS);
        later(() => {
          setWarp(null);
          busy.current = false;
        }, WARP_HOLD_MS + WARP_OUT_MS);
      }, WARP_IN_MS);
    },
    [],
  );

  const value = useMemo(() => ({ route, navigate, warp }), [route, navigate, warp]);
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNav() {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error('useNav must be used inside NavigationProvider');
  return ctx;
}

export const WARP_TIMING = { in: WARP_IN_MS, out: WARP_OUT_MS };
