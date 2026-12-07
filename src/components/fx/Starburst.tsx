import type { CSSProperties } from 'react';

const RAYS = 28;
const MARKS = [
  { label: 'AWS', ray: 2, r: 0.42 },
  { label: 'Docker', ray: 6, r: 0.3 },
  { label: 'Kubernetes', ray: 9, r: 0.62 },
  { label: 'Terraform', ray: 13, r: 0.38 },
  { label: 'CI/CD', ray: 17, r: 0.55 },
  { label: 'Azure', ray: 20, r: 0.33 },
  { label: 'Google Cloud', ray: 23, r: 0.6 },
  { label: 'IaC', ray: 26, r: 0.46 },
];

/**
 * The radial "warp speed" burst from the reference video, re-imagined as
 * the technologies on Emil's learning path radiating from one centre.
 */
export function Starburst() {
  const R = 300;
  return (
    <div className="burst" role="img" aria-label="Technologies on my learning path: AWS, Docker, Kubernetes, Terraform, CI/CD, Azure, Google Cloud and Infrastructure as Code">
      <svg viewBox="-300 -300 600 600" className="burst-svg" aria-hidden="true">
        <defs>
          <radialGradient id="burst-fade">
            <stop offset="0" stopColor="#c8d6ff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#c8d6ff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="burst-rays">
          {Array.from({ length: RAYS }, (_, i) => {
            const a = (i / RAYS) * Math.PI * 2;
            return <line key={i} x1="0" y1="0" x2={Math.cos(a) * R} y2={Math.sin(a) * R} stroke="url(#burst-fade)" strokeWidth="1" />;
          })}
        </g>
        <circle r="5" className="burst-core" />
        <circle r="5" className="burst-core-ring" />
        {MARKS.map((m, i) => {
          const a = (m.ray / RAYS) * Math.PI * 2;
          const x = Math.cos(a) * R * m.r;
          const y = Math.sin(a) * R * m.r;
          const right = Math.cos(a) >= 0;
          return (
            <g key={m.label} className="burst-mark" style={{ '--d': `${i * 0.35}s` } as CSSProperties} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <path d="M0 -7 6.5 5h-13z" className="burst-tri" />
              <text x={right ? 12 : -12} y="4" textAnchor={right ? 'start' : 'end'}>
                {m.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
