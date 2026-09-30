import React, { Suspense } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';

import Footer from './components/layout/Footer';
import Header from './components/layout/Header';
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import BookPage from './pages/BookPage';
import AboutUsPage from './pages/AboutUsPage';
import HowToUsePage from './pages/HowToUsePage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TermsOfServicePage from './pages/TermsOfServicePage';
import ContentLicensePage from './pages/ContentLicensePage';
import CareersPage from './pages/CareersPage';
import BookUpdatesPage from './pages/BookUpdatesPage';
import ContactPage from './pages/ContactPage';
import DaftarIsiPage from './pages/DaftarIsiPage';
import RumuzLogatPage from './pages/RumuzLogatPage';
import BottomSlider from './components/ui/BottomSlider';
import InstallPwaBanner from './components/ui/InstallPwaBanner';
import AdminRoute from './components/auth/AdminRoute';
import OfflineIndicator from './components/ui/OfflineIndicator';
import ScrollToTopButton from './components/ui/ScrollToTopButton';
import ScrollToTop from './components/common/ScrollToTop';
import { appConfig } from './config/app-config';

const StudioPage = React.lazy(() => import('./pages/studio/StudioPage'));

function App() {
  const [sliderState, setSliderState] = React.useState({ isOpen: false });

  const location = useLocation();
  const isBookPage = location.pathname.startsWith('/book');
  const isStudioPage = location.pathname.startsWith('/studio');

  // Menyuntikkan Skrip Google Adsense secara Global jika diaktifkan di app-config.js
  React.useEffect(() => {
    if (appConfig.defaultFeatures.enableAds) {
      const existingScript = document.querySelector('script[src*="adsbygoogle.js"]');
      if (!existingScript) {
        const script = document.createElement('script');
        script.async = true;
        // GANTI BAGIAN "ca-pub-XXXXXXXXXXXXXXXX" DI BAWAH INI DENGAN ID MILIK ANDA NANTI:
        script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX";
        script.crossOrigin = "anonymous";
        document.head.appendChild(script);
      }
    }
  }, []);

  return (
    <div className={`font-sans`}>
      <div className="min-h-screen bg-background text-foreground transition-colors duration-500">
        {!isStudioPage && <Header />}
        <main className={isStudioPage ? "p-0" : isBookPage ? "pb-8" : "px-4 py-8"}>
          <Suspense fallback={<div className="text-center py-12 text-muted-foreground font-semibold">Memuat Kitab...</div>}>
            <ScrollToTop>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/katalog" element={<CatalogPage />} />
        <Route path="/pembaruan-kitab" element={<BookUpdatesPage />} />
        <Route path="/koleksi-kitab-baru" element={<BookUpdatesPage />} />
        <Route path="/pembaruan" element={<BookUpdatesPage />} />
                <Route path="/katalog-kitab" element={<Navigate to="/katalog" replace />} />
                <Route path="/daftar-isi" element={<DaftarIsiPage />} />
                <Route path="/book/:bookSlug/daftar-isi" element={<DaftarIsiPage />} />
                <Route path="/book/:bookSlug" element={<BookPage setSliderState={setSliderState} />} />
                <Route path="/book" element={<Navigate to="/book/matan-taqrib" replace />} />
                <Route path="/rumus-logat" element={<RumuzLogatPage />} />
                <Route path="/studio" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug/new" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug/:chapterSlug" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug/new" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug/:chapterSlug" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug/new" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug/:chapterSlug" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug/new" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug/:chapterSlug" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/panduan-penggunaan" element={<HowToUsePage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsOfServicePage />} />
        <Route path="/syarat-ketentuan" element={<TermsOfServicePage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/kebijakan-privasi" element={<PrivacyPolicyPage />} />
        <Route path="/license" element={<ContentLicensePage />} />
        <Route path="/lisensi-konten" element={<ContentLicensePage />} />
        <Route path="/legalitas" element={<Navigate to="/terms" replace />} />
                <Route path="/tentang-kami" element={<AboutUsPage />} />
        <Route path="/kontak" element={<ContactPage />} />
        <Route path="/kontak-tim" element={<ContactPage />} />
        <Route path="/karier" element={<CareersPage />} />
        <Route path="/terbitkan-kitab" element={<CareersPage />} />
                <Route path="/dukung-kami" element={<Navigate to="/" replace />} />
              </Routes>
            </ScrollToTop>
          </Suspense>
        </main>
        {!isStudioPage && <Footer setSliderState={setSliderState} />}
        <OfflineIndicator />
        <InstallPwaBanner />
        <BottomSlider
          sliderState={sliderState}
          onClose={() => {
            if (sliderState.onClose) {
              sliderState.onClose();
            }
            setSliderState({ isOpen: false });
          }}
        />
        <ScrollToTopButton />
      </div>
    </div>
  );
}

export default App;
