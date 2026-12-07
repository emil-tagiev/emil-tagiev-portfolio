import { useEffect, useId, useState } from 'react';
import type { InterestId } from '../../data/interests';
import { prefersReducedMotion } from '../../lib/hooks';

const GREETINGS = ['Hello', 'Salam', 'Hola', 'Bonjour', 'Привет', 'Ciao', 'Hallo', 'Merhaba'];

function Greeting() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const id = window.setInterval(() => setI((x) => (x + 1) % GREETINGS.length), 1600);
    return () => window.clearInterval(id);
  }, []);
  return (
    <text key={i} x="32" y="38" textAnchor="middle" className="ig-greet">
      {GREETINGS[i]}
    </text>
  );
}

/**
 * Small animated drawings for each interest. They idle quietly and wake up
 * when their cell is hovered or focused (see .icell:hover rules in CSS).
 */
export function InterestGlyph({ id }: { id: InterestId }) {
  const pathId = `inf-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 64 64" className={`ig ig-${id}`} aria-hidden="true">
      {id === 'ai' && (
        <>
          <circle cx="32" cy="32" r="22" className="ig-ring r1" />
          <circle cx="32" cy="32" r="14" className="ig-ring r2" />
          <circle cx="32" cy="32" r="5" className="ig-core" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <circle key={a} cx={32 + Math.cos((a * Math.PI) / 180) * 22} cy={32 + Math.sin((a * Math.PI) / 180) * 22} r="2.4" className="ig-node" style={{ animationDelay: `${a * 4}ms` }} />
          ))}
        </>
      )}
      {id === 'ml' && (
        <>
          <path d="M8 56V8M8 56h50" className="ig-axis" />
          {[
            [14, 46],
            [19, 42],
            [24, 44],
            [28, 36],
            [33, 34],
            [37, 30],
            [42, 26],
            [46, 27],
            [51, 18],
          ].map(([x, y], k) => (
            <circle key={k} cx={x} cy={y} r="2.2" className="ig-pt" style={{ animationDelay: `${k * 90}ms` }} />
          ))}
          <path d="M11 50 56 14" className="ig-fit" pathLength={1} />
        </>
      )}
      {id === 'cloud' && (
        <>
          <path d="M18 44h28a9 9 0 0 0 1-18 13 13 0 0 0-25-3 10 10 0 0 0-4 21z" className="ig-line" />
          {[24, 32, 40].map((x, k) => (
            <circle key={x} cx={x} cy="56" r="1.8" className="ig-packet" style={{ animationDelay: `${k * 380}ms` }} />
          ))}
        </>
      )}
      {id === 'aws' && (
        <>
          {[0, 1, 2].map((k) => (
            <g key={k} className="ig-cube" style={{ ['--k' as string]: k }}>
              <path d={`M32 ${14 + k * 12}l14 7-14 7-14-7z`} className="ig-top" />
              <path d={`M18 ${21 + k * 12}v6l14 7v-6zM46 ${21 + k * 12}v6l-14 7v-6z`} className="ig-side" />
            </g>
          ))}
        </>
      )}
      {id === 'devops' && (
        <>
          <path id={pathId} d="M32 32c-6-8-11-11-16-11-6 0-10 5-10 11s4 11 10 11c5 0 10-3 16-11s11-11 16-11c6 0 10 5 10 11s-4 11-10 11c-5 0-10-3-16-11z" className="ig-line" />
          <circle r="3" className="ig-runner">
            <animateMotion dur="4s" repeatCount="indefinite" rotate="auto">
              <mpath href={`#${pathId}`} />
            </animateMotion>
          </circle>
        </>
      )}
      {id === 'technology' && (
        <>
          <rect x="20" y="20" width="24" height="24" rx="3" className="ig-line" />
          <rect x="27" y="27" width="10" height="10" rx="1.5" className="ig-core-sq" />
          {[26, 32, 38].map((p) => (
            <g key={p}>
              <path d={`M${p} 20V8M${p} 44v12M20 ${p}H8M44 ${p}h12`} className="ig-trace" pathLength={1} />
            </g>
          ))}
        </>
      )}
      {id === 'reading' && (
        <>
          <path d="M32 18c-6-4-14-5-22-3v32c8-2 16-1 22 3 6-4 14-5 22-3V15c-8-2-16-1-22 3z" className="ig-line" />
          <path d="M32 18v32" className="ig-line" />
          <path d="M32 18c5-3.5 12-4.5 18-3.2V46c-6-1.2-13-.4-18 3z" className="ig-page" />
          <path d="M15 24h11M15 30h11M15 36h8" className="ig-text" />
        </>
      )}
      {id === 'languages' && (
        <>
          <path d="M10 14h44a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H30l-10 8v-8H10a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4z" className="ig-line" />
          <Greeting />
        </>
      )}
    </svg>
  );
}
