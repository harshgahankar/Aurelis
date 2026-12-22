import { lazy, Suspense, useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import Loader from './components/loaders/Loader.jsx';
import Header from './components/navigation/Header.jsx';
import SaveDialog from './components/shared/SaveDialog.jsx';
import StageNotice from './components/shared/StageNotice.jsx';
import Toasts from './components/shared/Toasts.jsx';
import Showcase from './components/layout/Showcase.jsx';
import { useSmoothScroll } from './hooks/useSmoothScroll.js';
import { ENVIRONMENTS } from './data/environments.js';
import { VIEWS } from './data/views.js';
import { environmentOf, useVehicle } from './store/vehicleStore.js';

const Stage = lazy(() => import('./three/Stage.jsx'));
const PAGES = {
  '/': lazy(() => import('./pages/Home.jsx')),
  '/configurator': lazy(() => import('./pages/Configurator.jsx')),
  '/interior': lazy(() => import('./pages/Interior.jsx')),
  '/specifications': lazy(() => import('./pages/Specifications.jsx')),
  '/gallery': lazy(() => import('./pages/Gallery.jsx')),
  '/garage': lazy(() => import('./pages/Garage.jsx')),
  '/summary': lazy(() => import('./pages/Summary.jsx')),
};
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
// How each page uses the one car that stays loaded behind them all. Pages not listed hide it.
const STAGE = {
  '/': { mode: 'story', scene: 'dark', view: 'hero' },
  '/configurator': { mode: 'orbit', scene: null, view: 'frontQuarter' },
  '/interior': { mode: 'cabin', scene: 'night', view: 'driver' },
  '/summary': { mode: 'present', scene: null, view: 'hero' },
};
const TITLES = { '/': 'AURELIS GT', '/configurator': 'Configure your GT', '/interior': 'Interior', '/specifications': 'Specifications', '/gallery': 'Gallery', '/garage': 'My Garage', '/summary': 'Your AURELIS GT' };

export default function App() {
  const location = useLocation(), path = location.pathname.replace(/(.)\/$/, '$1'), stage = STAGE[path];
  const [mounted, setMounted] = useState(!!stage), showcase = useVehicle((s) => s.showcase.on);
  const ink = useVehicle((s) => (s.mode === 'orbit' && VIEWS[s.view]?.kind === 'cabin' ? 'light' : ENVIRONMENTS.find((e) => e.id === environmentOf(s)).ink));
  useEffect(() => {
    if (stage) setMounted(true);
    useVehicle.setState((s) => ({ hotspot: null, autoRotate: false, inset: { right: 0, bottom: 0 }, headlights: true, night: true, viewStamp: s.viewStamp + 1, ...(stage ?? { mode: 'hidden' }) }));
    document.title = path === '/' ? 'AURELIS GT' : `${TITLES[path] ?? 'Page not found'} | AURELIS`;
  }, [path]);
  useSmoothScroll(!!PAGES[path] && !['/configurator', '/interior'].includes(path), path);

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.4, ease: [0.22, 0.8, 0.24, 1] }}>
      <div data-ink={stage ? ink : 'light'}>
        <a href="#content" className="skip">Skip to content</a>
        {mounted && <Suspense fallback={null}><Stage /></Suspense>}
        <div inert={showcase} className={`transition-opacity duration-500 ${showcase ? 'pointer-events-none opacity-0' : ''}`}>
          {path !== '/configurator' && <Header />}
          <AnimatePresence mode="wait" onExitComplete={() => window.scrollTo(0, 0)}>
            <motion.main key={path} id="content" tabIndex={-1} className="page outline-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.32 }}>
              <Suspense fallback={<div className="min-h-svh" />}>
                <Routes location={location}>
                  {Object.entries(PAGES).map(([p, Page]) => <Route key={p} path={p} element={<Page />} />)}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </motion.main>
          </AnimatePresence>
        </div>
        {stage && <StageNotice />}
        <Showcase allowed={!!stage} />
        <SaveDialog />
        <Toasts />
        {stage && <Loader />}
      </div>
    </MotionConfig>
  );
}
