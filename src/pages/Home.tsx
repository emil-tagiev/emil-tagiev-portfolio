import { useLayoutEffect, useRef, type MouseEvent } from 'react';
import { profile } from '../data/profile';
import { interests } from '../data/interests';
import { projects } from '../data/projects';
import { careerFocus } from '../data/career';
import { useScrollFx } from '../lib/useScrollFx';
import { useNav } from '../lib/navigation';
import { hrefFor } from '../lib/router';
import { handoff } from '../lib/handoff';
import { gsap } from '../lib/smooth';
import { prefersReducedMotion, usePointerLight } from '../lib/hooks';
import { Badge, Caption, Crosses, RouteLink } from '../components/ui/primitives';
import { RevealText } from '../components/ui/RevealText';
import { Icon, type IconName } from '../components/ui/Icon';
import { Portrait } from '../components/home/Portrait';
import { DigitalUniverse } from '../components/universe/DigitalUniverse';
import { InterestGlyph } from '../components/interests/InterestGlyph';
import { Terminal } from '../components/demos/Terminal';
import { LogicGates } from '../components/demos/LogicGates';
import { DitherBand } from '../components/fx/DitherBand';
import { Starburst } from '../components/fx/Starburst';
import { Marquee } from '../components/ui/Marquee';
import { Accordion } from '../components/ui/Accordion';

function Hero() {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero]', { y: 26, autoAlpha: 0, filter: 'blur(8px)', duration: 1.1, ease: 'expo.out', stagger: 0.09, delay: 0.45, clearProps: 'filter' });
      gsap.from('.hero-glow', { opacity: 0, scale: 0.85, duration: 2.2, ease: 'power2.out' });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} className="sec hero" aria-labelledby="hero-title">
      <div className="hero-glow" aria-hidden="true" />
      <div className="hero-grid">
        <div className="hero-copy">
          <div data-hero>
            <Badge live>{profile.status}</Badge>
          </div>
          <RevealText as="h1" id="hero-title" immediate delay={0.15} segs={['Hello, I’m', { br: true }, { accent: 'Emil Tagiev.' }]} />
          <p className="hero-role" data-hero>
            Information Technology Student at ADA University.
          </p>
          <p className="lead" data-hero>
            Exploring the intersection of technology, artificial intelligence, and cloud infrastructure.
          </p>
          <nav className="hero-nav" aria-label="Start exploring" data-hero>
            <RouteLink route="about" variant="primary" warp color="#3b8cff" icon="arrowRight">
              About Me
            </RouteLink>
            <RouteLink route="projects" variant="glass" warp color="#8f7dff" icon="arrowRight">
              My Projects
            </RouteLink>
          </nav>
          <dl className="hero-meta" data-hero>
            <div>
              <dt>University</dt>
              <dd>{profile.university}</dd>
            </div>
            <div>
              <dt>Major</dt>
              <dd>{profile.major}</dd>
            </div>
            <div>
              <dt>Course</dt>
              <dd>{profile.course}</dd>
            </div>
          </dl>
        </div>
        <Portrait />
      </div>
    </section>
  );
}

function InterestStrip() {
  const { navigate } = useNav();
  const light = usePointerLight<HTMLDivElement>();
  const open = (id: (typeof interests)[number]['id']) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    handoff.interest = id;
    navigate('interests', { origin: { x: e.clientX, y: e.clientY }, color: '#a395ff' });
  };
  return (
    <section className="sec strip" aria-labelledby="strip-title">
      <div className="strip-lead">
        <p id="strip-title" data-reveal>
          What I’m curious about, <span className="grad-text">on screen</span> and off it
        </p>
      </div>
      <div ref={light} className="strip-grid lit">
        {interests.map((it) => (
          <a key={it.id} href={hrefFor('interests')} onClick={open(it.id)} className="strip-cell glyph-host matrix" data-reveal>
            <InterestGlyph id={it.id} />
            <span>{it.title}</span>
          </a>
        ))}
      </div>
      <Crosses />
    </section>
  );
}

function Statement() {
  return (
    <section className="sec statement" aria-labelledby="statement-title">
      <div className="pad center stack">
        <div data-reveal>
          <Badge icon="compass">Focus</Badge>
        </div>
        <RevealText as="h2" id="statement-title" segs={['Learning how technology', { br: true }, 'works ', { accent: 'behind the scenes' }]} />
        <p className="lead" data-reveal>
          I enjoy exploring how software, hardware, networks and digital infrastructure interact — and how technology can solve real-world problems and make complex processes more efficient.
        </p>
      </div>
      <Crosses />
    </section>
  );
}

const flow: { icon: IconName; who: string; tag: string; text: string }[] = [
  { icon: 'cpu', who: 'hardware', tag: 'Project 1 of 3', text: 'Logic gates from transistors' },
  { icon: 'users', who: 'people', tag: 'Project 2 of 3', text: 'Hour of Code for 30 students' },
  { icon: 'robot', who: 'software', tag: 'Project 3 of 3', text: 'EV3 robot in JavaScript' },
];

function ProjectsFeature() {
  const { navigate } = useNav();
  return (
    <section className="sec" aria-labelledby="pf-title">
      <div className="split">
        <div className="split-aside">
          <div className="split-aside-inner">
            <RevealText as="h3" id="pf-title" segs={['Three projects,', { br: true }, 'built by hand']} />
            <p className="muted" data-reveal>
              In SITE 1101 I worked on transistor circuits, a coding event for school students and an autonomous robot — each one tested and documented on video.
            </p>
            <div data-reveal>
              <RouteLink route="projects" variant="ghost" warp color="#5aa9ff">
                Explore projects
              </RouteLink>
            </div>
          </div>
        </div>
        <div className="split-main">
          <div className="panel">
            <div className="panel-stage" data-reveal>
              <Terminal
                title="~/site-1101"
                lines={[
                  { kind: 'cmd', text: 'ls projects' },
                  { kind: 'out', text: '01-logic-gates   02-hour-of-code   03-ev3-line-follower' },
                  { kind: 'cmd', text: 'cat 01-logic-gates/parts.txt' },
                  { kind: 'out', text: 'transistors, resistors, pushbuttons, LEDs, breadboard' },
                  { kind: 'cmd', text: 'cat 02-hour-of-code/event.txt' },
                  { kind: 'out', text: 'School No. 60 — 30 students — Microsoft MakeCode' },
                  { kind: 'cmd', text: 'cat 03-ev3-line-follower/stack.txt' },
                  { kind: 'out', text: 'LEGO Mindstorms EV3 — JavaScript — MakeCode' },
                  { kind: 'ok', text: '3 projects documented on YouTube' },
                ]}
              />
            </div>
            <Caption icon="terminal" kicker="SITE 1101 at a glance">
              Every project was built, tested and recorded as a step-by-step video.
            </Caption>
          </div>
          <div className="panel">
            <div className="panel-stage" data-reveal>
              <LogicGates compact />
            </div>
            <Caption icon="gate" kicker="Try Project 01">
              Flip the inputs to see how NOT, AND and OR respond — the behaviour we built on a breadboard with transistors, pushbuttons and LEDs.
            </Caption>
          </div>
          <div className="panel">
            <div className="panel-stage">
              <ol className="flow" role="list">
                {flow.map((f, i) => (
                  <li key={f.who} className="flow-step" data-reveal style={{ marginLeft: `${i * 12}%` }}>
                    <a
                      href={hrefFor(projects[i].route)}
                      className="flow-card"
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey) return;
                        e.preventDefault();
                        navigate(projects[i].route, { origin: { x: e.clientX, y: e.clientY }, color: projects[i].color });
                      }}
                    >
                      <span className="flow-top">
                        <Icon name={f.icon} size={16} />
                        <b>{f.who}@site-1101</b>
                        <span className="flow-tag">{f.tag}</span>
                      </span>
                      <span className="flow-text">
                        {f.text}
                        <Icon name="arrowRight" size={14} />
                      </span>
                    </a>
                    {i < flow.length - 1 && (
                      <svg className="flow-link" viewBox="0 0 60 48" aria-hidden="true">
                        <path d="M6 2v18a8 8 0 0 0 8 8h32a8 8 0 0 1 8 8v8" />
                        <circle cx="6" cy="3" r="3.5" />
                      </svg>
                    )}
                  </li>
                ))}
              </ol>
            </div>
            <Caption icon="layers" kicker="Hardware, people, software">
              Three projects that each looked at technology from a different side.
            </Caption>
          </div>
        </div>
      </div>
      <Crosses />
    </section>
  );
}

function CareerFeature() {
  return (
    <section className="sec" aria-labelledby="cf-title">
      <DitherBand />
      <div className="split">
        <div className="split-aside">
          <div className="split-aside-inner">
            <RevealText as="h3" id="cf-title" segs={['Heading toward', { br: true }, 'cloud and DevOps']} />
            <p className="muted" data-reveal>
              My long-term goal is to become a Cloud Engineer and develop expertise in DevOps Engineering. I’m a student exploring these technologies one step at a time.
            </p>
            <div data-reveal>
              <RouteLink route="career" variant="ghost" warp color="#45d3e6">
                See career goals
              </RouteLink>
            </div>
          </div>
        </div>
        <div className="split-main">
          <div className="panel">
            <div className="panel-stage" data-reveal>
              <Starburst />
            </div>
            <Caption icon="sparkle" kicker="Technologies I’m learning">
              AWS, Azure and Google Cloud. Docker and Kubernetes. Terraform, CI/CD and infrastructure as code.
            </Caption>
          </div>
          <div className="panel">
            <div className="panel-stage" data-reveal>
              <div className="palette">
                <div className="palette-input">
                  <span className="palette-pill">
                    <Icon name="loader" size={14} className="spin" /> Learning
                  </span>
                  <span className="palette-q">What does a cloud engineer need to understand?</span>
                </div>
                <ul role="list">
                  {careerFocus.map((f) => (
                    <li key={f}>
                      <Icon name="chevronRight" size={14} />
                      <span>{f}</span>
                      <span className="palette-state">exploring</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <Caption icon="target" kicker="What I want to understand">
              Cloud infrastructure, automation and the practices that keep systems reliable and scalable.
            </Caption>
          </div>
        </div>
      </div>
      <Crosses />
    </section>
  );
}

const questions: { q: string; tag: string }[][] = [
  [
    { q: 'How does a neural network learn from examples?', tag: 'Machine learning' },
    { q: 'What happens between a git push and a live website?', tag: 'DevOps' },
    { q: 'How do cloud services scale when traffic suddenly grows?', tag: 'Cloud' },
    { q: 'How can servers and networks be described as code?', tag: 'Infrastructure as code' },
    { q: 'How do containers keep applications isolated?', tag: 'Docker' },
  ],
  [
    { q: 'How does a transistor become a logic gate?', tag: 'Hardware' },
    { q: 'How do you stop a robot from over-correcting?', tag: 'Robotics' },
    { q: 'What keeps a system running when parts of it fail?', tag: 'Reliability' },
    { q: 'How do you know whether a model is any good?', tag: 'AI' },
    { q: 'How does data travel between data centres?', tag: 'Networks' },
  ],
];

function Curiosity() {
  return (
    <section className="sec curiosity" aria-labelledby="cur-title">
      <div className="pad center stack">
        <div data-reveal>
          <Badge icon="sparkle">Curiosity</Badge>
        </div>
        <RevealText as="h2" id="cur-title" segs={['Questions that', { br: true }, 'keep me ', { accent: 'learning' }]} />
        <p className="lead" data-reveal>
          A few of the things I want to understand better as I study.
        </p>
      </div>
      <div className="q-rows">
        {questions.map((row, r) => (
          <Marquee key={r} reverse={r === 1} duration={r === 1 ? 70 : 60}>
            {row.map((item) => (
              <article key={item.q} className="q-card">
                <p>{item.q}</p>
                <span className="q-tag">{item.tag}</span>
              </article>
            ))}
          </Marquee>
        ))}
      </div>
      <Crosses />
    </section>
  );
}

function Faq() {
  return (
    <section className="sec" aria-labelledby="faq-title">
      <div className="split faq">
        <div className="split-aside">
          <div className="split-aside-inner">
            <RevealText as="h3" id="faq-title" segs={['Quick', { br: true }, 'answers']} />
            <p className="muted" data-reveal>
              The short version of who I am and what I’m working on. Anything else — just ask.
            </p>
          </div>
        </div>
        <div className="faq-main" data-reveal>
          <Accordion
            items={[
              { q: 'What are you studying?', a: `Information Technology at ${profile.university}. This portfolio is part of my ${profile.course} course.` },
              {
                q: 'What are you focusing on right now?',
                a: 'Cloud Engineering and DevOps. I’m exploring cloud infrastructure, automation, infrastructure as code, Docker and Kubernetes, and CI/CD pipelines — as a student, step by step.',
              },
              {
                q: 'Which projects have you built?',
                a: 'Three SITE 1101 projects: logic gates built from transistors, an Hour of Code event for 30 students at School No. 60, and a LEGO Mindstorms EV3 robot that follows a line on its own.',
              },
              { q: 'What do you enjoy outside technology?', a: 'Reading books and learning foreign languages.' },
              { q: 'How can I contact you?', a: `Email me at ${profile.email}, or use the contact section below.` },
            ]}
          />
        </div>
      </div>
      <Crosses />
    </section>
  );
}

export default function Home() {
  const root = useRef<HTMLDivElement>(null);
  useScrollFx(root);
  return (
    <div ref={root} className="page home">
      <Hero />
      <DigitalUniverse />
      <InterestStrip />
      <Statement />
      <ProjectsFeature />
      <CareerFeature />
      <Curiosity />
      <Faq />
    </div>
  );
}
