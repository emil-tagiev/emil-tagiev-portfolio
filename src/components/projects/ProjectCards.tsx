import { useState, type CSSProperties, type MouseEvent } from 'react';
import { projects, projectImages, type Project } from '../../data/projects';
import { useNav } from '../../lib/navigation';
import { hrefFor } from '../../lib/router';
import { Icon, type IconName } from '../ui/Icon';

const ICON: Record<Project['id'], IconName> = { '01': 'gate', '02': 'users', '03': 'robot' };

/**
 * A project's picture. Tries each source in turn (photo, then video stills)
 * and falls back to a designed placeholder in the project's colour, so a
 * card never shows a broken image.
 */
function ProjectImage({ project }: { project: Project }) {
  const sources = projectImages(project);
  const [i, setI] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const failed = i >= sources.length;

  return (
    <span className={`pcard-media${loaded ? ' is-loaded' : ''}`}>
      <span className="pcard-art" aria-hidden="true">
        <Icon name={ICON[project.id]} size={34} />
      </span>
      {!failed && (
        <img
          key={sources[i]}
          src={sources[i]}
          alt={`Still from the ${project.short} project`}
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
