/**
 * A tiny hash router. Hash routes (#about, #projects…) work on any static
 * host without server rewrites, and keep the site a single bundle.
 */
export const routes = [
  'home',
  'about',
  'projects',
  'project-01',
  'project-02',
  'project-03',
  'interests',
  'career',
  'mission',
  'contact',
] as const;

export type Route = (typeof routes)[number];

export function parseHash(hash = window.location.hash): Route {
  const name = hash.replace(/^#/, '') as Route;
  return (routes as readonly string[]).includes(name) ? name : 'home';
}

export function hrefFor(route: Route): string {
  return route === 'home' ? '#home' : `#${route}`;
}

export const routeTitles: Record<Route, string> = {
  home: 'Emil Tagiev — Portfolio',
  about: 'About Me — Emil Tagiev',
  projects: 'My Projects — Emil Tagiev',
  'project-01': 'Digital Logic Gates — Emil Tagiev',
  'project-02': 'Hour of Code — Emil Tagiev',
  'project-03': 'EV3 Line-Following Robot — Emil Tagiev',
  interests: 'My Interests — Emil Tagiev',
  career: 'Career Goals — Emil Tagiev',
  mission: 'Cosmic Probe — Emil Tagiev',
  contact: 'Contact — Emil Tagiev',
};
