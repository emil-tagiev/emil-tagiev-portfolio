/**
 * Content for the Cosmic Probe mini-game (#mission).
 *
 * Every personal statement here comes from the rest of the site
 * (profile, projects, about, interests, career). Jokes are generic tech
 * humour and quotes are well-known, attributed lines.
 * Edit the text freely; the game reads it at start-up.
 */

export type FragmentKind = 'skill' | 'fact' | 'joke' | 'quote';

export interface Fragment {
  id: string;
  kind: FragmentKind;
  title: string;
  text: string;
  /** Who said it (quotes only). */
  by?: string;
}

export const fragmentKinds: Record<FragmentKind, { label: string; color: string }> = {
  skill: { label: 'Skill', color: '#3cc6ff' },
  fact: { label: 'Personal fact', color: '#d6dbea' },
  joke: { label: 'Joke', color: '#7fb6ff' },
  quote: { label: 'Quote', color: '#a395ff' },
};

export const fragments: Fragment[] = [
  {
    id: 'logic',
    kind: 'skill',
    title: 'Digital logic',
    text: 'Built NOT, AND and OR gates from transistors, resistors, pushbuttons and LEDs on a breadboard (Project 01).',
  },
  {
    id: 'js',
    kind: 'skill',
    title: 'JavaScript',
    text: 'Programmed a LEGO Mindstorms EV3 robot in JavaScript with Microsoft MakeCode, with comments explaining the code (Project 03).',
  },
  {
    id: 'teaching',
    kind: 'skill',
    title: 'Teaching and teamwork',
    text: 'Helped run an Hour of Code event that guided 30 students at School No. 60 through their first programming activities (Project 02).',
  },
  {
    id: 'testing',
    kind: 'skill',
    title: 'Testing and iterating',
    text: 'Ran several test sessions in the MakerSpace, on two different line surfaces, to make the robot’s movement smoother and more accurate.',
  },
  {
    id: 'ada',
    kind: 'fact',
    title: 'Student at ADA University',
    text: 'I study Information Technology at ADA University. This whole website, game included, is part of my SITE 1101 course.',
  },
  {
    id: 'offscreen',
    kind: 'fact',
    title: 'Off-screen',
    text: 'Outside of technology I enjoy reading books and learning foreign languages.',
  },
  {
    id: 'destination',
    kind: 'fact',
    title: 'Destination',
    text: 'My goal is to become a Cloud Engineer and develop expertise in DevOps Engineering.',
  },
  {
    id: 'why-it',
    kind: 'fact',
    title: 'Why IT?',
    text: 'I want to understand how technology works behind the scenes: how software, hardware, networks and infrastructure work together.',
  },
  {
    id: 'binary',
    kind: 'joke',
    title: 'Binary',
    text: 'There are 10 kinds of people: those who understand binary and those who don’t. My logic gates from Project 01 are firmly in the first group.',
  },
  {
    id: 'udp',
    kind: 'joke',
    title: 'Networking',
    text: 'I’d tell you a joke about UDP, but you might not get it.',
  },
  {
    id: 'cloud',
    kind: 'joke',
    title: 'The cloud',
    text: '“The cloud is just someone else’s computer.” Which is exactly why I want to learn how that computer works.',
  },
  {
    id: 'torvalds',
    kind: 'quote',
    title: 'On code',
    text: 'Talk is cheap. Show me the code.',
    by: 'Linus Torvalds',
  },
  {
    id: 'vogels',
    kind: 'quote',
    title: 'On reliability',
    text: 'Everything fails, all the time.',
    by: 'Werner Vogels, Amazon CTO',
  },
  {
    id: 'clarke',
    kind: 'quote',
    title: 'On technology',
    text: 'Any sufficiently advanced technology is indistinguishable from magic.',
    by: 'Arthur C. Clarke',
  },
];

/** How many fragments unlock the return to the Sun. */
export const FRAGMENTS_REQUIRED = 8;

/** Labels written on the bug-asteroids. */
export const bugNames = [
  '404',
  'NaN',
  'undefined',
  'null',
  'off-by-one',
  'segfault',
  'race condition',
  'memory leak',
  'infinite loop',
  'typo',
  'merge conflict',
  'timeout',
];

export interface DebriefSection {
  id: string;
  title: string;
  kicker: string;
  items: string[];
}

/** The secret section unlocked at the end of the mission. */
export const debrief: DebriefSection[] = [
  {
    id: 'studying',
    kicker: 'Right now',
    title: 'What I’m currently studying',
    items: [
      'Information Technology at ADA University. This portfolio is my SITE 1101 project.',
      'Cloud computing: how compute, storage and networking services fit together, starting with AWS.',
      'The fundamentals of AI and machine learning: how models are trained, how neural networks learn and how results are evaluated.',
    ],
  },
  {
    id: 'goals',
    kicker: 'Next on my learning path',
    title: 'My near-term goals',
    items: [
      'Get hands-on with containers: Docker and Kubernetes.',
      'Learn to describe infrastructure as code, for example with Terraform.',
      'Understand CI/CD pipelines, the automation that catches problems early and makes releases routine.',
    ],
  },
  {
    id: 'hidden',
    kicker: 'Hidden project',
    title: 'Cosmic Probe',
    items: [
      'The mission you just flew is a small game built for this portfolio with React, TypeScript and the Canvas 2D API.',
      'Under the hood: a fixed-step physics loop, keyboard and swipe controls, circle collision detection, a camera that follows the probe and a radar.',
      'Everything is drawn in code. There are no images or game engines, just shapes, gradients and a bit of maths.',
    ],
  },
];
