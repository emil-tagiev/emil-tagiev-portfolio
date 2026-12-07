import { useRef } from 'react';
import { profile } from '../data/profile';
import { careerFocus } from '../data/career';
import { useScrollFx } from '../lib/useScrollFx';
import { Badge, Caption, Crosses, RouteLink } from '../components/ui/primitives';
import { RevealText } from '../components/ui/RevealText';
import { CloudInfra } from '../components/career/CloudInfra';
import { Pipeline } from '../components/career/Pipeline';
import { Icon } from '../components/ui/Icon';

export default function Career() {
  const root = useRef<HTMLDivElement>(null);
  useScrollFx(root);
  return (
    <div ref={root} className="page career">
      <section className="sec page-hero" aria-labelledby="career-title">
        <div className="hero-glow soft teal" aria-hidden="true" />
        <div className="pad center stack">
          <Badge live>{profile.status}</Badge>
          <RevealText as="h1" id="career-title" immediate segs={['Becoming a', { br: true }, { accent: 'Cloud Engineer' }]} />
          <p className="lead" data-reveal>
            My long-term ambition is to become a Cloud Engineer and develop expertise in DevOps Engineering. I’m at the start of that path, learning the technologies below one at a time.
          </p>
        </div>
      </section>

      <section className="sec infra-sec" aria-labelledby="infra-title">
        <h2 id="infra-title" className="sr-only">
          Cloud infrastructure I want to learn
        </h2>
        <div className="u-panel-wrap" data-reveal>
          <div className="infra-panel-frame">
            <div className="u-hud" aria-hidden="true">
              <span className="u-hud-title">
                <Icon name="cloud" size={16} /> Cloud infrastructure map
              </span>
              <span className="u-hud-hint">Hover a component to see what it is. Select it to see why it interests me.</span>
            </div>
            <CloudInfra />
          </div>
        </div>
        <Crosses />
      </section>

      <section className="sec" aria-labelledby="focus-title">
        <div className="split">
          <div className="split-aside">
            <div className="split-aside-inner">
              <RevealText as="h3" id="focus-title" segs={['What I want', { br: true }, 'to learn']} />
              <ul className="focus-list" role="list">
                {careerFocus.map((f) => (
                  <li key={f} data-reveal>
                    <span className="focus-dot" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="split-main">
            <div className="panel">
              <div className="panel-stage" data-reveal>
                <Pipeline />
              </div>
              <Caption icon="infinity" kicker="The DevOps loop">
                Code is built, tested, deployed and monitored automatically on every change. Understanding and automating this loop is where I want to grow.
              </Caption>
            </div>
            <div className="panel panel-short">
              <blockquote className="challenge" data-reveal>
                <span className="challenge-k">
                  <Icon name="compass" size={16} /> Where I am today
                </span>
                <p>I’m an IT student exploring these tools — not an experienced engineer yet. This page is my map of what to learn, not a list of skills I claim.</p>
              </blockquote>
            </div>
          </div>
        </div>
        <Crosses />
      </section>

      <section className="sec" aria-labelledby="career-next">
        <div className="pad center stack">
          <RevealText as="h2" id="career-next" segs={['See where it ', { accent: 'started' }]} />
          <p className="lead" data-reveal>
            My SITE 1101 projects took me from transistors to robots — the first steps toward understanding systems end to end.
          </p>
          <div className="btn-row" data-reveal>
            <RouteLink route="projects" variant="primary" warp color="#5aa9ff" icon="arrowRight">
              My projects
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
