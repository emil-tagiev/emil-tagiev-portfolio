import { profile } from '../../data/profile';
import { MailMenu } from './MailMenu';

/** An email address shown as text; clicking it offers Mail, Gmail or Outlook. */
export function MailLink({ address = profile.email, className = '' }: { address?: string; className?: string }) {
  return (
    <MailMenu address={address} align="start">
      {(trigger, open) => (
        <button
          type="button"
          {...trigger}
          className={`mail-link${open ? ' is-open' : ''} ${className}`.trim()}
          aria-label={`Email ${address}: choose Mail, Gmail or Outlook`}
        >
          {address}
        </button>
      )}
    </MailMenu>
  );
}
