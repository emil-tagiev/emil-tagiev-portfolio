import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { interests, type InterestId } from '../data/interests';
import { useScrollFx } from '../lib/useScrollFx';
import { handoff } from '../lib/handoff';
import { usePointerLight } from '../lib/hooks';
import { scrollToElement } from '../lib/smooth';
import { Badge, Crosses, RouteLink } from '../components/ui/primitives';
import { RevealText } from '../components/ui/RevealText';
import { InterestGlyph } from '../components/interests/InterestGlyph';

const TECH: InterestId[] = ['ai', 'ml', 'cloud', 'aws', 'devops', 'technology'];

export default function Interests() {
  const root = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const light = usePointerLight<HTMLDivElement>();
  const [active, setActive] = useState<InterestId>(() => handoff.interest ?? 'ai');
  useScrollFx(root);

  useEffect(() => {
    if (handoff.interest) {
      handoff.interest = null;
      const t = window.setTimeout(() => scrollToElement(document.getElementById('interest-grid'), -120), 700);
      return () => window.clearTimeout(t);
    }
  }, []);

  const item = interests.find((i) => i.id === active)!;

  return (
    <div ref={root} className="page interests">
      <section className="sec page-hero" aria-labelledby="int-title">
        <div className="hero-glow soft violet" aria-hidden="true" />
        <div className="pad center stack">
          <Badge icon="sparkle">My interests</Badge>
          <RevealText as="h1" id="int-title" immediate segs={['What keeps me', { br: true }, { accent: 'curious' }]} />
          <p className="lead" data-reveal>
            Six of these live in technology, two away from it. Select any of them to read why it matters to me.
          </p>
        </div>
        <Crosses />
      </section>

      <section className="sec" aria-label="Interests">
        <div id="interest-grid" ref={light} className="igrid lit">
          {interests.map((it) => (
            <button
              key={it.id}
              type="button"
              className={`icell glyph-host matrix${active === it.id ? ' is-active' : ''}`}
              aria-pressed={active === it.id}
              aria-controls="interest-detail"
              onClick={() => {
                setActive(it.id);
                if (window.innerWidth < 760) window.setTimeout(() => scrollToElement(detailRef.current, -100), 60);
              }}
              data-reveal
            >
              <span className="icell-group">{TECH.includes(it.id) ? 'Technology' : 'Beyond the screen'}</span>
              <InterestGlyph id={it.id} />
              <span className="icell-title">{it.title}</span>
              <span className="icell-short">{it.short}</span>
            </button>
          ))}
        </div>
        <div ref={detailRef} id="interest-detail" className="idetail" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div
              key={item.id}
              className="idetail-inner"
              initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="idetail-glyph">
                <InterestGlyph id={item.id} />
              </div>
              <div className="stack-s">
                <h2 className="h-small">{item.title}</h2>
                <p className="lead">{item.detail}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
        <Crosses />
      </section>

      <section className="sec" aria-labelledby="int-next">
        <div className="pad center stack">
          <RevealText as="h2" id="int-next" segs={['Where these ', { accent: 'lead' }]} />
          <p className="lead" data-reveal>
            AI, cloud and DevOps come together in the direction I’m working toward.
          </p>
          <div className="btn-row" data-reveal>
            <RouteLink route="career" variant="primary" warp color="#45d3e6" icon="arrowRight">
              Career goals
            </RouteLink>
            <RouteLink route="about" variant="glass" warp color="#7fb6ff">
              About me
            </RouteLink>
          </div>
        </div>
        <Crosses />
      </section>
    </div>
  );
}
