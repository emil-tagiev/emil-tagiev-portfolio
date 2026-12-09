import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from './Icon';
import { mailClients, type MailClientId } from '../../lib/mail';
import { prefersReducedMotion } from '../../lib/hooks';

/** Props a trigger element must spread so the menu can open from it. */
export interface MailTriggerProps {
  ref: (el: HTMLButtonElement | null) => void;
  id: string;
  'aria-haspopup': 'menu';
  'aria-expanded': boolean;
  'aria-controls': string;
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
}

const MARK: Record<MailClientId, ReactNode> = {
  mail: <Icon name="mail" size={17} />,
  gmail: <span className="mail-mono">G</span>,
  outlook: <span className="mail-mono">O</span>,
};

/**
 * "Write an email" menu: Mail app, Gmail or Outlook on the web.
 *
 * The menu is rendered into <body> with fixed positioning, so it is never
 * clipped by a section that hides its overflow (the glowing contact band
 * does). It opens below the trigger, or above it when there is no room, and
 * follows the trigger while the page scrolls.
 *
 * Keyboard: Enter, Space or ↓ opens it and focuses the first option; ↑ ↓,
 * Home and End move between options; Esc or Tab closes it and returns focus.
 */
export function MailMenu({
  address,
  align = 'center',
  children,
}: {
  address?: string;
  align?: 'center' | 'start';
  children: (trigger: MailTriggerProps, open: boolean) => ReactNode;
}) {
  const uid = useId();
  const triggerId = `mail-trigger${uid}`;
  const menuId = `mail-menu${uid}`;
  const clients = mailClients(address);

  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<'down' | 'up'>('down');
  const [active, setActive] = useState(-1);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const shell = useRef<HTMLDivElement | null>(null);
  const items = useRef<(HTMLAnchorElement | null)[]>([]);
  const focusOnOpen = useRef<'first' | 'last' | null>(null);
  const reduced = prefersReducedMotion();

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    setActive(-1);
    if (refocus) trigger.current?.focus();
  }, []);

  const focusItem = (i: number) => {
    const n = clients.length;
    const next = ((i % n) + n) % n;
    setActive(next);
    items.current[next]?.focus();
  };

  // Place the menu next to the trigger: below it, or above when space is short.
  const place = useCallback((chooseSide: boolean) => {
    const t = trigger.current;
    const m = shell.current;
    if (!t || !m) return;
    const r = t.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const mw = m.offsetWidth;
    const mh = m.offsetHeight;
    const gap = 10;
    let s = side;
    if (chooseSide) {
      const below = vh - r.bottom - gap;
      s = below < mh + 16 && r.top - gap > below ? 'up' : 'down';
      if (s !== side) setSide(s);
    }
    let left = align === 'center' ? r.left + r.width / 2 - mw / 2 : r.left;
    left = Math.max(12, Math.min(left, vw - mw - 12));
    const top = s === 'up' ? r.top - gap - mh : r.bottom + gap;
    m.style.left = `${Math.round(left)}px`;
    m.style.top = `${Math.round(top)}px`;
    m.style.setProperty('--origin-x', `${Math.round(r.left + r.width / 2 - left)}px`);
  }, [align, side]);

  useLayoutEffect(() => {
    if (!open) return;
    place(true);
    if (focusOnOpen.current) {
      focusItem(focusOnOpen.current === 'first' ? 0 : clients.length - 1);
      focusOnOpen.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Follow the trigger on scroll / resize; close on a click outside.
  useEffect(() => {
    if (!open) return;
    let raf = 0;
    const follow = () => {
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        place(false);
      });
    };
    const outside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (shell.current?.contains(target) || trigger.current?.contains(target)) return;
      close(false);
    };
    window.addEventListener('scroll', follow, { passive: true });
    window.addEventListener('resize', follow);
    document.addEventListener('pointerdown', outside);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', follow);
      window.removeEventListener('resize', follow);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open, place, close]);

  // Guess the side before the first frame so the entrance moves the right way;
  // the layout effect then measures the real menu and corrects it if needed.
  const openMenu = () => {
    const r = trigger.current?.getBoundingClientRect();
    if (r) setSide(window.innerHeight - r.bottom < 260 && r.top > window.innerHeight - r.bottom ? 'up' : 'down');
    setOpen(true);
  };

  const triggerProps: MailTriggerProps = {
    ref: (el) => {
      trigger.current = el;
    },
    id: triggerId,
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': menuId,
    onClick: (e) => {
      // detail === 0 → the click came from Enter or Space, so move focus into the menu
      if (!open && e.detail === 0) focusOnOpen.current = 'first';
      if (open) close(false);
      else openMenu();
    },
    onKeyDown: (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (open) focusItem(e.key === 'ArrowDown' ? 0 : clients.length - 1);
        else {
          focusOnOpen.current = e.key === 'ArrowDown' ? 'first' : 'last';
          openMenu();
        }
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        close(true);
      }
    },
  };

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = items.current.findIndex((el) => el === document.activeElement);
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        focusItem(i + 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        focusItem(i - 1);
        break;
      case 'Home':
        e.preventDefault();
        focusItem(0);
        break;
      case 'End':
        e.preventDefault();
        focusItem(clients.length - 1);
        break;
      case 'Escape':
      case 'Tab':
        e.preventDefault();
        close(true);
        break;
    }
  };

  const enterY = side === 'up' ? 8 : -8;

  return (
    <>
      {children(triggerProps, open)}
      {createPortal(
        <AnimatePresence>
          {open && (
            <div ref={shell} className={`mail-menu is-${side}`}>
              <motion.div
                id={menuId}
                role="menu"
                aria-label="Choose how to write an email"
                className="mail-menu-panel"
                onKeyDown={onMenuKey}
                onPointerLeave={() => setActive(-1)}
                initial={{ opacity: 0, y: enterY, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: enterY / 2, scale: 0.97 }}
                transition={{ duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="mail-menu-head" aria-hidden="true">
                  Write with
                </p>
                {clients.map((c, i) => (
                  <motion.a
                    key={c.id}
                    ref={(el: HTMLAnchorElement | null) => {
                      items.current[i] = el;
                    }}
                    role="menuitem"
                    tabIndex={-1}
                    href={c.href}
                    className={`mail-menu-item mail-${c.id}`}
                    {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    aria-label={`${c.label}: ${c.note}${c.external ? ' (opens in a new tab)' : ''}`}
                    onPointerEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={() => close(false)}
                    initial={{ opacity: 0, y: reduced ? 0 : 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.04 + i * 0.045 }}
                  >
                    {active === i && (
                      <motion.span
                        layoutId={`mail-hl${uid}`}
                        className="mail-menu-hl"
                        transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                      />
                    )}
                    <span className="mail-menu-ic" aria-hidden="true">
                      {MARK[c.id]}
                    </span>
                    <span className="mail-menu-txt">
                      <b>{c.label}</b>
                      <small>{c.note}</small>
                    </span>
                    <Icon name={c.external ? 'arrowUpRight' : 'chevronRight'} size={16} className="mail-menu-go" />
                  </motion.a>
                ))}
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
