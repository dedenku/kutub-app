import React, { useState, useEffect } from 'react';
import { Download, X, Share, PlusSquare, Smartphone, Check } from 'lucide-react';
import { appConfig } from '../../config/app-config';

const InstallPwaBanner = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [installedSuccessfully, setInstalledSuccessfully] = useState(false);

  useEffect(() => {
    // 1. Cek apakah sudah berjalan dalam mode standalone (sudah terinstal)
    const isStandaloneMode = 
      window.matchMedia('(display-mode: standalone)').matches || 
      window.navigator.standalone === true;
    setIsStandalone(isStandaloneMode);

    // 2. Cek apakah pengguna menutup banner sebelumnya (tutup 7 hari)
    const dismissedTime = localStorage.getItem('sorogan_pwa_dismissed');
    if (dismissedTime) {
      const daysPassed = (Date.now() - parseInt(dismissedTime, 10)) / (1000 * 60 * 60 * 24);
      if (daysPassed < 7) {
        setIsDismissed(true);
      }
    }

    // 3. Deteksi iOS Safari
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIos(isIosDevice);

    // 4. Tangkap event beforeinstallprompt (Android / Chrome / Desktop)
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setInstalledSuccessfully(true);
      setDeferredPrompt(null);
      setTimeout(() => {
        setIsStandalone(true);
      }, 3000);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstalledSuccessfully(true);
      }
      setDeferredPrompt(null);
    } else if (isIos) {
      setShowIosGuide(true);
    }
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem('sorogan_pwa_dismissed', Date.now().toString());
  };

  // Jangan tampilkan jika sudah dalam mode terinstal, ditutup pengguna, atau tidak ada trigger prompt
  if (isStandalone || isDismissed) {
    return null;
  }

  // Hanya tampilkan jika browser mendukung prompt install atau di iOS Safari
  if (!deferredPrompt && !isIos) {
    return null;
  }

  return (
    <>
      {/* Banner Mengambang di Bawah */}
      <aside 
        aria-label="Pemberitahuan Pasang Aplikasi"
        className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-[120] animate-fade-in"
      >
        <div className="bg-card/95 backdrop-blur-md border border-primary/30 rounded-3xl p-4 shadow-2xl flex items-center gap-3.5 ring-1 ring-primary/20">
          {/* App Icon */}
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 p-1 flex items-center justify-center shrink-0 shadow-inner">
            <img 
              src="/ICONS/icon_PWA.svg" 
              alt="Ikon Sorogan App" 
              className="w-full h-full object-contain"
            />
          </div>

          {/* Info Text */}
          <div className="flex-1 min-w-0">
            <h4 className="text-xs sm:text-sm font-extrabold text-foreground tracking-tight line-clamp-1">
              Pasang {appConfig.appName}
            </h4>
            <p className="text-[11px] text-muted-foreground line-clamp-1 leading-snug">
              Akses cepat layar penuh langsung dari HP
            </p>
          </div>

          {/* Action Button */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleInstallClick}
              className="py-2 px-3.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all flex items-center gap-1.5 shadow-md active:scale-95"
            >
              {installedSuccessfully ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Terpasang</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Pasang</span>
                </>
              )}
            </button>

            {/* Close Button */}
            <button
              onClick={handleDismiss}
              className="w-7 h-7 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-lg transition-colors"
              title="Tutup pemberitahuan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Modal Petunjuk Khusus iOS (Safari) */}
      {showIosGuide && (
        <div 
          onClick={() => setShowIosGuide(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[200] flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-card text-card-foreground border border-border rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-5 text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center p-1">
              <img src="/ICONS/icon_PWA.svg" alt="Sorogan App" className="w-10 h-10 object-contain" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">
                Pasang di iPhone / iPad
              </h3>
              <p className="text-xs text-muted-foreground">
                Ikuti 2 langkah mudah berikut di peramban Safari:
              </p>
            </div>

            <div className="space-y-3 text-left text-xs bg-muted/40 p-4 rounded-2xl border border-border">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-lg bg-primary/15 text-primary flex items-center justify-center font-bold shrink-0">
                  1
                </div>
                <p className="text-foreground leading-snug">
                  Ketuk tombol <strong>Bagikan (Share)</strong> <Share className="w-3.5 h-3.5 inline mx-1 text-primary" /> di bilah navigasi Safari.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-lg bg-primary/15 text-primary flex items-center justify-center font-bold shrink-0">
                  2
                </div>
                <p className="text-foreground leading-snug">
                  Pilih opsi <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong> <PlusSquare className="w-3.5 h-3.5 inline mx-1 text-primary" />.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowIosGuide(false)}
              className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all"
            >
              Saya Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default InstallPwaBanner;
