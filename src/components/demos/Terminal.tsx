import { useEffect, useRef, useState } from 'react';
import { WindowFrame } from '../ui/primitives';
import { prefersReducedMotion } from '../../lib/hooks';

export interface TermLine {
  text: string;
  kind?: 'cmd' | 'out' | 'ok' | 'dim';
}

/** A terminal window whose lines type themselves out when scrolled into view. */
export function Terminal({ title, lines, speed = 22 }: { title?: string; lines: TermLine[]; speed?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<{ line: number; chars: number }>({ line: 0, chars: 0 });
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown({ line: lines.length, chars: 0 });
      return;
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setStarted(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [lines.length]);

  useEffect(() => {
    if (!started || shown.line >= lines.length) return;
    const current = lines[shown.line];
    const typing = current.kind === 'cmd';
    const t = window.setTimeout(
      () => {
        if (typing && shown.chars < current.text.length) setShown({ line: shown.line, chars: shown.chars + 1 });
        else setShown({ line: shown.line + 1, chars: 0 });
      },
      typing ? (shown.chars < current.text.length ? speed + Math.random() * 40 : 320) : 260,
    );
    return () => window.clearTimeout(t);
  }, [started, shown, lines, speed]);

  return (
    <div ref={ref} className="term-wrap">
      <WindowFrame title={title}>
        <div className="term" aria-label={lines.map((l) => l.text).join('. ')} role="img">
          {lines.map((l, i) => {
            if (i > shown.line) return null;
            const text = i === shown.line ? (l.kind === 'cmd' ? l.text.slice(0, shown.chars) : '') : l.text;
            if (i === shown.line && l.kind !== 'cmd') return null;
            return (
              <div key={i} className={`term-line ${l.kind ?? 'out'}`}>
                {l.kind === 'cmd' && <span className="term-prompt">$</span>}
                {l.kind === 'ok' && <span className="term-ok">✓</span>}
                <span>{text}</span>
                {i === shown.line && <span className="term-caret" />}
              </div>
            );
          })}
          {shown.line >= lines.length && (
            <div className="term-line cmd">
              <span className="term-prompt">$</span>
              <span className="term-caret" />
            </div>
          )}
        </div>
      </WindowFrame>
    </div>
  );
}
