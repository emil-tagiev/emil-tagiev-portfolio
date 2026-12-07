import type { MouseEvent } from 'react';
import { useNav } from '../../lib/navigation';
import { hrefFor, type Route } from '../../lib/router';
import { profile } from '../../data/profile';
import { projects } from '../../data/projects';
import { LogoMark } from './Logo';
import { Badge, Crosses } from '../ui/primitives';
import { RevealText } from '../ui/RevealText';
import { EmailAction } from '../ui/EmailAction';

/** The teal-glow call-to-action band from the reference video. */
export function ContactCTA() {
  return (
    <section className="sec cta" aria-labelledby="cta-title">
      <div className="cta-glow" aria-hidden="true" />
      <div className="pad center stack">
        <Badge icon="mail">Contact</Badge>
        <RevealText as="h2" id="cta-title" segs={['Let’s talk about cloud,', { br: true }, 'AI and technology.']} />
        <p className="lead" data-reveal>
          Questions about my projects, ideas to explore, or advice for a student heading into cloud engineering — I’d be glad to hear from you.
        </p>
        <div data-reveal>
          <EmailAction />
        </div>
      </div>
      <Crosses />
    </section>
  );
}

export function Footer() {
  const { navigate } = useNav();
  const go = (r: Route) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    navigate(r);
  };
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-grid">
        <div className="footer-col footer-brand">
          <a href={hrefFor('home')} onClick={go('home')} className="brand">
            <LogoMark />
            <span>{profile.name}</span>
          </a>
          <p className="muted">
            {profile.role}
            <br />
            {profile.university}
          </p>
          <div className="seals" aria-label="Course details">
            <span className="seal">
              <small>ADA</small>
              <b>Univ.</b>
            </span>
            <span className="seal">
              <small>SITE</small>
              <b>1101</b>
            </span>
            <span className="seal">
              <small>Major</small>
              <b>IT</b>
            </span>
          </div>
        </div>
        <nav className="footer-col" aria-label="Footer">
          <h4>Navigate</h4>
          <ul role="list">
            {(
              [
                ['home', 'Home'],
                ['about', 'About Me'],
                ['projects', 'My Projects'],
                ['interests', 'My Interests'],
                ['career', 'Career Goals'],
                ['contact', 'Contact'],
              ] as [Route, string][]
            ).map(([r, label]) => (
              <li key={r}>
                <a href={hrefFor(r)} onClick={go(r)}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="footer-col">
          <h4>Projects</h4>
          <ul role="list">
            {projects.map((p) => (
              <li key={p.id}>
                <a href={hrefFor(p.route)} onClick={go(p.route)}>
                  {p.short}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="footer-col">
          <h4>Contact</h4>
          <ul role="list">
            <li>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </li>
            <li>
              <a href={`mailto:${profile.personalEmail}`}>{profile.personalEmail}</a>
            </li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <span>
          © {year} {profile.name}
        </span>
        <span>
          {profile.course} project, {profile.university}
        </span>
      </div>
    </footer>
  );
}
