import { useRef } from 'react';
import { useScrollFx } from '../lib/useScrollFx';
import { Badge, Crosses } from '../components/ui/primitives';
import { RevealText } from '../components/ui/RevealText';
import { ProjectGalaxy } from '../components/galaxy/ProjectGalaxy';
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
    </div>
  );
}
