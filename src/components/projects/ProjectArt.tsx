import { useEffect, useId, useRef, type CSSProperties, type MutableRefObject } from 'react';
import type { Project } from '../../data/projects';
import { useInView, useReducedMotion } from '../../lib/hooks';

/*
 * Animated artwork for the project cards on the Projects page. Each piece is
 * drawn in SVG and moved with CSS (styles/project-art.css), plus SMIL for the
 * robot's motion along its track. Animations pause while the card is off
 * screen and stay still for visitors who prefer reduced motion.
 */

type ArtProps = { uid: string; still: boolean };

/** Shared defs: breadboard dot grid and a soft glow filter. */
function Defs({ uid }: { uid: string }) {
  return (
    <defs>
      <pattern id={`${uid}-dots`} width="16" height="16" patternUnits="userSpaceOnUse">
        <circle cx="8" cy="8" r="1" fill="rgba(170,185,235,0.13)" />
      </pattern>
      <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="3" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <radialGradient id={`${uid}-led`}>
        <stop offset="0" stopColor="currentColor" stopOpacity="0.85" />
        <stop offset="1" stopColor="currentColor" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/* ───────── 01: logic gates — A and B toggle through the truth table, the LED lights on 1·1 ───────── */
const TRACE_A = 'M112 128 H228 Q244 128 244 144 V160 H300';
const TRACE_B = 'M112 232 H228 Q244 232 244 216 V200 H300';
const TRACE_Q = 'M376 180 H436 l6 -8 l8 16 l8 -16 l8 16 l6 -8 H514';

function GatesArt({ uid }: ArtProps) {
  const glow = `url(#${uid}-glow)`;
  const rows = [
    ['0', '0', '0'],
    ['0', '1', '0'],
    ['1', '0', '0'],
    ['1', '1', '1'],
  ];
  return (
    <>
      <rect width="640" height="360" fill={`url(#${uid}-dots)`} />
      {/* wires */}
      <path className="pa-trace" d={TRACE_A} />
      <path className="pa-trace" d={TRACE_B} />
      <path className="pa-trace" d={TRACE_Q} />
      <path className="pa-trace" d="M528 193 V250 M516 250 H540 M520 256 H536 M524 262 H532" />

      {/* input A */}
      <circle cx="96" cy="128" r="16" className="pa-pad" />
      <g className="pa-a">
        <path className="pa-live" d={TRACE_A} filter={glow} />
        <path className="pa-pulse" d={TRACE_A} pathLength={100} />
        <circle cx="96" cy="128" r="16" className="pa-pad-on" filter={glow} />
      </g>
      <text x="60" y="133" className="pa-label">A</text>
      <text x="96" y="133" className="pa-bit pa-a-off">0</text>
      <text x="96" y="133" className="pa-bit pa-a">1</text>

      {/* input B */}
      <circle cx="96" cy="232" r="16" className="pa-pad" />
      <g className="pa-b">
        <path className="pa-live" d={TRACE_B} filter={glow} />
        <path className="pa-pulse" d={TRACE_B} pathLength={100} />
        <circle cx="96" cy="232" r="16" className="pa-pad-on" filter={glow} />
      </g>
      <text x="60" y="237" className="pa-label">B</text>
      <text x="96" y="237" className="pa-bit pa-b-off">0</text>
      <text x="96" y="237" className="pa-bit pa-b">1</text>

      {/* AND gate */}
      <path className="pa-gate" d="M300 140 H336 A40 40 0 0 1 336 220 H300 Z" />
      <text x="314" y="185" className="pa-gate-t">AND</text>

      {/* output and LED */}
      <g className="pa-q">
        <path className="pa-live" d={TRACE_Q} filter={glow} />
        <path className="pa-pulse" d={TRACE_Q} pathLength={100} />
        <circle cx="528" cy="180" r="42" fill={`url(#${uid}-led)`} />
      </g>
      <circle cx="528" cy="180" r="13" className="pa-led" />
      <circle cx="528" cy="180" r="13" className="pa-led-on pa-q" filter={glow} />
      <text x="508" y="222" className="pa-mono">LED</text>

      {/* truth table, the current row highlighted */}
      <g transform="translate(470 34)">
        <text x="12" y="16" className="pa-mono pa-dim">A  B  │ Q</text>
        <rect className="pa-row" x="0" y="25" width="112" height="20" rx="6" />
        {rows.map((r, i) => (
          <text key={i} x="12" y={40 + i * 20} className="pa-mono">
            {`${r[0]}  ${r[1]}  │ ${r[2]}`}
          </text>
        ))}
      </g>
    </>
  );
}

/* ───────── 02: Hour of Code — a block program assembles, 30 students light up ───────── */
const BLOCKS = [
  { x: 60, y: 96, w: 118, label: 'on start', tone: 'a' },
  { x: 60, y: 132, w: 156, label: 'repeat 4 times', tone: 'b' },
  { x: 84, y: 168, w: 148, label: 'move 10 steps', tone: 'c' },
  { x: 84, y: 204, w: 150, label: 'turn right 90°', tone: 'c' },
  { x: 60, y: 240, w: 140, label: 'say "Hello!"', tone: 'd' },
];

function CodeArt({ uid, still }: ArtProps) {
  const seats = Array.from({ length: 30 }, (_, i) => ({ x: 438 + (i % 6) * 28, y: 102 + Math.floor(i / 6) * 28, i }));
  return (
    <>
      <rect width="640" height="360" fill={`url(#${uid}-dots)`} />
      {/* editor window */}
      <rect x="36" y="46" width="330" height="268" rx="14" className="pa-window" />
      <path d="M36 76 H366" className="pa-trace" />
      <circle cx="56" cy="61" r="4.5" fill="#ff5f57" />
      <circle cx="72" cy="61" r="4.5" fill="#febc2e" />
      <circle cx="88" cy="61" r="4.5" fill="#28c840" />
      <text x="108" y="65" className="pa-mono pa-dim">MakeCode · Hour of Code</text>

      {/* the repeat block's C-shaped arm */}
      <rect x="62" y="156" width="10" height="76" rx="4" className="pa-blk pa-blk-b" style={{ '--i': 1.5 } as CSSProperties} />
      {BLOCKS.map((b, i) => (
        <g key={b.label} className={`pa-blk pa-blk-${b.tone}`} style={{ '--i': i } as CSSProperties}>
          <rect x={b.x} y={b.y} width={b.w} height="26" rx="8" />
          <text x={b.x + 12} y={b.y + 17.5}>{b.label}</text>
        </g>
      ))}
      <rect x="212" y="244" width="2.5" height="18" className="pa-caret" />

      {/* code → class link (the site's moving dashed connector) */}
      <path d="M366 180 C392 180 400 158 424 158" className="pa-link" />
      <circle r="3" className="pa-link-dot" cx={still ? 424 : 0} cy={still ? 158 : 0}>
        {!still && <animateMotion dur="2.4s" repeatCount="indefinite" path="M366 180 C392 180 400 158 424 158" />}
      </circle>

      {/* 30 students */}
      {seats.map((s) => (
        <circle key={s.i} cx={s.x} cy={s.y} r="7" className="pa-seat" style={{ '--i': s.i } as CSSProperties} />
      ))}
      <text x="432" y="262" className="pa-big">30 students</text>
      <text x="432" y="282" className="pa-mono pa-dim">first lines of code</text>
    </>
  );
}

/* ───────── 03: line-following robot — drives the track, sensor beam ahead, glowing trail behind ───────── */
const TRACK =
  'M150 270 C80 270 70 170 120 120 C170 70 250 110 300 150 C350 190 400 210 450 170 C500 130 470 80 520 70 C580 60 606 140 580 200 C556 262 470 288 380 285 C300 282 230 270 150 270 Z';

function RobotArt({ uid, still }: ArtProps) {
  const glow = `url(#${uid}-glow)`;
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-beam`} x1="0" x2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.55" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill={`url(#${uid}-dots)`} />
      {/* the black tape line on the floor */}
      <path d={TRACK} className="pa-tape-edge" />
      <path d={TRACK} className="pa-tape" />
      <path d={TRACK} className="pa-tape-glow" />
      {!still && (
        <path d={TRACK} pathLength={100} className="pa-trail" filter={glow}>
          <animate attributeName="stroke-dashoffset" from="16" to="-84" dur="10s" repeatCount="indefinite" />
        </path>
      )}

      {/* robot, drawn facing +x so rotate="auto" points it along the track */}
      <g transform={still ? 'translate(300 150) rotate(39)' : undefined}>
        {!still && <animateMotion dur="10s" repeatCount="indefinite" rotate="auto" path={TRACK} />}
        <path d="M18 -3 L54 -18 L54 18 L18 3 Z" fill={`url(#${uid}-beam)`} />
        <rect x="-11" y="-17" width="15" height="6" rx="2" className="pa-wheel" />
        <rect x="-11" y="11" width="15" height="6" rx="2" className="pa-wheel" />
        <rect x="-17" y="-12" width="34" height="24" rx="7" className="pa-bot" />
        <circle cx="17" cy="0" r="3.2" className="pa-sensor" filter={glow} />
        <circle cx="-6" cy="0" r="2.6" className="pa-bot-led" />
      </g>

      {/* sensor readout */}
      <text x="28" y="40" className="pa-mono pa-dim">EV3 · LINE SENSOR</text>
      <g transform="translate(28 50)">
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={i * 9} y="0" width="6" height="18" rx="2" className="pa-bar" style={{ '--i': i } as CSSProperties} />
        ))}
      </g>
      <text x="80" y="64" className="pa-mono">on line</text>
    </>
  );
}

const ART = { '01': GatesArt, '02': CodeArt, '03': RobotArt } as const;

export function ProjectArt({ project }: { project: Project }) {
  const uid = `pa${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const still = useReducedMotion();
  const [ref, inView] = useInView<SVGSVGElement>('80px');
  const svg = useRef<SVGSVGElement | null>(null);

  // Pause CSS and SMIL animations while the card is off screen.
  useEffect(() => {
    const el = svg.current;
    if (!el || typeof el.pauseAnimations !== 'function') return;
    if (inView) el.unpauseAnimations();
    else el.pauseAnimations();
  }, [inView]);

  const Art = ART[project.id];
  return (
    <svg
      ref={(el) => {
        svg.current = el;
        (ref as MutableRefObject<SVGSVGElement | null>).current = el;
      }}
      className={`part part-${project.id}${inView ? '' : ' is-paused'}`}
      viewBox="0 0 640 360"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <Defs uid={uid} />
      <Art uid={uid} still={still} />
    </svg>
  );
}
