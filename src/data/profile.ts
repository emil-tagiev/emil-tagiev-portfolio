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
  /** Personal address, listed in the contact section of the brief. */
  personalEmail: 'etagiev28257@gmail.com',
  status: 'Currently exploring Cloud Engineering & DevOps',
  ambition: 'To become a Cloud Engineer and develop expertise in DevOps Engineering.',
  intro: [
    'Hello, I’m Emil Tagiev.',
    'Information Technology Student at ADA University.',
    'Exploring the intersection of technology, artificial intelligence, and cloud infrastructure.',
  ],
} as const;

export const mailto = (address: string = profile.email, subject = 'Hello Emil') =>
  `mailto:${address}?subject=${encodeURIComponent(subject)}`;
