import type { MouseEvent } from 'react';
import { useNav } from '../../lib/navigation';
import { hrefFor, type Route } from '../../lib/router';
import { profile } from '../../data/profile';
import { projects } from '../../data/projects';
import { LogoMark } from './Logo';
import { Badge, Crosses } from '../ui/primitives';
import { RevealText } from '../ui/RevealText';
import { EmailAction } from '../ui/EmailAction';
import { MailLink } from '../ui/MailLink';
import { Icon } from '../ui/Icon';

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
                ['mission', 'Cosmic Probe'],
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
              <MailLink />
            </li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <span>
          © {year} {profile.name}
        </span>
        <div className="footer-bottom-end">
          <span>
            {profile.course} project, {profile.university}
          </span>
          <a
            className="gh-link"
            href={profile.github.repo}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`GitHub, ${profile.github.user}: source code of this website (opens in a new tab)`}
          >
            <span className="gh-ic" aria-hidden="true">
              <Icon name="branch" size={15} />
            </span>
            <span className="gh-txt">
              <b>GitHub</b>
              <small>@{profile.github.user}</small>
            </span>
            <Icon name="arrowUpRight" size={15} className="gh-go" />
          </a>
        </div>
      </div>
    </footer>
  );
}
