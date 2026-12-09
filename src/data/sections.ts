import type { Route } from '../lib/router';

export type OrbitKind = 'sphere' | 'crystal' | 'constellation' | 'stack' | 'ring';

export interface UniverseSection {
  route: Route;
  title: string;
  preview: string;
  color: string;
  kind: OrbitKind;
}

/** The five orbiting objects of the Digital Universe, in orbit order. */
export const universeSections: UniverseSection[] = [
  {
    route: 'about',
    title: 'About Me',
    preview: 'Who I am, what I study and why I chose Information Technology.',
    color: '#7fb6ff',
    kind: 'sphere',
  },
  {
    route: 'projects',
    title: 'My Projects',
    preview: 'Three SITE 1101 projects: logic gates, Hour of Code and an EV3 robot.',
    color: '#5aa9ff',
    kind: 'crystal',
  },
  {
    route: 'interests',
    title: 'My Interests',
    preview: 'AI, machine learning, cloud and DevOps — plus books and languages.',
    color: '#a395ff',
    kind: 'constellation',
  },
  {
    route: 'career',
    title: 'Career Goals',
    preview: 'Where I’m heading: Cloud Engineering and DevOps.',
    color: '#45d3e6',
    kind: 'stack',
  },
  {
    route: 'contact',
    title: 'Contact',
    preview: 'Send me an email about cloud, AI or technology.',
    color: '#d6dbea',
    kind: 'ring',
  },
];

export const navLinks: { route: Route; label: string }[] = [
  { route: 'about', label: 'About' },
  { route: 'projects', label: 'Projects' },
  { route: 'interests', label: 'Interests' },
  { route: 'career', label: 'Career' },
  { route: 'mission', label: 'Mission' },
  { route: 'contact', label: 'Contact' },
];
