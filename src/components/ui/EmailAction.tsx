import { useState, type MutableRefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from './Icon';
import { MailMenu } from './MailMenu';
import { profile } from '../../data/profile';
import { useMagnetic } from '../../lib/hooks';

/**
 * Animated email call-to-action. Hovering opens the envelope and slides a
 * letter out; the label rolls over to the address. Clicking opens a small
 * menu — Mail app, Gmail or Outlook — because a bare mailto: link does
 * nothing on computers without a mail app set up. A copy button sits beside it.
 */
export function EmailAction({ address = profile.email, size = 'l' }: { address?: string; size?: 'm' | 'l' }) {
  const [copied, setCopied] = useState(false);
  const magnetic = useMagnetic<HTMLButtonElement>(0.22);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
    } catch {
      // Fallback for browsers that block the async clipboard API.
      const ta = document.createElement('textarea');
      ta.value = address;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        /* ignore */
      }
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className={`email-action email-${size}`}>
      <MailMenu address={address}>
        {({ ref, ...trigger }, open) => (
          <button
            type="button"
            {...trigger}
            ref={(el) => {
              ref(el);
              (magnetic as MutableRefObject<HTMLButtonElement | null>).current = el;
            }}
            className={`email-btn${open ? ' is-open' : ''}`}
            aria-label={`Email ${profile.name} at ${address}: choose Mail, Gmail or Outlook`}
          >
            <span className="env" aria-hidden="true">
              <svg viewBox="0 0 40 30" width="34" height="26">
                <rect className="env-letter" x="8" y="6" width="24" height="18" rx="2" />
                <path className="env-lines" d="M12 12h16M12 16h11" />
                <path className="env-back" d="M3 6h34v21H3z" />
                <path className="env-front" d="M3 27 17.5 15.5M37 27 22.5 15.5" />
                <path className="env-flap" d="M3 6l17 13L37 6" />
              </svg>
            </span>
            <span className="email-roll">
              <span className="email-roll-a">Email me</span>
              <span className="email-roll-b">{address}</span>
            </span>
            <Icon name="chevronDown" size={18} className="email-arrow" />
          </button>
        )}
      </MailMenu>
      <button type="button" className="copy-btn" onClick={copy} aria-label={`Copy ${address}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={copied ? 'done' : 'copy'}
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -10, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="copy-inner"
          >
            <Icon name={copied ? 'check' : 'copy'} size={17} />
            {copied ? 'Copied' : 'Copy address'}
          </motion.span>
        </AnimatePresence>
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Email address copied to clipboard' : ''}
      </span>
    </div>
  );
}
