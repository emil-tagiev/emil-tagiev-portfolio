import { profile } from '../data/profile';

/**
 * Ways to start an email to Emil. A plain `mailto:` link only works when the
 * visitor has a mail app set up, so the contact buttons offer three routes:
 * the default mail app, Gmail in the browser, and Outlook on the web. Each one
 * opens a new message with the address and subject already filled in.
 */
export type MailClientId = 'mail' | 'gmail' | 'outlook';

export interface MailClient {
  id: MailClientId;
  label: string;
  note: string;
  href: string;
  /** Web clients open in a new tab; the mail app is handed the mailto: link. */
  external: boolean;
}

export const DEFAULT_SUBJECT = 'Hello Emil';

export function mailClients(address: string = profile.email, subject = DEFAULT_SUBJECT): MailClient[] {
  const to = encodeURIComponent(address);
  const su = encodeURIComponent(subject);
  return [
    {
      id: 'mail',
      label: 'Mail',
      note: 'Your default mail app',
      href: `mailto:${address}?subject=${su}`,
      external: false,
    },
    {
      id: 'gmail',
      label: 'Gmail',
      note: 'Opens in your browser',
      href: `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${su}`,
      external: true,
    },
    {
      id: 'outlook',
      label: 'Outlook',
      note: 'Outlook on the web',
      href: `https://outlook.office.com/mail/deeplink/compose?to=${to}&subject=${su}`,
      external: true,
    },
  ];
}
