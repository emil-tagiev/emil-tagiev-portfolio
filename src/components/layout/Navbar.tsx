import { useEffect, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNav } from '../../lib/navigation';
import { hrefFor, type Route } from '../../lib/router';
import { navLinks } from '../../data/sections';
import { profile } from '../../data/profile';
import { LogoMark } from './Logo';
import { Icon } from '../ui/Icon';
import { useMagnetic } from '../../lib/hooks';
import { stopScroll } from '../../lib/smooth';

const sectionOf = (route: Route): Route => (route.startsWith('project-') ? 'projects' : route);

export function Navbar() {
  const { route, navigate } = useNav();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const cta = useMagnetic<HTMLAnchorElement>(0.25);
  const active = sectionOf(route);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [route]);

  useEffect(() => {
    stopScroll(open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (r: Route, warp = false) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    setOpen(false);
    navigate(r, warp ? { origin: { x: e.clientX, y: e.clientY }, color: '#3b8cff' } : undefined);
  };

  return (
    <header className={`nav${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <div className="nav-inner">
        <a href={hrefFor('home')} className="brand" onClick={go('home')} aria-label="Emil Tagiev — home">
          <LogoMark />
          <span>{profile.name}</span>
        </a>

        <nav aria-label="Primary" className="nav-main">
          <ul className="nav-links" role="list">
            {navLinks.map((l) => (
              <li key={l.route}>
                <a
                  href={hrefFor(l.route)}
                  onClick={go(l.route)}
                  className={active === l.route ? 'is-active' : undefined}
                  aria-current={active === l.route ? 'page' : undefined}
                >
                  {active === l.route && <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                  <span>{l.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="nav-end">
          <a ref={cta} href={hrefFor('contact')} onClick={go('contact', true)} className="btn btn-primary nav-cta">
            <span className="btn-label">Get in touch</span>
          </a>
          <button
            type="button"
            className="nav-burger"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? 'close' : 'menu'} size={22} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="nav-sheet"
            initial={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
            animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
            exit={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <ul role="list">
              {[{ route: 'home' as Route, label: 'Home' }, ...navLinks].map((l, i) => (
                <motion.li
                  key={l.route}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 + i * 0.05, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  <a href={hrefFor(l.route)} onClick={go(l.route)} className={active === l.route ? 'is-active' : undefined}>
                    {l.label}
                    <Icon name="arrowRight" size={22} />
                  </a>
                </motion.li>
              ))}
            </ul>
            <p className="nav-sheet-foot">
              <span className="live-dot" aria-hidden="true" /> {profile.status}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
