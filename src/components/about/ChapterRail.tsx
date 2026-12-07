import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { scrollToElement } from '../../lib/smooth';

export interface Chapter {
  id: string;
  label: string;
}

/**
 * The story guide. A small glowing orb travels to whichever chapter you
 * choose (or the one you scroll into) — the "character" that walks the
 * visitor through Emil's story, in a form that suits the dark, minimal style.
 */
export function ChapterRail({ chapters }: { chapters: Chapter[] }) {
  const [active, setActive] = useState(chapters[0].id);

  useEffect(() => {
    const els = chapters.map((c) => document.getElementById(c.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-35% 0px -55% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [chapters]);

  return (
    <nav className="rail" aria-label="Story chapters">
      <ol role="list">
        {chapters.map((c, i) => (
          <li key={c.id}>
            <button
              type="button"
              className={active === c.id ? 'is-active' : undefined}
              aria-current={active === c.id ? 'step' : undefined}
              onClick={() => {
                setActive(c.id);
                scrollToElement(document.getElementById(c.id), -140);
              }}
            >
              {active === c.id && (
                <motion.span layoutId="rail-orb" className="rail-orb" transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
                  <span className="rail-orb-core" />
                </motion.span>
              )}
              <span className="rail-i">{i + 1}</span>
              <span className="rail-label">{c.label}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
