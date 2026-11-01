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
import TermsAgreementModal from './components/legal/TermsAgreementModal';
import AdminRoute from './components/auth/AdminRoute';
import OfflineIndicator from './components/ui/OfflineIndicator';
import ScrollToTopButton from './components/ui/ScrollToTopButton';
import ScrollToTop from './components/common/ScrollToTop';
import { appConfig } from './config/app-config';

// Admin Components & Pages
import RequireRole from './components/admin/RequireRole';
import AdminLayout from './components/admin/AdminLayout';

const StudioPage = React.lazy(() => import('./pages/studio/StudioPage'));
const StudioRumuzPage = React.lazy(() => import('./pages/studio/StudioRumuzPage'));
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
        {!isStudioPage && !isAdminPage && !isErabPage && <Header />}
        <main className={isStudioPage || isAdminPage || isErabPage ? "p-0" : isBookPage ? "pb-8" : "px-4 py-8"}>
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
                <Route path="/blog" element={<BlogListPage />} />
                <Route path="/blog/:slug" element={<BlogPostPage />} />

                {/* Rute Studio Redaksi Kitab */}
                <Route path="/studio" element={<AdminRoute><StudioPage /></AdminRoute>} />
                <Route path="/studio/rumus" element={<AdminRoute><StudioRumuzPage /></AdminRoute>} />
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
