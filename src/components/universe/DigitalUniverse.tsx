import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type MouseEvent } from 'react';
import { universeSections } from '../../data/sections';
import { useNav } from '../../lib/navigation';
import { isTouchDevice, prefersReducedMotion, useIsTouch } from '../../lib/hooks';
import { webglAvailable } from '../../three/support';
import type { UniverseScene } from '../../three/UniverseScene';
import { Icon } from '../ui/Icon';
import { hrefFor } from '../../lib/router';
import { profile } from '../../data/profile';

type Mode = 'loading' | 'webgl' | 'fallback';

const TOUR_MS = 4200;

/** True only for keyboard focus — a tap also focuses a button, and must not count as hover. */
const keyboardFocus = (e: FocusEvent<HTMLElement>) => e.currentTarget.matches(':focus-visible');
const IDLE_MS = 7000;

/**
 * The signature feature: a 3D digital universe. A glowing core carries
 * Emil's name; five objects orbit it, one for each part of the portfolio.
 * Three.js is loaded on demand so the rest of the page paints first.
 */
export function DigitalUniverse() {
  const { navigate } = useNav();
  const touch = useIsTouch();
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<UniverseScene | null>(null);
  const labelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastInteraction = useRef(0);
  const inView = useRef(false);
  const [mode, setMode] = useState<Mode>('loading');
  const [hover, setHover] = useState<number | null>(null);
  const [tourStep, setTourStep] = useState<{ i: number; n: number } | null>(null);

  // Create / dispose the WebGL scene
  useEffect(() => {
    if (!webglAvailable()) {
      setMode('fallback');
      return;
    }
    let cancelled = false;
    let scene: UniverseScene | undefined;
    import('../../three/UniverseScene')
      .then(({ UniverseScene }) => {
        if (cancelled || !stageRef.current) return;
        scene = new UniverseScene(
          stageRef.current,
          universeSections.map(({ title, color, kind }) => ({ title, color, kind })),
          {
            onHover: setHover,
            onSelect: (i, origin) => navigate(universeSections[i].route, { origin, color: universeSections[i].color }),
          },
          { reducedMotion: prefersReducedMotion(), isTouch: isTouchDevice() },
        );
        scene.setLabels(labelRefs.current);
        scene.setActive(inView.current);
        sceneRef.current = scene;
        setMode('webgl');
      })
      .catch(() => !cancelled && setMode('fallback'));
    return () => {
      cancelled = true;
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [navigate]);

  // Pause rendering while the panel is off screen
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      inView.current = e.isIntersecting;
      sceneRef.current?.setActive(e.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Guided tour: while the visitor is idle, the universe introduces each object in turn
  useEffect(() => {
    if (mode !== 'webgl' || prefersReducedMotion()) return;
    let n = 0;
    let i = -1;
    const id = window.setInterval(() => {
      const scene = sceneRef.current;
      if (!scene || !inView.current) return;
      const idle = performance.now() - lastInteraction.current > IDLE_MS;
      const current = scene.getHover();
      if (!idle) {
        if (current.source === 'auto') scene.setHover(null, 'auto');
        setTourStep(null);
        return;
      }
      if (current.source && current.source !== 'auto') return;
      i = (i + 1) % universeSections.length;
      n += 1;
      scene.setHover(i, 'auto');
      setTourStep({ i, n });
    }, TOUR_MS);
    return () => window.clearInterval(id);
  }, [mode]);

  const touchActivity = () => {
    lastInteraction.current = performance.now();
  };

  const hoverItem = (i: number | null) => {
    touchActivity();
    const scene = sceneRef.current;
    if (!scene) return;
    if (i === null) {
      if (scene.getHover().source !== 'touch') scene.setHover(null, 'pointer');
    } else scene.setHover(i, 'pointer');
  };

  const activate = (i: number, e?: MouseEvent<HTMLElement>) => {
    touchActivity();
    const scene = sceneRef.current;
    const s = universeSections[i];
    if (scene && mode === 'webgl') {
      const h = scene.getHover();
      if (touch && (h.index !== i || h.source === 'auto')) {
        scene.setHover(i, 'touch');
        return;
      }
      scene.select(i);
      return;
    }
    const r = e?.currentTarget.getBoundingClientRect();
    navigate(s.route, { origin: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined, color: s.color });
  };

  return (
    <section className="sec universe-sec" aria-labelledby="universe-title">
      <div className="u-tabs" role="list" onPointerMove={touchActivity}>
        {universeSections.map((s, i) => {
          const isTour = tourStep?.i === i && hover === i;
          return (
            <a
              key={s.route}
              role="listitem"
              href={hrefFor(s.route)}
              className={`u-tab matrix${hover === i ? ' is-active' : ''}`}
              style={{ '--c': s.color } as CSSProperties}
              onPointerEnter={() => !touch && hoverItem(i)}
              onPointerLeave={() => !touch && hoverItem(null)}
              onFocus={(e) => keyboardFocus(e) && hoverItem(i)}
              onBlur={() => hoverItem(null)}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey) return;
                e.preventDefault();
                // Tabs navigate directly; the 3D objects get the two-step touch preview.
                const scene = sceneRef.current;
                if (scene && mode === 'webgl') scene.select(i);
                else activate(i, e);
              }}
            >
              <span>{s.title}</span>
              <span className="u-tab-bar" aria-hidden="true">
                {isTour && <span key={tourStep?.n} className="u-tab-progress" style={{ animationDuration: `${TOUR_MS}ms` }} />}
              </span>
            </a>
          );
        })}
      </div>

      <div className="u-panel-wrap">
        <div
          className={`u-panel is-${mode}`}
          onPointerMove={touchActivity}
          onPointerDown={touchActivity}
        >
          <div ref={stageRef} className="u-stage">
            <h2 id="universe-title" className="sr-only">
              Interactive Digital Universe — choose a destination
            </h2>

            {mode !== 'webgl' && (
              <div className="u-css-core" aria-hidden="true">
                <div className="u-css-glow" />
                <div className="u-css-sphere" />
                <svg className="u-css-ring" viewBox="0 0 300 300">
                  <defs>
                    <path id="ring-path" d="M150,150 m-118,0 a118,118 0 1,1 236,0 a118,118 0 1,1 -236,0" />
                  </defs>
                  <text>
                    <textPath href="#ring-path">EMIL TAGIEV ◆ INFORMATION TECHNOLOGY ◆ EMIL TAGIEV ◆ ADA UNIVERSITY ◆</textPath>
                  </text>
                </svg>
              </div>
            )}

            {mode === 'fallback' && (
              <ul className="u-fallback" role="list">
                {universeSections.map((s, i) => (
                  <li key={s.route} className="u-fb-orbit" style={{ '--i': i, '--c': s.color } as CSSProperties}>
                    <a
                      className="u-fb-item"
                      href={hrefFor(s.route)}
                      onClick={(e) => {
                        e.preventDefault();
                        activate(i, e);
                      }}
                    >
                      <span className="u-fb-dot" />
                      <span>{s.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}

            {mode !== 'fallback' && (
              <div className="u-labels">
                {universeSections.map((s, i) => (
                  <button
                    key={s.route}
                    type="button"
                    ref={(el) => {
                      labelRefs.current[i] = el;
                    }}
                    className="u-label"
                    data-active="false"
                    style={{ '--c': s.color, opacity: 0 } as CSSProperties}
                    aria-label={`${s.title}: ${s.preview}`}
                    onPointerEnter={() => !touch && hoverItem(i)}
                    onPointerLeave={() => !touch && hoverItem(null)}
                    onFocus={(e) => keyboardFocus(e) && hoverItem(i)}
                    onBlur={() => hoverItem(null)}
                    onClick={(e) => activate(i, e)}
                  >
                    <span className="u-label-title">{s.title}</span>
                    <span className="u-preview" aria-hidden="true">
                      <span className="u-preview-text">{s.preview}</span>
                      <span className="u-open">
                        {touch ? 'Tap again to travel' : 'Click to travel'}
                        <Icon name="arrowRight" size={14} />
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="u-hud" aria-hidden="true">
            <span className="u-hud-title">
              <Icon name="orbit" size={16} /> Interactive Digital Universe
            </span>
            <span className="u-hud-hint">
              {touch ? 'Tap an object to preview it. Tap again to travel.' : 'Move your cursor through space. Select an object to travel.'}
            </span>
          </div>
          <div className="u-hud u-hud-end" aria-hidden="true">
            <span>{profile.name}</span>
            <span>{profile.course}</span>
          </div>
        </div>
      </div>
      <span className="x bl" aria-hidden="true" />
      <span className="x br" aria-hidden="true" />
    </section>
  );
}
