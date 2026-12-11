import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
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

function Overlays() {
  const [params, setParams] = useSearchParams();
  const sid = params.get('s');
  const loupe = useUI((s) => s.loupe);
  return (
    <>
      <Dossier
        id={sid}
        onClose={() => {
          const next = new URLSearchParams(params);
          next.delete('s');
          setParams(next, { replace: false });
        }}
      />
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
    <motion.div
      key={location.pathname}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.2, 0.7, 0.1, 1] }}
    >
      <Routes location={location}>
        <Route path="/" element={<Atrium />} />
        <Route path="/catalogue" element={<Catalogue />} />
        <Route path="/packs" element={<Suspense fallback={<PageFallback />}><Packs /></Suspense>} />
        <Route path="/atlas" element={<Suspense fallback={<PageFallback />}><Atlas /></Suspense>} />
        <Route path="/study" element={<Suspense fallback={<PageFallback />}><Study /></Suspense>} />
        <Route path="/cabinet" element={<Suspense fallback={<PageFallback />}><Cabinet /></Suspense>} />
        <Route path="*" element={<Atrium />} />
      </Routes>
    </motion.div>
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
