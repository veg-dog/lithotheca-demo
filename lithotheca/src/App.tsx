import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { Shell } from '@/components/Shell';
import { Toast } from '@/components/ui';
import { Dossier } from '@/features/dossier/Dossier';
import { SearchPalette } from '@/features/search/SearchPalette';
import { Atrium } from '@/pages/Atrium';
import { Catalogue } from '@/pages/Catalogue';
import { useUI } from '@/store';

const Packs = lazy(() => import('@/pages/Packs'));
const Atlas = lazy(() => import('@/pages/Atlas'));
const Study = lazy(() => import('@/pages/Study'));
const Cabinet = lazy(() => import('@/pages/Cabinet'));
const Loupe = lazy(() => import('@/features/loupe/Loupe'));

function PageFallback() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="skeleton mb-4 h-8 w-56 rounded-lg" />
      <div className="skeleton h-[50vh] rounded-2xl" />
    </div>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.38, ease: [0.2, 0.7, 0.1, 1] }}>
      {children}
    </motion.div>
  );
}

function Overlays() {
  const [params, setParams] = useSearchParams();
  const sid = params.get('s');
  const loupe = useUI((s) => s.loupe);
  return (
    <>
      <Dossier id={sid} onClose={() => { params.delete('s'); setParams(params, { replace: false }); }} />
      <Suspense fallback={null}>{loupe && <Loupe />}</Suspense>
      <SearchPalette />
      <Toast />
    </>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  useEffect(() => {
    useUI.getState().closeLoupe();
  }, [location.pathname]);
  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Page><Atrium /></Page>} />
        <Route path="/catalogue" element={<Page><Catalogue /></Page>} />
        <Route path="/packs" element={<Page><Suspense fallback={<PageFallback />}><Packs /></Suspense></Page>} />
        <Route path="/atlas" element={<Page><Suspense fallback={<PageFallback />}><Atlas /></Suspense></Page>} />
        <Route path="/study" element={<Page><Suspense fallback={<PageFallback />}><Study /></Suspense></Page>} />
        <Route path="/cabinet" element={<Page><Suspense fallback={<PageFallback />}><Cabinet /></Suspense></Page>} />
        <Route path="*" element={<Page><Atrium /></Page>} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <Shell>
          <AnimatedRoutes />
        </Shell>
        <Overlays />
      </HashRouter>
    </MotionConfig>
  );
}
