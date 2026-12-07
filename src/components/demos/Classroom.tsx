import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { prefersReducedMotion } from '../../lib/hooks';

type Phase = 'idle' | 'arrive' | 'code' | 'certify';

const STEPS: { phase: Phase; label: string }[] = [
  { phase: 'arrive', label: 'Students arrive' },
  { phase: 'code', label: 'Coding with MakeCode' },
  { phase: 'certify', label: 'Certificates awarded' },
];

/**
 * Project 02 at a glance: thirty seats fill up, everyone codes, and every
 * participant receives a certificate.
 */
export function Classroom() {
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>(prefersReducedMotion() ? 'certify' : 'idle');
  const timers = useRef<number[]>([]);

  const play = () => {
    timers.current.forEach(clearTimeout);
    if (prefersReducedMotion()) {
      setPhase('certify');
      return;
    }
    setPhase('idle');
    timers.current = [
      window.setTimeout(() => setPhase('arrive'), 80),
      window.setTimeout(() => setPhase('code'), 2100),
      window.setTimeout(() => setPhase('certify'), 4100),
    ];
  };

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          play();
          io.disconnect();
        }
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.current.forEach(clearTimeout);
    };
  }, []);

  const order = ['idle', 'arrive', 'code', 'certify'].indexOf(phase);
  const certified = phase === 'certify' ? 30 : 0;

  return (
    <div ref={ref} className={`class phase-${phase}`}>
      <div className="class-board" aria-hidden="true">
        <span className="class-board-title">Hour of Code</span>
        <span className="class-board-sub">School No. 60</span>
      </div>
      <ul className="class-seats" role="list" aria-label="30 students">
        {Array.from({ length: 30 }, (_, i) => (
          <li key={i} className="seat" style={{ '--d': `${(i % 10) * 45 + Math.floor(i / 10) * 140}ms` } as CSSProperties}>
            <span className="seat-head" />
            <span className="seat-cert" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="12" height="12">
                <path d="M3 3h10v7H3zM6 10l-1 4 3-1.5L11 14l-1-4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
              </svg>
            </span>
          </li>
        ))}
      </ul>
      <div className="class-foot">
        <ol className="class-steps">
          {STEPS.map((s, i) => (
            <li key={s.phase} className={order >= i + 1 ? 'done' : undefined}>
              {s.label}
            </li>
          ))}
        </ol>
        <div className="class-count" aria-live="polite">
          <b>{certified}</b>/30 certificates
        </div>
        <button type="button" className="btn btn-ghost" onClick={play}>
          <span className="btn-label">Replay</span>
        </button>
      </div>
    </div>
  );
}
