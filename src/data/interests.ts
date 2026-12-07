export type InterestId =
  | 'ai'
  | 'ml'
  | 'cloud'
  | 'aws'
  | 'devops'
  | 'technology'
  | 'reading'
  | 'languages';

export interface Interest {
  id: InterestId;
  title: string;
  short: string;
  detail: string;
}

export const interests: Interest[] = [
  {
    id: 'ai',
    title: 'Artificial Intelligence',
    short: 'Systems that reason, recognise and assist.',
    detail:
      'I’m curious about how software can recognise patterns, make decisions and help people with complex work. Right now I’m focused on understanding the fundamentals behind it.',
  },
  {
    id: 'ml',
    title: 'Machine Learning',
    short: 'Learning from data instead of fixed rules.',
    detail:
      'Machine learning lets a program improve from examples. I’m exploring how models are trained, how neural networks learn, and how results are evaluated.',
  },
  {
    id: 'cloud',
    title: 'Cloud Computing',
    short: 'Services that scale beyond one machine.',
    detail:
      'Modern applications can run on scalable cloud infrastructure instead of depending entirely on physical servers. That idea is the reason I want to become a Cloud Engineer.',
  },
  {
    id: 'aws',
    title: 'AWS',
    short: 'Amazon Web Services and its building blocks.',
    detail:
      'AWS is one of the most widely used cloud platforms, so it’s where I’m starting to learn how compute, storage and networking services fit together.',
  },
  {
    id: 'devops',
    title: 'DevOps',
    short: 'Automation from commit to production.',
    detail:
      'DevOps connects building software with running it: automation, CI/CD pipelines and infrastructure as code. It’s the direction I want to grow in alongside cloud engineering.',
  },
  {
    id: 'technology',
    title: 'Technology',
    short: 'Computers and how digital systems work.',
    detail:
      'I like understanding what happens behind the scenes — how software, hardware, networks and digital infrastructure interact to make everyday technology work.',
  },
  {
    id: 'reading',
    title: 'Reading',
    short: 'Books beyond the screen.',
    detail: 'Outside of technology, I enjoy reading books. It keeps me curious and gives me time to think.',
  },
  {
    id: 'languages',
    title: 'Languages',
    short: 'Learning foreign languages.',
    detail:
      'I enjoy learning foreign languages — a different kind of system, with its own rules, patterns and practice.',
  },
];
