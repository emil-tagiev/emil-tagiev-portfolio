import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { projects } from '../../data/projects';
import { useNav } from '../../lib/navigation';
import { isTouchDevice, prefersReducedMotion, useIsTouch } from '../../lib/hooks';
import { webglAvailable } from '../../three/support';
import type { GalaxyScene } from '../../three/GalaxyScene';
import { hrefFor } from '../../lib/router';
import { Icon } from '../ui/Icon';

type Mode = 'loading' | 'webgl' | 'fallback';

/** The Project Galaxy: three distinct objects, one per SITE 1101 project. */
export function ProjectGalaxy() {
  const { navigate } = useNav();
  const touch = useIsTouch();
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<GalaxyScene | null>(null);
  const labelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useRef(true);
  const [mode, setMode] = useState<Mode>('loading');
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    if (!webglAvailable()) {
      setMode('fallback');
      return;
    }
    let cancelled = false;
    let scene: GalaxyScene | undefined;
    import('../../three/GalaxyScene')
      .then(({ GalaxyScene }) => {
        if (cancelled || !stageRef.current) return;
        scene = new GalaxyScene(
          stageRef.current,
          projects.map((p) => ({ id: p.id, color: p.color })),
          {
            onHover: setHover,
            onSelect: (i, origin) => navigate(projects[i].route, { origin, color: projects[i].color }),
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

  const open = (i: number, e?: MouseEvent<HTMLElement>, twoStep = false) => {
    const scene = sceneRef.current;
    if (scene && mode === 'webgl') {
      if (twoStep && touch && scene.getHover() !== i) {
        scene.setHover(i);
        return;
      }
      scene.select(i);
      return;
    }
    const r = e?.currentTarget.getBoundingClientRect();
    navigate(projects[i].route, { origin: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined, color: projects[i].color });
  };

  return (
    <div className="galaxy">
      <div className={`u-panel g-panel is-${mode}`}>
        <div ref={stageRef} className="u-stage">
          {mode !== 'webgl' && <div className="g-fallback-glow" aria-hidden="true" />}
          {mode !== 'fallback' && (
            <div className="u-labels">
              {projects.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  ref={(el) => {
                    labelRefs.current[i] = el;
                  }}
                  className="u-label g-label"
                  data-active="false"
                  style={{ '--c': p.color, opacity: 0 } as CSSProperties}
                  aria-label={`${p.number}: ${p.short}. ${p.summary}`}
                  onPointerEnter={() => !touch && sceneRef.current?.setHover(i)}
                  onPointerLeave={() => !touch && sceneRef.current?.setHover(null)}
                  onFocus={(e) => e.currentTarget.matches(':focus-visible') && sceneRef.current?.setHover(i)}
                  onBlur={() => sceneRef.current?.setHover(null)}
                  onClick={(e) => open(i, e, true)}
                >
                  <span className="u-label-title">
                    <span className="g-num">{p.id}</span> {p.short}
                  </span>
                  <span className="u-preview" aria-hidden="true">
                    <span className="u-preview-text">{p.summary}</span>
                    <span className="u-open">
                      {touch ? 'Tap again to open' : 'Open project'} <Icon name="arrowRight" size={14} />
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="u-hud" aria-hidden="true">
          <span className="u-hud-title">
            <Icon name="sparkle" size={16} /> Project Galaxy
          </span>
          <span className="u-hud-hint">{touch ? 'Tap a project to preview, tap again to open.' : 'Hover a project to preview. Click to fly in.'}</span>
        </div>
      </div>

      <ol className="g-list" role="list">
        {projects.map((p, i) => (
          <li key={p.id}>
            <a
              href={hrefFor(p.route)}
              className={`g-item matrix${hover === i ? ' is-active' : ''}`}
              style={{ '--c': p.color } as CSSProperties}
              onPointerEnter={() => sceneRef.current?.setHover(i)}
              onPointerLeave={() => sceneRef.current?.setHover(null)}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && sceneRef.current?.setHover(i)}
              onBlur={() => sceneRef.current?.setHover(null)}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey) return;
                e.preventDefault();
                open(i, e);
              }}
            >
              <span className="g-item-num">{p.number}</span>
              <span className="g-item-title">{p.title}</span>
              <span className="g-item-go">
                View project <Icon name="arrowRight" size={15} />
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
