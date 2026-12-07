import { useRef } from 'react';
import { profile } from '../data/profile';
import { useScrollFx } from '../lib/useScrollFx';
import { Badge, Crosses, RouteLink } from '../components/ui/primitives';
import { RevealText } from '../components/ui/RevealText';
import { EmailAction } from '../components/ui/EmailAction';
import { Icon } from '../components/ui/Icon';

export default function Contact() {
  const root = useRef<HTMLDivElement>(null);
  useScrollFx(root);
  return (
    <div ref={root} className="page contact">
      <section className="sec cta contact-hero" aria-labelledby="contact-title">
        <div className="cta-glow" aria-hidden="true" />
        <div className="pad center stack">
          <Badge live>Open to conversations</Badge>
          <RevealText as="h1" id="contact-title" immediate segs={['Let’s ', { accent: 'connect.' }]} />
          <p className="lead" data-reveal>
            Whether it’s about my projects, cloud and DevOps, AI, or advice for a student starting out — I’d be glad to hear from you.
          </p>
          <div data-reveal>
            <EmailAction />
          </div>
        </div>
        <Crosses />
      </section>

      <section className="sec contact-cards" aria-label="Contact details">
        <div className="ccard" data-reveal>
          <span className="ccard-k">
            <Icon name="graduation" size={16} /> University email
          </span>
          <a href={`mailto:${profile.email}`} className="ccard-v">
            {profile.email}
          </a>
          <EmailAction address={profile.email} size="m" />
        </div>
        <div className="ccard" data-reveal>
          <span className="ccard-k">
            <Icon name="mail" size={16} /> Personal email
          </span>
          <a href={`mailto:${profile.personalEmail}`} className="ccard-v">
            {profile.personalEmail}
          </a>
          <EmailAction address={profile.personalEmail} size="m" />
        </div>
        <div className="ccard" data-reveal>
          <span className="ccard-k">
            <Icon name="pin" size={16} /> Studying at
          </span>
          <span className="ccard-v">{profile.university}</span>
          <span className="muted">
            {profile.role}, {profile.course}
          </span>
        </div>
        <Crosses />
      </section>

      <section className="sec" aria-labelledby="contact-more">
        <div className="pad-s center stack">
          <h2 id="contact-more" className="h-small" data-reveal>
            Before you write, have a look around
          </h2>
          <div className="btn-row" data-reveal>
            <RouteLink route="about" variant="ghost" warp color="#7fb6ff">
              About me
            </RouteLink>
            <RouteLink route="projects" variant="ghost" warp color="#5aa9ff">
              Projects
            </RouteLink>
            <RouteLink route="career" variant="ghost" warp color="#45d3e6">
              Career goals
            </RouteLink>
          </div>
        </div>
        <Crosses />
      </section>
    </div>
  );
}
