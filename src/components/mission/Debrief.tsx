import { useEffect, useState, type CSSProperties } from 'react';
import { debrief } from '../../data/mission';
import { missionMemory, useUnlocked } from '../../game/store';
import { prefersReducedMotion } from '../../lib/hooks';
import { Icon } from '../ui/Icon';

const GLYPHS = '01<>/{}[]#$%*+=ABCDEF';

/** Types text in from random glyphs, like a file being decrypted. */
function Decrypt({ text, play, delay }: { text: string; play: boolean; delay: number }) {
  const [out, setOut] = useState(() => (play ? text.replace(/\S/g, '·') : text));
  useEffect(() => {
    if (!play || prefersReducedMotion()) {
      setOut(text);
      return;
    }
    let raf = 0;
    const start = performance.now() + delay;
    const dur = 900 + text.length * 9;
    const tick = (now: number) => {
      const p = Math.max(0, (now - start) / dur);
      const shown = Math.floor(Math.min(1, p) * text.length);
      let s = text.slice(0, shown);
      for (let i = shown; i < text.length; i++) s += text[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      setOut(s);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [play, text, delay]);
  return (
    <>
      <span aria-hidden="true">{out}</span>
      <span className="sr-only">{text}</span>
    </>
  );
}

/** The secret section: locked until the Cosmic Probe mission is complete. */
export function Debrief({ replay }: { replay: number }) {
  const unlocked = useUnlocked();
  const [play, setPlay] = useState(false);

  useEffect(() => {
    if (unlocked && (missionMemory.decryptPending || replay > 0)) {
      missionMemory.decryptPending = false;
      setPlay(true);
    }
  }, [unlocked, replay]);

  return (
    <div className={`debrief${unlocked ? ' is-open' : ' is-locked'}`}>
      {debrief.map((sec, i) => (
        <article key={sec.id} className="debrief-card" data-reveal style={{ '--i': i } as CSSProperties}>
          <p className="debrief-k">
            <span>{String(i + 1).padStart(2, '0')}</span> {sec.kicker}
          </p>
          <h3>{sec.title}</h3>
          {unlocked ? (
            <ul role="list">
              {sec.items.map((item, j) => (
                <li key={`${replay}-${j}`}>
                  <Decrypt text={item} play={play} delay={i * 260 + j * 140} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="debrief-redacted" aria-label="Locked. Complete the Cosmic Probe mission to read this.">
              {sec.items.map((item, j) => (
                <span key={j} className="redact" style={{ width: `${Math.min(100, 46 + item.length / 2.2)}%` }} />
              ))}
              <p className="debrief-lock">
                <Icon name="lock" size={14} /> Classified
              </p>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
