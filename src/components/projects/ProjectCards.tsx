import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { projects, projectImages, youTubeId, type Project } from '../../data/projects';
import { useIsTouch, useReducedMotion } from '../../lib/hooks';
import { useNav } from '../../lib/navigation';
import { hrefFor } from '../../lib/router';
import { Icon } from '../ui/Icon';
import { ProjectArt } from './ProjectArt';
import { VideoPreview } from './VideoPreview';

/** Wait this long on a card before the video starts, so passing the cursor over it loads nothing. */
const PREVIEW_DELAY_MS = 350;

/**
 * A project's picture. At rest: animated artwork of the project. On hover
 * (or, on touch screens, once the card is in view): the real photo, then the
 * project's video plays as a muted preview on top of it, as on YouTube.
 * Image sources are tried in turn, so a card never shows a broken image.
 */
function ProjectMedia({ project, engaged }: { project: Project; engaged: boolean }) {
  const sources = projectImages(project);
  const [i, setI] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const failed = i >= sources.length;
  const still = useReducedMotion();
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!engaged || still) {
      setActive(false);
      return;
    }
    const t = window.setTimeout(() => setActive(true), PREVIEW_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [engaged, still]);

  const cls = ['pcard-media', loaded && 'is-loaded', engaged && 'is-engaged', project.verticalVideo && 'is-portrait'].filter(Boolean).join(' ');

  return (
    <div className={cls}>
      <ProjectArt project={project} />
      <div className="pcard-shot">
        {!failed && (
          <img
            key={sources[i]}
            src={sources[i]}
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
        <VideoPreview id={youTubeId(project.video)} title={project.short} start={project.previewStart} active={active} />
      </div>
      <span className="pcard-hint" aria-hidden="true">
        <Icon name="play" size={12} />
        {still ? 'Photo on hover' : 'Preview on hover'}
      </span>
    </div>
  );
}

function ProjectCard({ project: p }: { project: Project }) {
  const { navigate } = useNav();
  const touch = useIsTouch();
  const card = useRef<HTMLElement>(null);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [inView, setInView] = useState(false);

  // Touch screens cannot hover: play the preview while the card is mostly on screen.
  useEffect(() => {
    const el = card.current;
    if (!touch || !el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.75), { threshold: [0, 0.75, 1] });
    io.observe(el);
    return () => {
      io.disconnect();
      setInView(false);
    };
  }, [touch]);

  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(p.route, { origin: { x: e.clientX, y: e.clientY }, color: p.color });
  };

  return (
    <article
      ref={card}
      className="pcard"
      style={{ '--c': p.color } as CSSProperties}
      onPointerEnter={(e) => e.pointerType !== 'touch' && setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
    >
      <ProjectMedia project={p} engaged={hover || focus || inView} />
      <div className="pcard-body">
        <span className="pcard-num">{p.number}</span>
        <h3 className="pcard-title">
          {/* The link's ::after covers the whole card, so the entire card stays clickable. */}
          <a href={hrefFor(p.route)} className="pcard-link" onClick={open}>
            {p.title}
          </a>
        </h3>
        <span className="pcard-text">{p.summary}</span>
        <span className="pcard-tags">
          {p.tech.slice(0, 3).map((t) => (
            <span key={t}>{t}</span>
          ))}
        </span>
        <span className="pcard-go" aria-hidden="true">
          Open project <Icon name="arrowRight" size={15} />
        </span>
      </div>
    </article>
  );
}

/** Title, description, image and video preview for every project, on the Projects page. */
export function ProjectCards() {
  return (
    <ul className="pcards" role="list">
      {projects.map((p) => (
        <li key={p.id} data-reveal>
          <ProjectCard project={p} />
        </li>
      ))}
    </ul>
  );
}
