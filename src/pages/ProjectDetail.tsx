import { useRef, type CSSProperties } from 'react';
import { projects, type Project } from '../data/projects';
import { useScrollFx } from '../lib/useScrollFx';
import { Badge, Caption, Chips, Crosses, RouteLink } from '../components/ui/primitives';
import { RevealText } from '../components/ui/RevealText';
import { YouTube } from '../components/ui/YouTube';
import { LogicGates } from '../components/demos/LogicGates';
import { Classroom } from '../components/demos/Classroom';
import { LineFollower } from '../components/demos/LineFollower';
import { Icon, type IconName } from '../components/ui/Icon';
import { DitherBand } from '../components/fx/DitherBand';

const demo: Record<Project['id'], { el: JSX.Element; icon: IconName; kicker: string; text: string }> = {
  '01': {
    el: <LogicGates />,
    icon: 'gate',
    kicker: 'Interactive logic',
    text: 'Toggle inputs A and B. The outputs follow the same rules our breadboard circuits demonstrated with pushbuttons and LEDs; the truth table highlights the current case.',
  },
  '02': {
    el: <Classroom />,
    icon: 'users',
    kicker: 'The event in one view',
    text: 'Thirty students, one hour of programming fundamentals in Microsoft MakeCode, and a certificate for every participant.',
  },
  '03': {
    el: <LineFollower />,
    icon: 'robot',
    kicker: 'Why smooth movement is hard',
    text: 'Switch between steering strategies. Hard on/off corrections make a robot shake along the line; proportional steering follows it smoothly. This simulation illustrates the problem — it is not our EV3 program.',
  },
};

export default function ProjectDetail({ project }: { project: Project }) {
  const root = useRef<HTMLDivElement>(null);
  useScrollFx(root, [project.id]);
  const index = projects.findIndex((p) => p.id === project.id);
  const next = projects[(index + 1) % projects.length];
  const prev = projects[(index + projects.length - 1) % projects.length];
  const d = demo[project.id];

  return (
    <div ref={root} className="page project" style={{ '--pc': project.color } as CSSProperties}>
      <section className="sec page-hero project-hero" aria-labelledby="p-title">
        <div className="hero-glow soft project-glow" aria-hidden="true" />
        <div className="project-crumbs">
          <RouteLink route="projects" variant="ghost" icon="arrowLeft" className="back-link">
            All projects
          </RouteLink>
          <span className="faint">
            {index + 1} / {projects.length}
          </span>
        </div>
        <div className="pad center stack">
          <Badge icon="sparkle">{project.number}</Badge>
          <RevealText as="h1" id="p-title" immediate segs={[project.title]} className="project-title" />
          <p className="lead" data-reveal>
            {project.summary}
          </p>
          <div data-reveal>
            <Chips items={project.tech} />
          </div>
        </div>
        <Crosses />
      </section>

      <section className="sec facts" aria-label="Key facts">
        {project.facts.map((f) => (
          <div key={f.label} className="fact matrix" data-reveal>
            <span className="fact-v">{f.value}</span>
            <span className="fact-l">{f.label}</span>
          </div>
        ))}
        <Crosses />
      </section>

      <section className="sec" aria-labelledby="video-title">
        <div className="pad-s video-sec">
          <h2 id="video-title" className="sr-only">
            Video demonstration
          </h2>
          <div data-reveal>
            <YouTube
              video={project.video}
              title={`${project.number}: ${project.short}`}
              color={project.color}
              placeholderNote={project.videoIsPlaceholder ? 'Placeholder link — the robot video will replace it.' : undefined}
            />
          </div>
        </div>
        <Crosses />
      </section>

      <section className="sec" aria-labelledby="story-title">
        <div className="split">
          <div className="split-aside">
            <div className="split-aside-inner">
              <RevealText as="h3" id="story-title" segs={['About the', { br: true }, 'project']} />
              {project.description.map((t) => (
                <p key={t} className="muted" data-reveal>
                  {t}
                </p>
              ))}
            </div>
          </div>
          <div className="split-main">
            <div className="panel">
              <div className="panel-stage" data-reveal>
                {d.el}
              </div>
              <Caption icon={d.icon} kicker={d.kicker}>
                {d.text}
              </Caption>
            </div>
            {project.challenge && (
              <div className="panel panel-short">
                <blockquote className="challenge" data-reveal>
                  <span className="challenge-k">
                    <Icon name="target" size={16} /> The main challenge
                  </span>
                  <p>{project.challenge}</p>
                </blockquote>
              </div>
            )}
          </div>
        </div>
        <Crosses />
      </section>

      <section className="sec" aria-labelledby="tech-title">
        <DitherBand height={40} />
        <div className="pad-s stack">
          <h2 id="tech-title" className="h-small" data-reveal>
            Technologies and tools
          </h2>
          <ul className="tech-grid" role="list">
            {project.tech.map((t) => (
              <li key={t} className="tech-cell matrix" data-reveal>
                <Icon name="check" size={16} />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <Crosses />
      </section>

      <section className="sec next-band" aria-label="More projects">
        <div className="next-grid">
          <RouteLink route={prev.route} variant="ghost" icon="arrowLeft" className="next-prev" warp color={prev.color}>
            {prev.number}: {prev.short}
          </RouteLink>
          <div className="next-main">
            <span className="faint">Next project</span>
            <RouteLink route={next.route} variant="glass" icon="arrowRight" warp color={next.color} className="next-link">
              {next.number}: {next.short}
            </RouteLink>
          </div>
        </div>
        <Crosses />
      </section>
    </div>
  );
}
