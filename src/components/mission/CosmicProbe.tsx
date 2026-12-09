import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ProbeMission, isMoveKey } from '../../game/engine';
import { fragmentCount, fragmentsRequired, planetDefs, type Phase } from '../../game/world';
import { missionMemory, unlockDebrief, useUnlocked } from '../../game/store';
import { fragmentKinds, fragments } from '../../data/mission';
import { projects } from '../../data/projects';
import { useNav } from '../../lib/navigation';
import { prefersReducedMotion, useIsTouch } from '../../lib/hooks';
import { stopScroll } from '../../lib/smooth';
import { Icon } from '../ui/Icon';

type PauseReason = 'user' | 'blur' | 'away' | null;
interface Toast {
  id: number;
  frag: number;
}
interface Stats {
  time: number;
  frags: number;
  bugs: number;
  reboots: number;
}

const ease = [0.22, 1, 0.36, 1] as const;
const PLAYING: Phase[] = ['launching', 'flying', 'docking', 'rebooting'];

const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * The Cosmic Probe game: a canvas (drawn by ProbeMission) plus a glass HUD
 * in React. The engine reports events; this component turns them into UI.
 */
export function CosmicProbe({ onDecrypt }: { onDecrypt: () => void }) {
  const { navigate } = useNav();
  const touch = useIsTouch();
  const unlocked = useUnlocked();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const radarRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ProbeMission | null>(null);
  const toastId = useRef(0);
  const timers = useRef<number[]>([]);

  const [phase, setPhase] = useState<Phase>('docked');
  const [scanned, setScanned] = useState<boolean[]>(() => planetDefs.map(() => false));
  const [collected, setCollected] = useState<number[]>([]);
  const [integrity, setIntegrity] = useState(100);
  const [returning, setReturning] = useState(false);
  const [card, setCard] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [paused, setPaused] = useState<PauseReason>(null);
  const [logOpen, setLogOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [rebooting, setRebooting] = useState(false);
  const [hint, setHint] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [announce, setAnnounce] = useState('');

  const required = fragmentsRequired;
  const total = fragmentCount;
  const playing = PLAYING.includes(phase);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  /* ───────────── engine ───────────── */

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const saved = missionMemory.state;
    const say = (text: string) => setAnnounce(text);
    const engine = new ProbeMission(
      canvas,
      {
        phase: (p) => {
          setPhase(p);
          if (p === 'launching' && engine.state.reboots === 0 && engine.state.flightTime < 1) {
            setHint(true);
            later(() => setHint(false), 9000);
          }
        },
        scan: (i) => {
          setScanned(engine.state.planets.map((p) => p.scanned));
          setCard(i);
          setHint(false);
          say(`Scan complete: ${projects[i].number}, ${projects[i].short}.`);
        },
        fragment: (f) => {
          setCollected([...engine.state.collected]);
          const id = ++toastId.current;
          setToasts((t) => [...t.slice(-1), { id, frag: f }]);
          later(() => setToasts((t) => t.filter((x) => x.id !== id)), 6500);
          const d = fragments[f];
          say(`Data fragment collected. ${fragmentKinds[d.kind].label}: ${d.title}. ${d.text}${d.by ? ` ${d.by}.` : ''}`);
        },
        bug: (name, integ) => {
          setIntegrity(integ);
          say(`Bug hit: ${name}. Hull integrity ${integ}%.`);
        },
        reboot: () => {
          setRebooting(true);
          later(() => setRebooting(false), 3200);
          later(() => setIntegrity(100), 1500);
          say('Too many bugs. The probe is rebooting at the Sun. Your progress is saved.');
        },
        ready: () => {
          setReturning(true);
          say('All objectives complete. Return to the Sun.');
        },
        complete: () => {
          const s = engine.state;
          setStats({ time: s.flightTime, frags: s.collected.length, bugs: s.bugsHit, reboots: s.reboots });
          setCard(null);
          unlockDebrief();
          say('Mission complete. The classified file is unlocked.');
        },
      },
      { reducedMotion: prefersReducedMotion(), state: saved ?? undefined },
    );
    engine.setRadar(radarRef.current);
    engineRef.current = engine;
    missionMemory.state = engine.state;
    // Development-only handle for testing (removed from the production build).
    if (import.meta.env.DEV) (window as unknown as { __probe?: ProbeMission }).__probe = engine;

    // Restore the HUD when coming back to a mission in progress.
    const s = engine.state;
    setPhase(s.phase);
    setScanned(s.planets.map((p) => p.scanned));
    setCollected([...s.collected]);
    setIntegrity(s.probe.integrity);
    setReturning(s.returning);
    if (s.phase === 'complete') setStats({ time: s.flightTime, frags: s.collected.length, bugs: s.bugsHit, reboots: s.reboots });
    if (PLAYING.includes(s.phase)) {
      engine.setPaused(true);
      setPaused('away');
    }
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Leave room for the start/finish card in the overview shot.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const place = () => {
      const e = engineRef.current;
      if (!e) return;
      const { width, height } = el.getBoundingClientRect();
      e.focus = width >= 900 ? { x: width * 0.17, y: 0 } : { x: 0, y: -height * 0.17 };
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pause = useCallback((reason: PauseReason) => {
    const e = engineRef.current;
    if (!e) return;
    if (reason && !PLAYING.includes(e.state.phase)) return;
    e.setPaused(!!reason);
    setPaused(reason);
  }, []);

  const resume = useCallback(() => {
    pause(null);
    rootRef.current?.focus({ preventScroll: true });
  }, [pause]);

  // Stop drawing off-screen, and pause a flight the visitor scrolled away from.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        engineRef.current?.setActive(entry.isIntersecting);
        if (!entry.isIntersecting && engineRef.current && PLAYING.includes(engineRef.current.state.phase)) pause('away');
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    const onVis = () => document.hidden && pause('away');
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [pause]);

  // Expanded (full-window) mode.
  useEffect(() => {
    if (!expanded) return;
    const html = document.documentElement;
    html.classList.add('probe-expanded');
    stopScroll(true);
    return () => {
      html.classList.remove('probe-expanded');
      stopScroll(false);
    };
  }, [expanded]);

  /* ───────────── input ───────────── */

  const launch = () => {
    engineRef.current?.launch();
    rootRef.current?.focus({ preventScroll: true });
  };

  const togglePause = () => (paused ? resume() : pause('user'));

  /** Keep keyboard focus on the game when a HUD button disappears after a click. */
  const keepFocus = () => rootRef.current?.focus({ preventScroll: true });

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const eng = engineRef.current;
    if (!eng) return;
    if (e.key === 'Escape') {
      if (logOpen) setLogOpen(false);
      else if (expanded) setExpanded(false);
      else if (PLAYING.includes(eng.state.phase)) togglePause();
      return;
    }
    if (e.code === 'KeyP' && PLAYING.includes(eng.state.phase)) {
      togglePause();
      return;
    }
    if (isMoveKey(e.code)) {
      // Before launch and after the finish, arrow keys keep scrolling the page.
      if (!PLAYING.includes(eng.state.phase)) return;
      e.preventDefault();
      if (paused) resume();
      eng.key(e.code, true);
      return;
    }
    if ((e.code === 'Space' || e.code === 'Enter') && e.target === e.currentTarget && eng.state.phase === 'docked') {
      e.preventDefault();
      launch();
    }
  };

  const onKeyUp = (e: KeyboardEvent<HTMLDivElement>) => {
    engineRef.current?.key(e.code, false);
  };

  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (rootRef.current?.contains(e.relatedTarget as Node | null)) return;
    engineRef.current?.clearInput();
    pause('blur');
  };

  const pointer = {
    onPointerDown: (e: PointerEvent<HTMLCanvasElement>) => {
      const eng = engineRef.current;
      if (!eng) return;
      const r = eng.pointerDown(e.clientX, e.clientY, e.pointerId);
      if (r === 'steer') e.currentTarget.setPointerCapture(e.pointerId);
      if (r) rootRef.current?.focus({ preventScroll: true });
    },
    onPointerMove: (e: PointerEvent<HTMLCanvasElement>) => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.pointerMove(e.clientX, e.clientY, e.pointerId);
      e.currentTarget.style.cursor = eng.state.phase === 'docked' && eng.hoverSun ? 'pointer' : '';
    },
    onPointerUp: (e: PointerEvent<HTMLCanvasElement>) => engineRef.current?.pointerUp(e.pointerId),
    onPointerCancel: (e: PointerEvent<HTMLCanvasElement>) => engineRef.current?.pointerUp(e.pointerId),
  };

  /* ───────────── actions ───────────── */

  const openProject = (i: number) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    pause('away');
    setExpanded(false);
    const r = e.currentTarget.getBoundingClientRect();
    navigate(projects[i].route, { origin: { x: r.left + r.width / 2, y: r.top + r.height / 2 }, color: projects[i].color });
  };

  const flyAgain = () => {
    engineRef.current?.reset();
    setScanned(planetDefs.map(() => false));
    setCollected([]);
    setIntegrity(100);
    setReturning(false);
    setCard(null);
    setToasts([]);
    setStats(null);
    setPaused(null);
    setLogOpen(false);
  };

  const decrypt = () => {
    if (expanded) {
      setExpanded(false);
      window.setTimeout(onDecrypt, 80);
    } else onDecrypt();
  };

  const scannedCount = scanned.filter(Boolean).length;
  const segments = 4;
  const lit = Math.round((integrity / 100) * segments);

  return (
    <div
      ref={rootRef}
      className={`probe${expanded ? ' is-expanded' : ''}${playing && !paused ? ' is-playing' : ''}`}
      tabIndex={0}
      role="application"
      aria-roledescription="game"
      aria-label="Cosmic Probe. Fly with the arrow keys or W A S D. Press Escape to pause."
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={onBlur}
    >
      <canvas ref={canvasRef} className="probe-canvas" aria-hidden="true" {...pointer} />

      <div className="probe-hud" aria-hidden={phase === 'docked' || phase === 'complete' ? true : undefined}>
        {/* objectives */}
        <section className={`hud-glass hud-obj${phase === 'docked' || phase === 'complete' ? ' is-hidden' : ''}`} aria-label="Mission objectives">
          <p className="hud-k">Mission objectives</p>
          <ul role="list">
            <li className={scannedCount === planetDefs.length ? 'is-done' : ''}>
              <span className="hud-check" aria-hidden="true">
                <Icon name="check" size={12} />
              </span>
              <span className="hud-obj-t">Scan project planets</span>
              <span className="hud-pips" aria-hidden="true">
                {planetDefs.map((d, i) => (
                  <i key={d.number} style={{ '--c': d.color } as CSSProperties} className={scanned[i] ? 'on' : ''} />
                ))}
              </span>
              <span className="hud-n">
                {scannedCount}/{planetDefs.length}
              </span>
            </li>
            <li className={collected.length >= required ? 'is-done' : ''}>
              <span className="hud-check" aria-hidden="true">
                <Icon name="check" size={12} />
              </span>
              <span className="hud-obj-t">Collect data fragments</span>
              <span className="hud-n">
                {Math.min(collected.length, required)}/{required}
              </span>
            </li>
            <li className={`${returning ? 'is-next' : 'is-locked'}${phase === 'complete' ? ' is-done' : ''}`}>
              <span className="hud-check" aria-hidden="true">
                <Icon name={returning ? 'target' : 'lock'} size={12} />
              </span>
              <span className="hud-obj-t">Return to the Sun</span>
            </li>
          </ul>
        </section>

        {/* status + buttons */}
        <div className={`hud-top-right${phase === 'docked' || phase === 'complete' ? ' is-hidden' : ''}`}>
          <div className="hud-glass hud-hull" role="meter" aria-label="Hull integrity" aria-valuenow={integrity} aria-valuemin={0} aria-valuemax={100}>
            <span className="hud-k">Hull</span>
            <span className="hud-bars" aria-hidden="true">
              {Array.from({ length: segments }, (_, i) => (
                <i key={i} className={i < lit ? 'on' : ''} />
              ))}
            </span>
            <span className="hud-n">{integrity}%</span>
          </div>
          <button type="button" className="hud-btn" onClick={() => setLogOpen((o) => !o)} aria-expanded={logOpen} aria-label={`Mission log, ${collected.length} fragments`}>
            <Icon name="list" size={17} />
            {collected.length > 0 && <span className="hud-badge">{collected.length}</span>}
          </button>
          <button type="button" className="hud-btn" onClick={togglePause} aria-label={paused ? 'Resume' : 'Pause'}>
            <Icon name={paused ? 'play' : 'pause'} size={17} />
          </button>
          <button type="button" className="hud-btn hud-expand" onClick={() => setExpanded((x) => !x)} aria-label={expanded ? 'Exit full window' : 'Full window'}>
            <Icon name={expanded ? 'collapse' : 'expand'} size={17} />
          </button>
        </div>

        {/* radar */}
        <div className={`hud-radar${phase === 'docked' || phase === 'complete' ? ' is-hidden' : ''}`} aria-hidden="true">
          <canvas ref={radarRef} />
        </div>

        {/* return banner + control hint */}
        <AnimatePresence>
          {returning && phase === 'flying' && (
            <motion.p
              key="return"
              className="hud-glass hud-banner is-return"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.5, ease }}
            >
              <span className="live-dot" aria-hidden="true" /> All objectives done. Return to the Sun to unlock the file.
            </motion.p>
          )}
          {rebooting && (
            <motion.p
              key="reboot"
              className="hud-glass hud-banner is-bug"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.5, ease }}
            >
              Too many bugs: rebooting at the Sun. Your progress is saved.
            </motion.p>
          )}
          {hint && phase === 'flying' && !paused && (
            <motion.p
              key="hint"
              className="hud-glass hud-hint"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.5, ease }}
            >
              {touch ? (
                <>Drag anywhere to steer · swipe for a quick push · fly close to a planet to scan it</>
              ) : (
                <>
                  <kbd>W</kbd>
                  <kbd>A</kbd>
                  <kbd>S</kbd>
                  <kbd>D</kbd> or arrow keys to fly · fly close to a planet to scan it
                </>
              )}
            </motion.p>
          )}
        </AnimatePresence>

        {/* fragment toasts */}
        <div className="hud-toasts">
          <AnimatePresence initial={false}>
            {toasts.map((t) => {
              const f = fragments[t.frag];
              const kind = fragmentKinds[f.kind];
              return (
                <motion.article
                  key={t.id}
                  layout
                  className="hud-glass hud-toast"
                  style={{ '--c': kind.color } as CSSProperties}
                  initial={{ opacity: 0, x: -24, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, x: -16, transition: { duration: 0.25 } }}
                  transition={{ duration: 0.55, ease }}
                >
                  <p className="hud-k">
                    <i className="hud-dot" aria-hidden="true" />
                    Data fragment · {kind.label}
                  </p>
                  <h4>{f.title}</h4>
                  <p className="hud-toast-text">
                    {f.kind === 'quote' ? `“${f.text}”` : f.text}
                    {f.by && (
                      <>
                        {' '}
                        <span className="hud-by">{f.by}</span>
                      </>
                    )}
                  </p>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>

        {/* scan card */}
        <AnimatePresence>
          {card !== null && phase !== 'complete' && (
            <motion.aside
              key={card}
              className="hud-glass probe-card"
              style={{ '--c': projects[card].color } as CSSProperties}
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98, transition: { duration: 0.25 } }}
              transition={{ duration: 0.6, ease }}
              aria-label={`Scan result: ${projects[card].short}`}
            >
              <p className="hud-k">
                <i className="hud-dot" aria-hidden="true" /> Scan complete · {projects[card].number}
              </p>
              <h3>{projects[card].short}</h3>
              <p className="probe-card-text">{projects[card].summary}</p>
              <ul className="probe-card-tech" role="list">
                {projects[card].tech.slice(0, 3).map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <div className="probe-card-actions">
                <a href={`#${projects[card].route}`} className="btn btn-primary probe-btn" onClick={openProject(card)}>
                  <span className="btn-label">Open project</span>
                  <Icon name="arrowRight" size={16} className="btn-icon" />
                </a>
                <button
                  type="button"
                  className="btn btn-ghost probe-btn"
                  onClick={() => {
                    keepFocus();
                    setCard(null);
                  }}
                >
                  <span className="btn-label">Continue</span>
                </button>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* mission log */}
        <AnimatePresence>
          {logOpen && (
            <motion.aside
              className="hud-glass probe-log"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24, transition: { duration: 0.25 } }}
              transition={{ duration: 0.5, ease }}
              aria-label="Mission log"
            >
              <div className="probe-log-head">
                <p className="hud-k">Mission log</p>
                <button
                  type="button"
                  className="hud-btn is-small"
                  onClick={() => {
                    keepFocus();
                    setLogOpen(false);
                  }}
                  aria-label="Close mission log"
                >
                  <Icon name="close" size={15} />
                </button>
              </div>
              <p className="probe-log-sub">
                {collected.length} of {total} fragments · {scannedCount} of {planetDefs.length} planets
              </p>
              {collected.length === 0 ? (
                <p className="probe-log-empty">No fragments yet. Look for the small glowing diamonds.</p>
              ) : (
                <ol className="probe-log-list">
                  {collected.map((i) => {
                    const f = fragments[i];
                    return (
                      <li key={f.id} style={{ '--c': fragmentKinds[f.kind].color } as CSSProperties}>
                        <span className="hud-k">
                          <i className="hud-dot" aria-hidden="true" /> {fragmentKinds[f.kind].label}
                        </span>
                        <strong>{f.title}</strong>
                        <span>
                          {f.kind === 'quote' ? `“${f.text}” — ${f.by ?? ''}` : f.text}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* start screen */}
      <AnimatePresence>
        {phase === 'docked' && (
          <motion.div
            key="start"
            className="probe-overlay is-intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.35 } }}
          >
            <motion.div
              className="hud-glass probe-panel"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.8, ease, delay: 0.15 }}
            >
              <p className="hud-k">
                <Icon name="orbit" size={14} /> Mission briefing
              </p>
              <h3>
                Explore my <span className="grad-text">project system</span>
              </h3>
              <ol className="probe-steps">
                <li>
                  <span>
                    <b>Scan</b> all {planetDefs.length} project planets by flying close to them.
                  </span>
                </li>
                <li>
                  <span>
                    <b>Collect</b> at least {required} glowing data fragments.
                  </span>
                </li>
                <li>
                  <span>
                    <b>Dodge</b> the bug-asteroids, then return to the Sun.
                  </span>
                </li>
              </ol>
              <div className="probe-keys" aria-label={touch ? 'Controls: drag to steer' : 'Controls: W A S D or arrow keys'}>
                {touch ? (
                  <span>Drag anywhere on the map to steer</span>
                ) : (
                  <>
                    <span className="keycaps" aria-hidden="true">
                      <kbd>W</kbd>
                      <kbd>A</kbd>
                      <kbd>S</kbd>
                      <kbd>D</kbd>
                    </span>
                    <span>or arrow keys · Esc pauses</span>
                  </>
                )}
              </div>
              <div className="probe-actions">
                <button type="button" className="btn btn-primary probe-launch" onClick={launch}>
                  <Icon name="rocket" size={18} />
                  <span className="btn-label">Launch Probe</span>
                </button>
                {unlocked && (
                  <button type="button" className="btn btn-ghost" onClick={decrypt}>
                    <Icon name="unlock" size={15} />
                    <span className="btn-label">Classified file</span>
                  </button>
                )}
              </div>
              <p className="probe-or">or {touch ? 'tap' : 'click'} the Sun</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* finish screen */}
      <AnimatePresence>
        {phase === 'complete' && stats && (
          <motion.div key="done" className="probe-overlay is-intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, delay: 0.5 }}>
            <motion.div
              className="hud-glass probe-panel is-done"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.9, ease, delay: 0.7 }}
            >
              <p className="hud-k">
                <span className="live-dot" aria-hidden="true" /> Probe docked
              </p>
              <h3>
                Mission <span className="grad-text">complete</span>
              </h3>
              <dl className="probe-stats">
                <div>
                  <dt>Flight time</dt>
                  <dd>{fmtTime(stats.time)}</dd>
                </div>
                <div>
                  <dt>Fragments</dt>
                  <dd>
                    {stats.frags}/{total}
                  </dd>
                </div>
                <div>
                  <dt>Bugs hit</dt>
                  <dd>{stats.bugs}</dd>
                </div>
              </dl>
              <p className="probe-unlock">
                <Icon name="unlock" size={16} /> A classified file has been unlocked.
              </p>
              <div className="probe-actions">
                <button type="button" className="btn btn-primary" onClick={decrypt}>
                  <span className="btn-label">Decrypt the file</span>
                  <Icon name="arrowRight" size={16} className="btn-icon" />
                </button>
                <button type="button" className="btn btn-ghost" onClick={flyAgain}>
                  <Icon name="restart" size={15} />
                  <span className="btn-label">Fly again</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* pause screen */}
      <AnimatePresence>
        {paused && (
          <motion.div
            key="pause"
            className="probe-overlay is-pause"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            onClick={(e) => e.target === e.currentTarget && resume()}
          >
            <motion.div className="hud-glass probe-panel is-small" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, ease }}>
              <p className="hud-k">
                <Icon name="pause" size={13} /> Paused
              </p>
              <h3>{paused === 'user' ? 'Mission paused' : 'Mission on hold'}</h3>
              <p className="muted">
                {scannedCount}/{planetDefs.length} planets scanned · {collected.length}/{required} fragments
              </p>
              <div className="probe-actions">
                <button type="button" className="btn btn-primary" onClick={resume}>
                  <Icon name="play" size={15} />
                  <span className="btn-label">Resume</span>
                </button>
                <button type="button" className="btn btn-ghost" onClick={flyAgain}>
                  <Icon name="restart" size={15} />
                  <span className="btn-label">Restart</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
