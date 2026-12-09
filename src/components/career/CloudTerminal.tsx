import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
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

/** Delay before the next step of the typing animation, in ms. */
function delay(line: Line, typing: boolean) {
  if (typing) return 22 + Math.random() * 34;
  if (line.kind === 'cmd') return 260; // short pause after Enter
  if (line.kind === 'head') return 150;
  if (line.kind === 'gap') return 40;
  return 85;
}

/**
 * A terminal window that "runs" `cloud-info <tech>` and prints what the
 * technology is, what it is used for and why Emil wants to learn it.
 *
 * Every line is laid out from the start and only revealed as it is typed,
 * so the window keeps one height and its connector never jumps. Screen
 * readers get the full text at once from a visually hidden copy. Clicking
 * inside the window skips the animation.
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
  const [step, setStep] = useState(() => (prefersReducedMotion() ? lines.length : 0));
  const [chars, setChars] = useState(0);
  const root = useRef<HTMLDivElement | null>(null);
  const done = step >= lines.length;

  // Typing loop: the command types character by character, then output lines appear.
  useEffect(() => {
    if (done) return;
    const line = lines[step];
    const typing = line.kind === 'cmd' && chars < line.text.length;
    const t = window.setTimeout(() => {
      if (typing) setChars((c) => c + 1);
      else {
        setStep((s) => s + 1);
        setChars(0);
      }
    }, delay(line, typing));
    return () => window.clearTimeout(t);
  }, [step, chars, done, lines]);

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
          className="term-screen"
          aria-hidden="true"
          data-lenis-prevent
          onClick={() => {
            if (!done) setStep(lines.length);
          }}
        >
          {lines.map((l, i) => {
            const pending = i > step || (i === step && l.kind !== 'cmd');
            const typingNow = i === step && l.kind === 'cmd';
            return (
              <div key={i} className={`term-row k-${l.kind}${pending ? ' is-pending' : ''}`}>
                {l.kind === 'cmd' && <span className="term-ps">{PROMPT}</span>}
                {l.kind === 'item' && <span className="term-bullet">›</span>}
                {typingNow ? (
                  <span>
                    {l.text.slice(0, chars)}
                    <span className="term-caret" />
                    <span className="term-ghost">{l.text.slice(chars)}</span>
                  </span>
                ) : (
                  <span>{l.text || ' '}</span>
                )}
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
