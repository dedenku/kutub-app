import React, { Suspense } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';

import Footer from './components/layout/Footer';
import Header from './components/layout/Header';
import HomePage from './pages/HomePage';

// Lazy-loaded Halaman Publik & Pembacaan
const CatalogPage = React.lazy(() => import('./pages/CatalogPage'));
const BookPage = React.lazy(() => import('./pages/BookPage'));
const DaftarIsiPage = React.lazy(() => import('./pages/DaftarIsiPage'));
const RumuzLogatPage = React.lazy(() => import('./pages/RumuzLogatPage'));
const BookUpdatesPage = React.lazy(() => import('./pages/BookUpdatesPage'));
const FlashcardPage = React.lazy(() => import('./pages/FlashcardPage'));
const ArcadePage = React.lazy(() => import('./pages/ArcadePage'));

// Lazy-loaded Halaman Informasi & Legalitas
const AboutUsPage = React.lazy(() => import('./pages/AboutUsPage'));
const HowToUsePage = React.lazy(() => import('./pages/HowToUsePage'));
const PrivacyPolicyPage = React.lazy(() => import('./pages/PrivacyPolicyPage'));
const TermsOfServicePage = React.lazy(() => import('./pages/TermsOfServicePage'));
const ContentLicensePage = React.lazy(() => import('./pages/ContentLicensePage'));
const CareersPage = React.lazy(() => import('./pages/CareersPage'));
const ContactPage = React.lazy(() => import('./pages/ContactPage'));

import BottomSlider from './components/ui/BottomSlider';
import InstallPwaBanner from './components/ui/InstallPwaBanner';
import TermsAgreementModal from './components/legal/TermsAgreementModal';
import AdminRoute from './components/auth/AdminRoute';
import OfflineIndicator from './components/ui/OfflineIndicator';
import ScrollToTopButton from './components/ui/ScrollToTopButton';
import ScrollToTop from './components/common/ScrollToTop';
import { appConfig } from './config/app-config';

// Admin Components & Pages (Isolated Chunks)
import RequireRole from './components/admin/RequireRole';
const AdminLayout = React.lazy(() => import('./components/admin/AdminLayout'));

const StudioPage = React.lazy(() => import('./pages/studio/StudioPage'));
const StudioRumuzPage = React.lazy(() => import('./pages/studio/StudioRumuzPage'));
const StudioArcadePage = React.lazy(() => import('./pages/studio/StudioArcadePage'));
const ErabPage = React.lazy(() => import('./pages/erab/ErabPage'));
const AdminDashboard = React.lazy(() => import('./pages/admin/AdminDashboard'));
const AdminOrdersPage = React.lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminVouchersPage = React.lazy(() => import('./pages/admin/AdminVouchersPage'));
const AdminReportsPage = React.lazy(() => import('./pages/admin/AdminReportsPage'));
const AdminNotificationsPage = React.lazy(() => import('./pages/admin/AdminNotificationsPage'));
const AdminSettingsPage = React.lazy(() => import('./pages/admin/AdminSettingsPage'));
const AdminUsersPage = React.lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminBooksPage = React.lazy(() => import('./pages/admin/AdminBooksPage'));
const AdminAccessPage = React.lazy(() => import('./pages/admin/AdminAccessPage'));
const AdminAuditLogPage = React.lazy(() => import('./pages/admin/AdminAuditLogPage'));
const AdminTeamPage = React.lazy(() => import('./pages/admin/AdminTeamPage'));
const AdminGuidesPage = React.lazy(() => import('./pages/admin/AdminGuidesPage'));
const BlogListPage = React.lazy(() => import('./pages/blog/BlogListPage'));
const BlogPostPage = React.lazy(() => import('./pages/blog/BlogPostPage'));
const AdminBlogPage = React.lazy(() => import('./pages/admin/AdminBlogPage'));
const AdminBlogEditorPage = React.lazy(() => import('./pages/admin/AdminBlogEditorPage'));

function App() {
  const [sliderState, setSliderState] = React.useState({ isOpen: false });

  const location = useLocation();
  const isBookPage = location.pathname.startsWith('/book');
  const isStudioPage = location.pathname.startsWith('/studio');
  const isErabPage = location.pathname.startsWith('/erab');
  const isAdminPage = location.pathname.startsWith('/admin');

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
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-bold focus:shadow-lg"
        >
          Lewati ke konten utama
        </a>
        {!isStudioPage && !isAdminPage && !isErabPage && <Header />}
        <main id="main-content" tabIndex={-1} className={`${isStudioPage || isAdminPage || isErabPage ? "p-0" : isBookPage ? "pb-8" : "px-4 py-8"} focus:outline-none`}>
          <Suspense fallback={
            <div className="min-h-[50vh] flex flex-col items-center justify-center py-16 px-4 space-y-3">
              <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin"></div>
              <div className="text-xs text-muted-foreground font-medium animate-pulse">Memuat halaman...</div>
            </div>
          }>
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
                <Route path="/flashcard" element={<FlashcardPage />} />
                <Route path="/arcade" element={<ArcadePage />} />
                <Route path="/blog" element={<BlogListPage />} />
                <Route path="/blog/:slug" element={<BlogPostPage />} />

                {/* Rute Studio Redaksi Kitab */}
                <Route path="/studio" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/rumus" element={<AdminRoute><StudioRumuzPage /></AdminRoute>} />
                <Route path="/studio/arcade" element={<AdminRoute><StudioArcadePage /></AdminRoute>} />
                <Route path="/studio/:bookSlug" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug/new" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/:bookSlug/:chapterSlug" element={<AdminRoute><StudioPage /></AdminRoute>} />

                {/* Rute Penyusun I'rab Khusus Super Admin & Studio Editor */}
                <Route path="/erab" element={<AdminRoute><ErabPage /></AdminRoute>} />

                {/* Rute Portal Administrator Terpusat */}
                <Route
                  path="/admin"
                  element={
                    <RequireRole>
                      <AdminLayout />
                    </RequireRole>
                  }
                >
                  <Route index element={<AdminDashboard />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                  <Route path="vouchers" element={<AdminVouchersPage />} />
                  <Route path="notifications" element={<AdminNotificationsPage />} />
                  <Route path="reports" element={<AdminReportsPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                  <Route path="books" element={<AdminBooksPage />} />
                  <Route path="blog" element={<RequireRole requiredCapability="blog"><AdminBlogPage /></RequireRole>} />
                  <Route path="blog/new" element={<RequireRole requiredCapability="blog"><AdminBlogEditorPage /></RequireRole>} />
                  <Route path="blog/edit/:id" element={<RequireRole requiredCapability="blog"><AdminBlogEditorPage /></RequireRole>} />
                  <Route path="access" element={<AdminAccessPage />} />
                  <Route path="guides" element={<AdminGuidesPage />} />
                  <Route path="audit" element={<AdminAuditLogPage />} />
                  <Route path="team" element={<RequireRole requiredRole="super_admin"><AdminTeamPage /></RequireRole>} />
                </Route>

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

                {/* Catch-all: Arahkan URL yang tidak tersedia kembali ke Beranda */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ScrollToTop>
          </Suspense>
        </main>
        {!isStudioPage && !isAdminPage && !isErabPage && <Footer setSliderState={setSliderState} />}
        <TermsAgreementModal />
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
