import { useRef, useState } from 'react';
import { useScrollFx } from '../lib/useScrollFx';
import { scrollToElement } from '../lib/smooth';
import { Badge, Crosses } from '../components/ui/primitives';
import { RevealText } from '../components/ui/RevealText';
import { Icon, type IconName } from '../components/ui/Icon';
import { CosmicProbe } from '../components/mission/CosmicProbe';
import { Debrief } from '../components/mission/Debrief';
import { useUnlocked } from '../game/store';
import { fragmentCount, fragmentsRequired } from '../game/world';

const howTo: { icon: IconName; title: string; text: string; keys?: string[] }[] = [
  {
    icon: 'compass',
    title: 'Fly',
    text: 'Use W A S D or the arrow keys. On a phone or tablet, drag anywhere on the map to steer, or swipe for a quick push. Esc pauses.',
    keys: ['W', 'A', 'S', 'D'],
  },
  {
    icon: 'target',
    title: 'Scan and collect',
    text: `Stay close to each project planet until its scan completes, then open the project if you like. Collect at least ${fragmentsRequired} of the ${fragmentCount} glowing data fragments: skills, facts, jokes and quotes.`,
  },
  {
    icon: 'code',
    title: 'Avoid the bugs',
    text: 'Bug-asteroids glitch the probe and cost 25% hull. Four hits and it reboots at the Sun, but your progress is kept. When everything is done, fly home to the Sun.',
  },
];

export default function Mission() {
  const root = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLElement>(null);
  const unlocked = useUnlocked();
  const [replay, setReplay] = useState(0);
  useScrollFx(root);

  const openFile = () => {
    scrollToElement(fileRef.current);
    setReplay((n) => n + 1);
  };

  return (
    <div ref={root} className="page mission">
      <section className="sec page-hero mission-hero" aria-labelledby="mission-title">
        <div className="hero-glow soft violet" aria-hidden="true" />
        <div className="pad center stack">
          <Badge icon="rocket">Gamified About page</Badge>
          <RevealText as="h1" id="mission-title" immediate segs={['Cosmic ', { accent: 'Probe' }]} />
          <p className="lead" data-reveal>
            My About page as a game. Launch a probe from the Sun, scan my three project planets, collect data fragments about my skills and interests,
            and steer around the bugs. Finish the mission to unlock a classified file: what I’m studying now, my near-term goals and a hidden project.
          </p>
        </div>
      </section>

      <section className="sec probe-sec" aria-label="Cosmic Probe game">
        <div className="probe-wrap">
          <CosmicProbe onDecrypt={openFile} />
        </div>
        <Crosses />
      </section>

      <section className="sec" aria-labelledby="howto-title">
        <h2 id="howto-title" className="sr-only">
          How to play
        </h2>
        <div className="howto">
          {howTo.map((h) => (
            <article key={h.title} className="howto-cell" data-reveal>
              <span className="howto-icon">
                <Icon name={h.icon} size={20} />
              </span>
              <h3 className="h-small">{h.title}</h3>
              <p className="muted">{h.text}</p>
            </article>
          ))}
        </div>
        <Crosses />
      </section>

      <section ref={fileRef} className="sec file-sec" aria-labelledby="file-title">
        <div className="hero-glow soft violet" aria-hidden="true" />
        <div className="pad-s center stack">
          <div data-reveal>
            <Badge icon={unlocked ? 'unlock' : 'lock'}>{unlocked ? 'File decrypted' : 'Classified'}</Badge>
          </div>
          <RevealText as="h2" id="file-title" segs={unlocked ? ['Mission ', { accent: 'debrief' }] : ['Locked ', { accent: 'file' }]} key={String(unlocked)} />
          <p className="lead" data-reveal>
            {unlocked
              ? 'What I’m studying right now, what comes next, and the hidden project you just played.'
              : 'Complete the Cosmic Probe mission to decrypt this file.'}
          </p>
        </div>
        <Debrief replay={replay} />
        <Crosses />
      </section>
    </div>
  );
}
