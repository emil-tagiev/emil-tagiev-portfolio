export interface NeuralNode {
  id: string;
  label: string;
  /** Layer index in the network drawing (0 = input side). */
  layer: number;
  text: string;
}

/** Nodes of the About Me neural network. */
export const neuralNodes: NeuralNode[] = [
  {
    id: 'education',
    label: 'My Education',
    layer: 0,
    text: 'I study Information Technology at ADA University. In SITE 1101 I worked on hands-on projects — from building logic gates out of transistors to programming an autonomous robot.',
  },
  {
    id: 'technology',
    label: 'Technology',
    layer: 0,
    text: 'I’ve always been interested in computers and modern technology — not only what they show on screen, but how hardware, software and networks work together underneath.',
  },
  {
    id: 'reading',
    label: 'Reading',
    layer: 0,
    text: 'Outside of technology I enjoy reading books. It keeps me curious and gives me space to think.',
  },
  {
    id: 'programming',
    label: 'Programming',
    layer: 1,
    text: 'Programming is how ideas become working systems. In SITE 1101 I used JavaScript in Microsoft MakeCode to program a LEGO Mindstorms EV3 robot.',
  },
  {
    id: 'languages',
    label: 'Languages',
    layer: 1,
    text: 'I enjoy learning foreign languages — a different kind of system, with its own rules and patterns to practise.',
  },
  {
    id: 'ai',
    label: 'Artificial Intelligence',
    layer: 2,
    text: 'I’m fascinated by how systems can recognise patterns, make decisions and assist people, and I’m learning the fundamentals behind them.',
  },
  {
    id: 'ml',
    label: 'Machine Learning',
    layer: 2,
    text: 'Machine learning and neural networks let computers learn from data instead of fixed rules. I’m exploring how models are trained and evaluated.',
  },
];

/** Connections between nodes (directed from left to right in the drawing). */
export const neuralEdges: [string, string][] = [
  ['education', 'programming'],
  ['education', 'languages'],
  ['technology', 'programming'],
  ['technology', 'languages'],
  ['reading', 'languages'],
  ['reading', 'programming'],
  ['programming', 'ai'],
  ['programming', 'ml'],
  ['languages', 'ai'],
  ['languages', 'ml'],
  ['technology', 'ai'],
  ['education', 'ml'],
];

export const whyIT = [
  'I chose Information Technology because I want to understand how technology works behind the scenes.',
  'I enjoy exploring how software, hardware, networks, and digital infrastructure interact.',
  'I’m particularly interested in how technology can solve real-world problems and make complex processes more efficient.',
];

export const stackLayers = [
  { name: 'Software', note: 'Applications and the code people interact with' },
  { name: 'Operating systems', note: 'Where software meets the machine' },
  { name: 'Hardware', note: 'Processors, memory — and transistors, like in Project 01' },
  { name: 'Networks', note: 'How data moves between machines' },
  { name: 'Digital infrastructure', note: 'Data centres and the cloud that run it all' },
];
