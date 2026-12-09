import { useRef } from 'react';
import { useScrollFx } from '../lib/useScrollFx';
import { Badge, Crosses, RouteLink } from '../components/ui/primitives';
import { RevealText } from '../components/ui/RevealText';
import { ProjectGalaxy } from '../components/galaxy/ProjectGalaxy';
import { ProjectCards } from '../components/projects/ProjectCards';
import { profile } from '../data/profile';

export default function Projects() {
  const root = useRef<HTMLDivElement>(null);
  useScrollFx(root);
  return (
    <div ref={root} className="page projects">
      <section className="sec page-hero" aria-labelledby="projects-title">
        <div className="hero-glow soft violet" aria-hidden="true" />
        <div className="pad center stack">
          <Badge icon="sparkle">My projects</Badge>
          <RevealText as="h1" id="projects-title" immediate segs={['Three projects from', { br: true }, { accent: profile.course }]} />
          <p className="lead" data-reveal>
            Each object in this galaxy is one university project. Select one to fly in — or pick from the list below the galaxy.
          </p>
        </div>
      </section>
      <section className="sec galaxy-sec" aria-label="Project galaxy">
        <ProjectGalaxy />
        <Crosses />
      </section>
      <section className="sec" aria-labelledby="overview-title">
        <div className="pad-s center stack">
          <div data-reveal>
            <Badge icon="layers">Overview</Badge>
          </div>
          <RevealText as="h2" id="overview-title" segs={['All three ', { accent: 'projects' }]} />
          <p className="lead" data-reveal>
            What each project was, with a still from its video. Open one for the full description, the video and an interactive demo.
          </p>
        </div>
        <div className="pcards-wrap">
          <ProjectCards />
        </div>
        <Crosses />
      </section>
      <section className="sec" aria-labelledby="probe-teaser">
        <div className="pad-s center stack">
          <h2 id="probe-teaser" className="h-small" data-reveal>
            Prefer to explore by flying?
          </h2>
          <p className="muted" data-reveal>
            Pilot a small probe through these three projects in the Cosmic Probe mission.
          </p>
          <div data-reveal>
            <RouteLink route="mission" variant="glass" warp color="#8b7cff" icon="arrowRight">
              Launch the mission
            </RouteLink>
          </div>
        </div>
        <Crosses />
      </section>
    </div>
  );
}
