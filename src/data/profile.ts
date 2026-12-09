/**
 * Single source of truth for personal details.
 * Everything here was provided by Emil — do not add achievements or
 * experience that are not listed below.
 */
export const profile = {
  name: 'Emil Tagiev',
  firstName: 'Emil',
  role: 'Information Technology Student',
  university: 'ADA University',
  major: 'Information Technology',
  course: 'SITE 1101',
  /** University address — the primary contact. */
  email: 'etagiev28257@ada.edu.az',
  /** GitHub account, and the repository that holds this website's source code. */
  github: {
    user: 'emil-tagiev',
    profile: 'https://github.com/emil-tagiev',
    repo: 'https://github.com/emil-tagiev/emil-tagiev.github.io',
  },
  status: 'Currently exploring Cloud Engineering & DevOps',
  ambition: 'To become a Cloud Engineer and develop expertise in DevOps Engineering.',
  intro: [
    'Hello, I’m Emil Tagiev.',
    'Information Technology Student at ADA University.',
    'Exploring the intersection of technology, artificial intelligence, and cloud infrastructure.',
  ],
} as const;
