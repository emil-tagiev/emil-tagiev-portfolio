import { lazy, Suspense, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { NavigationProvider, useNav } from './lib/navigation';
import { initSmoothScroll, scrollToTop, ScrollTrigger } from './lib/smooth';
import { projectByRoute } from './data/projects';
import type { Route } from './lib/router';
import { Atmosphere } from './components/fx/Atmosphere';
import { WarpOverlay } from './components/fx/WarpOverlay';
import { Navbar } from './components/layout/Navbar';
import { ContactCTA, Footer } from './components/layout/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Interests from './pages/Interests';
import Career from './pages/Career';
import Contact from './pages/Contact';

// The game page loads on demand, so it doesn't slow down the rest of the site.
const Mission = lazy(() => import('./pages/Mission'));

function Page({ route }: { route: Route }) {
  const project = projectByRoute(route);
  if (project) return <ProjectDetail project={project} />;
  switch (route) {
    case 'about':
      return <About />;
    case 'projects':
      return <Projects />;
    case 'interests':
      return <Interests />;
    case 'career':
      return <Career />;
    case 'contact':
      return <Contact />;
    case 'mission':
      return (
        <Suspense fallback={<div className="page" />}>
          <Mission />
        </Suspense>
      );
    default:
      return <Home />;
  }
}

function Shell() {
  const { route } = useNav();
  const mainRef = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // Move focus to the new page for keyboard and screen-reader users.
    mainRef.current?.focus({ preventScroll: true });
  }, [route]);

  return (
    <>
      <button
        type="button"
        className="skip-link"
        onClick={() => {
          mainRef.current?.focus();
        }}
      >
        Skip to content
      </button>
      <Atmosphere />
      <Navbar />
      <AnimatePresence
        mode="wait"
        initial={false}
        onExitComplete={() => {
          scrollToTop(true);
          requestAnimationFrame(() => ScrollTrigger.refresh());
        }}
      >
        <motion.main
          key={route}
          ref={mainRef}
          id="main"
          tabIndex={-1}
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } }}
          exit={{ opacity: 0, y: -18, transition: { duration: 0.32, ease: [0.4, 0, 1, 1] } }}
          style={{ outline: 'none' }}
        >
          <div className="frame">
            <Page route={route} />
            {route !== 'contact' && <ContactCTA />}
            <Footer />
          </div>
        </motion.main>
      </AnimatePresence>
      <WarpOverlay />
    </>
  );
}

export default function App() {
  useEffect(() => initSmoothScroll(), []);
  return (
    <NavigationProvider>
      <Shell />
    </NavigationProvider>
  );
}
