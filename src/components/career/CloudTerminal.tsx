import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import type { CloudTech } from '../../data/career';
import { prefersReducedMotion } from '../../lib/hooks';
import { WindowFrame } from '../ui/primitives';
import { Icon } from '../ui/Icon';

type LineKind = 'cmd' | 'dim' | 'head' | 'text' | 'item' | 'gap';
interface Line {
  kind: LineKind;
  text: string;
}

const PROMPT = 'emil@ada:~$';

/** The terminal "session" for one technology. */
function linesFor(t: CloudTech): Line[] {
  return [
    { kind: 'cmd', text: `cloud-info ${t.id}` },
    { kind: 'dim', text: `${t.name} · ${t.group.toLowerCase()} · status: learning` },
    { kind: 'gap', text: '' },
    { kind: 'head', text: 'What it is' },
    { kind: 'text', text: t.what },
    { kind: 'gap', text: '' },
    { kind: 'head', text: 'What it’s used for' },
    ...t.uses.map((u): Line => ({ kind: 'item', text: u })),
    { kind: 'gap', text: '' },
    { kind: 'head', text: 'Why I want to learn it' },
    { kind: 'text', text: t.why },
  ];
}

/* Typing speed. The command is typed at a human pace; the output then
   streams at one steady rate, character by character, with a short pause at
   each line break and a slightly longer one before a heading. */
const CMD_MS = 48; // per character of the command
const OUT_MS = 12; // per character of the output
const START_MS = 380; // window settles before typing begins
const ENTER_MS = 360; // pause after the command, like pressing Enter

function pauseBefore(line: Line, i: number) {
  if (i === 0) return START_MS;
  if (i === 1) return ENTER_MS;
  if (line.kind === 'head') return 170;
  if (line.kind === 'gap') return 40;
  return 60;
}

interface Timing {
  start: number[]; // ms at which each line's first character appears
  rate: number[]; // ms per character on that line
  begin: number[]; // ms at which the caret moves to that line
  end: number; // ms when the last character is on screen
}

function timingFor(lines: Line[]): Timing {
  const start: number[] = [];
  const rate: number[] = [];
  const begin: number[] = [];
  let t = 0;
  lines.forEach((l, i) => {
    const pause = pauseBefore(l, i);
    const r = l.kind === 'cmd' ? CMD_MS : OUT_MS;
    begin.push(i === 0 ? 0 : t + pause * 0.5);
    t += pause;
    start.push(t);
    rate.push(r);
    t += l.text.length * r;
  });
  return { start, rate, begin, end: t };
}

/** How many characters of line i are visible at time `ms`. */
function revealed(tm: Timing, lines: Line[], i: number, ms: number) {
  if (ms < tm.start[i]) return 0;
  return Math.min(lines[i].text.length, Math.floor((ms - tm.start[i]) / tm.rate[i]) + 1);
}

/**
 * A terminal window that "runs" `cloud-info <tech>` and prints what the
 * technology is, what it is used for and why Emil wants to learn it.
 *
 * Everything is typed character by character: the command at a human pace,
 * then the output at a steady rate. One requestAnimationFrame clock drives
 * it, so the speed is the same on any screen and nothing can type twice;
 * when the window closes or another technology replaces it, its clock stops
 * at once. Every line is laid out from the start and revealed as it is
 * typed, so the window keeps one height and its connector never jumps.
 * Screen readers get the full text at once from a visually hidden copy.
 * Clicking inside the window finishes the typing; with reduced motion the
 * text is shown straight away.
 */
export function CloudTerminal({
  tech,
  style,
  from,
  onClose,
  onHeight,
}: {
  tech: CloudTech;
  /** Absolute position and size inside the map. */
  style: CSSProperties;
  /** Offset the window grows from (towards the selected node). */
  from: { x: number; y: number };
  onClose: () => void;
  /** Must be stable (e.g. a state setter). */
  onHeight: (h: number) => void;
}) {
  const lines = useMemo(() => linesFor(tech), [tech]);
  const timing = useMemo(() => timingFor(lines), [lines]);
  const present = useIsPresent();
  const [ms, setMs] = useState(() => (prefersReducedMotion() ? Infinity : 0));
  const skipped = useRef(false);
  const root = useRef<HTMLDivElement | null>(null);
  const done = ms >= timing.end;

  // Typing clock. It only re-renders when a new character (or the caret's
  // line) changes, and stops as soon as the window starts to leave.
  useEffect(() => {
    if (done || !present) return;
    let raf = 0;
    const t0 = performance.now() - ms;
    let last = -1;
    const tick = (now: number) => {
      const t = skipped.current ? Infinity : now - t0;
      // a compact fingerprint of what is visible: caret line + characters on it
      let line = 0;
      while (line + 1 < lines.length && t >= timing.begin[line + 1]) line++;
      const key = t >= timing.end ? -2 : line * 10000 + revealed(timing, lines, line, t);
      if (key !== last) {
        last = key;
        setMs(t >= timing.end ? Infinity : t);
      }
      if (t < timing.end) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // The clock starts once per window; `ms` is only read to resume after a pause.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [present, timing]);

  let caretLine = 0;
  while (caretLine + 1 < lines.length && ms >= timing.begin[caretLine + 1]) caretLine++;

  // Report the window's height so the parent can place it and its connector.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    onHeight(el.offsetHeight);
    const ro = new ResizeObserver(() => onHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [onHeight]);

  // Move focus into the window so keyboard and screen-reader users land on it.
  useEffect(() => {
    root.current?.focus({ preventScroll: true });
  }, []);

  const titleId = `term-title-${tech.id}`;

  return (
    <motion.div
      ref={root}
      id="infra-terminal"
      className="infra-term"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      tabIndex={-1}
      style={style}
      initial={{ opacity: 0, scale: 0.94, x: from.x, y: from.y }}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, x: from.x / 2, y: from.y / 2, transition: { duration: 0.22 } }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <WindowFrame
        title={`${PROMPT} cloud-info ${tech.id}`}
        titleId={titleId}
        className="term-window"
        actions={
          <button type="button" className="term-close" onClick={onClose} aria-label={`Close the ${tech.name} terminal`}>
            <Icon name="close" size={14} />
          </button>
        }
      >
        <div
          className={`term-screen${done ? '' : ' is-typing'}`}
          aria-hidden="true"
          data-lenis-prevent
          title={done ? undefined : 'Click to finish typing'}
          onClick={() => {
            if (!done) skipped.current = true;
          }}
        >
          {lines.map((l, i) => {
            const shown = done ? l.text.length : revealed(timing, lines, i, ms);
            const started = done || i <= caretLine;
            return (
              <div key={i} className={`term-row k-${l.kind}${started ? '' : ' is-pending'}`}>
                {l.kind === 'cmd' && <span className="term-ps">{PROMPT}</span>}
                {l.kind === 'item' && <span className="term-bullet">›</span>}
                <span>
                  {l.text.slice(0, shown)}
                  {!done && i === caretLine && <span className="term-caret" />}
                  {shown < l.text.length && <span className="term-ghost">{l.text.slice(shown)}</span>}
                  {!l.text && '\u00a0'}
                </span>
              </div>
            );
          })}
          <div className={`term-row k-cmd${done ? '' : ' is-pending'}`}>
            <span className="term-ps">{PROMPT}</span>
            <span className="term-caret" />
          </div>
        </div>
      </WindowFrame>

      {/* Full content for screen readers, available immediately */}
      <div className="sr-only">
        <p>{tech.group}. I am learning this; it is not a skill I claim.</p>
        <h4>What it is</h4>
        <p>{tech.what}</p>
        <h4>What it is used for</h4>
        <ul>
          {tech.uses.map((u) => (
            <li key={u}>{u}</li>
          ))}
        </ul>
        <h4>Why I want to learn it</h4>
        <p>{tech.why}</p>
      </div>
    </motion.div>
  );
}
