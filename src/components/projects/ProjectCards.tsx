import { useState, type CSSProperties, type MouseEvent } from 'react';
import { projects, projectImages, type Project } from '../../data/projects';
import { useNav } from '../../lib/navigation';
import { hrefFor } from '../../lib/router';
import { Icon } from '../ui/Icon';
import { ProjectArt } from './ProjectArt';

/**
 * A project's picture: animated artwork of the project, with the real photo
 * (or a still from its video) shown on hover, darkened to sit in the design.
 * On touch screens the photo is a small inset instead. Image sources are
 * tried in turn, so a card never shows a broken image.
 */
function ProjectImage({ project }: { project: Project }) {
  const sources = projectImages(project);
  const [i, setI] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const failed = i >= sources.length;

  return (
    <span className={`pcard-media${loaded ? ' is-loaded' : ''}`}>
      <ProjectArt project={project} />
      {loaded && (
        <span className="pcard-hint" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
            <circle cx="12" cy="13" r="3.5" />
          </svg>
          Photo on hover
        </span>
      )}
      {!failed && (
        <img
          key={sources[i]}
          src={sources[i]}
          className="pcard-photo"
          alt={`Photo from the ${project.short} project`}
          width={1280}
          height={720}
          loading="lazy"
          decoding="async"
          onLoad={(e) => {
            // YouTube answers a missing size with a tiny grey placeholder
            if (e.currentTarget.naturalWidth < 200) setI((n) => n + 1);
            else setLoaded(true);
          }}
          onError={() => setI((n) => n + 1)}
        />
      )}
    </span>
  );
}

/** Title, description and image for every project, on the Projects page. */
export function ProjectCards() {
  const { navigate } = useNav();
  const open = (p: Project) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(p.route, { origin: { x: e.clientX, y: e.clientY }, color: p.color });
  };

  return (
    <ul className="pcards" role="list">
      {projects.map((p) => (
        <li key={p.id} data-reveal>
          <a href={hrefFor(p.route)} className="pcard" style={{ '--c': p.color } as CSSProperties} onClick={open(p)}>
            <ProjectImage project={p} />
            <span className="pcard-body">
              <span className="pcard-num">{p.number}</span>
              <h3 className="pcard-title">{p.title}</h3>
              <span className="pcard-text">{p.summary}</span>
              <span className="pcard-tags">
                {p.tech.slice(0, 3).map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </span>
              <span className="pcard-go">
                Open project <Icon name="arrowRight" size={15} />
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
