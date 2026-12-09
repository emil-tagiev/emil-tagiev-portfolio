import { useRef } from 'react';
import { profile } from '../data/profile';
import { skillsPractised, whyIT } from '../data/about';
import { careerFocus } from '../data/career';
import { interests } from '../data/interests';
import { useScrollFx } from '../lib/useScrollFx';
import { Badge, Caption, Chips, Crosses, RouteLink, WindowFrame } from '../components/ui/primitives';
import { RevealText } from '../components/ui/RevealText';
import { NeuralNetwork } from '../components/about/NeuralNetwork';
import { ChapterRail } from '../components/about/ChapterRail';
import { StackLayers } from '../components/about/StackLayers';
import { ScaleDemo } from '../components/about/ScaleDemo';
import { ActivityTimeline } from '../components/about/ActivityTimeline';
import { DitherBand } from '../components/fx/DitherBand';

const chapters = [
  { id: 'background', label: 'Background' },
  { id: 'activities', label: 'Activities' },
  { id: 'network', label: 'Neural map' },
  { id: 'why-it', label: 'Why IT' },
  { id: 'direction', label: 'Cloud & DevOps' },
];

function ProfileJson() {
  const rows: [string, string | string[]][] = [
    ['name', profile.name],
    ['university', profile.university],
    ['major', profile.major],
    ['course', profile.course],
    ['interests', ['AI', 'Machine Learning', 'Cloud', 'AWS', 'DevOps']],
    ['offline', ['Reading', 'Languages']],
    ['direction', 'Cloud Engineering + DevOps'],
  ];
  return (
    <WindowFrame title="about.json" className="json-window">
      <pre className="json" aria-label="Profile summary">
        <span className="j-p">{'{'}</span>
        {'\n'}
        {rows.map(([k, v], i) => (
          <span key={k}>
            {'  '}
            <span className="j-k">"{k}"</span>
            <span className="j-p">: </span>
            {Array.isArray(v) ? (
              <>
                <span className="j-p">[</span>
                {v.map((x, j) => (
                  <span key={x}>
                    <span className="j-s">"{x}"</span>
                    {j < v.length - 1 && <span className="j-p">, </span>}
                  </span>
                ))}
                <span className="j-p">]</span>
              </>
            ) : (
              <span className="j-s">"{v}"</span>
            )}
            {i < rows.length - 1 && <span className="j-p">,</span>}
            {'\n'}
          </span>
        ))}
        <span className="j-p">{'}'}</span>
      </pre>
    </WindowFrame>
  );
}

export default function About() {
  const root = useRef<HTMLDivElement>(null);
  useScrollFx(root);
  return (
    <div ref={root} className="page about">
      <section className="sec page-hero" aria-labelledby="about-title">
        <div className="hero-glow soft" aria-hidden="true" />
        <div className="pad center stack">
          <Badge icon="graduation">About me</Badge>
          <RevealText as="h1" id="about-title" immediate segs={['Not here to follow the future, ', { br: true }, 'here to ', { accent: 'shape it.' }]} />
          <p className="lead" data-reveal>
            I’m {profile.name}, an {profile.major} student at {profile.university}. I’m interested in computers, modern technologies, artificial intelligence and machine learning — and in how digital systems actually work.
          </p>
          <div data-reveal>
            <RouteLink route="mission" variant="glass" warp color="#8b7cff" icon="arrowRight">
              Play the game version of this page
            </RouteLink>
          </div>
        </div>
        <Crosses />
      </section>

      <div className="rail-wrap">
        <ChapterRail chapters={chapters} />
      </div>

      <section id="background" className="sec" aria-labelledby="bg-title">
        <div className="split">
          <div className="split-aside">
            <div className="split-aside-inner">
              <RevealText as="h3" id="bg-title" segs={['My background']} />
              <p className="muted" data-reveal>
                I study {profile.major} at {profile.university}. I’ve always been drawn to computers — less to what they show on screen, and more to what happens underneath: how software talks to hardware, how data moves across networks, and how AI and machine learning let systems learn from data.
              </p>
              <p className="muted" data-reveal>
                Away from the keyboard, I read books and learn foreign languages.
              </p>
            </div>
          </div>
          <div className="split-main">
            <div className="panel">
              <div className="panel-stage" data-reveal>
                <ProfileJson />
              </div>
              <Caption icon="code" kicker="In one file">
                Student, curious about AI and machine learning, heading toward cloud engineering and DevOps.
              </Caption>
            </div>
          </div>
        </div>
        <Crosses />
      </section>

      <section id="activities" className="sec" aria-labelledby="act-title">
        <div className="split">
          <div className="split-aside">
            <div className="split-aside-inner">
              <RevealText as="h3" id="act-title" segs={['Activities and', { br: true }, 'qualifications']} />
              <p className="muted" data-reveal>
                I’m an {profile.major} student at {profile.university}. These are the things I have built and organized so far in {profile.course}, Principles of Information Systems.
              </p>
              <p className="muted" data-reveal>
                Skills I practised along the way:
              </p>
              <div data-reveal>
                <Chips items={skillsPractised} />
              </div>
            </div>
          </div>
          <div className="split-main">
            <div className="panel">
              <div className="panel-stage acts-stage" data-reveal>
                <ActivityTimeline />
              </div>
              <Caption icon="graduation" kicker="Qualifications">
                {profile.major} student, {profile.university}. Every skill listed here comes from these projects. I am still learning, not claiming expertise.
              </Caption>
            </div>
          </div>
        </div>
        <Crosses />
      </section>

      <section id="network" className="sec" aria-labelledby="nn-title">
        <div className="pad-s center stack">
          <div data-reveal>
            <Badge icon="network">Neural map</Badge>
          </div>
          <RevealText as="h2" id="nn-title" segs={['How my interests ', { accent: 'connect' }]} />
          <p className="lead" data-reveal>
            Each node is part of my story. Select one to light up its connections and read about it.
          </p>
        </div>
        <div className="nn-wrap" data-reveal>
          <NeuralNetwork />
        </div>
        <Crosses />
      </section>

      <section id="why-it" className="sec" aria-labelledby="whyit-title">
        <DitherBand height={44} />
        <div className="split">
          <div className="split-aside">
            <div className="split-aside-inner">
              <RevealText as="h3" id="whyit-title" segs={['Why I chose', { br: true }, 'Information', { br: true }, 'Technology']} />
              {whyIT.map((t) => (
                <p key={t} className="muted" data-reveal>
                  {t}
                </p>
              ))}
            </div>
          </div>
          <div className="split-main">
            <div className="panel">
              <div className="panel-stage" data-reveal>
                <StackLayers />
              </div>
              <Caption icon="layers" kicker="Behind the scenes">
                Every app sits on layers most people never see. Understanding how they connect is what I find most interesting.
              </Caption>
            </div>
          </div>
        </div>
        <Crosses />
      </section>

      <section id="direction" className="sec" aria-labelledby="dir-title">
        <div className="split">
          <div className="split-aside">
            <div className="split-aside-inner">
              <RevealText as="h3" id="dir-title" segs={['Why Cloud', { br: true }, 'Engineering', { br: true }, 'and DevOps?']} />
              <p className="muted" data-reveal>
                My interest in Cloud Engineering comes from the idea that modern applications and services can operate through scalable cloud infrastructure, rather than depending entirely on physical servers.
              </p>
              <p className="muted" data-reveal>
                I’m a student exploring these technologies and developing my skills step by step.
              </p>
              <div data-reveal>
                <RouteLink route="career" variant="ghost" warp color="#45d3e6">
                  Explore my career goals
                </RouteLink>
              </div>
            </div>
          </div>
          <div className="split-main">
            <div className="panel">
              <div className="panel-stage" data-reveal>
                <ScaleDemo />
              </div>
              <Caption icon="cloud" kicker="The idea behind the cloud">
                Drag the slider. A single server has a fixed limit; cloud infrastructure can add capacity as demand grows.
              </Caption>
            </div>
            <div className="panel panel-short">
              <div className="panel-stage focus-stage" data-reveal>
                <Chips items={careerFocus} />
              </div>
              <Caption icon="target" kicker="What I’m interested in">
                Cloud infrastructure, automation, IaC, the three major cloud platforms, containers, CI/CD and reliable, scalable systems.
              </Caption>
            </div>
          </div>
        </div>
        <Crosses />
      </section>

      <section className="sec" aria-labelledby="ai-title">
        <div className="pad center stack">
          <RevealText as="h2" id="ai-title" segs={['What else I’m ', { accent: 'into' }]} />
          <div data-reveal>
            <Chips items={interests.map((i) => i.title)} />
          </div>
          <div className="btn-row" data-reveal>
            <RouteLink route="interests" variant="glass" warp color="#a395ff">
              See my interests
            </RouteLink>
            <RouteLink route="projects" variant="ghost" warp color="#5aa9ff">
              View projects
            </RouteLink>
          </div>
        </div>
        <Crosses />
      </section>
    </div>
  );
}
