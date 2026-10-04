import React, { useState, useEffect } from 'react';
import { WifiOff, Wifi, RefreshCw, X } from 'lucide-react';

const OfflineIndicator = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showOnlineToast, setShowOnlineToast] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setIsDismissed(false);
      setShowOnlineToast(true);
      const timer = setTimeout(() => {
        setShowOnlineToast(false);
      }, 3500);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowOnlineToast(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleRetry = () => {
    if (navigator.onLine) {
      window.location.reload();
    } else {
      // Trigger browser check
      fetch('/ICONS/icon_PWA.svg?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' })
        .then(() => {
          setIsOnline(true);
          window.location.reload();
        })
        .catch(() => {
          setIsOnline(false);
        });
    }
  };

  // 1. Notifikasi Kembali Online (Hijau)
  if (showOnlineToast) {
    return (
      <aside 
        aria-label="Pemberitahuan Status Jaringan"
        className="fixed top-3 left-1/2 -translate-x-1/2 z-[150] max-w-md w-[92%] sm:w-auto animate-fade-in pointer-events-auto"
      >
        <div className="bg-emerald-600 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center justify-between gap-3 text-xs font-bold border border-emerald-400/40">
          <div className="flex items-center gap-2">
            <Wifi className="w-4 h-4 shrink-0" />
            <span>Koneksi internet terhubung kembali!</span>
          </div>
          <button
            onClick={() => setShowOnlineToast(false)}
            className="text-white/80 hover:text-white transition-colors p-0.5"
            title="Tutup"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>
    );
  }

  // 2. Bar Peringatan Offline (Merah/Amber)
  if (!isOnline && !isDismissed) {
    return (
      <aside 
        aria-label="Peringatan Koneksi Terputus"
        className="fixed top-3 left-1/2 -translate-x-1/2 z-[150] max-w-lg w-[92%] sm:w-auto animate-fade-in pointer-events-auto"
      >
        <div className="bg-amber-600 dark:bg-amber-700 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center justify-between gap-3 text-xs font-medium border border-amber-400/40 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <WifiOff className="w-4 h-4 text-white animate-pulse" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-white leading-tight">
                Anda Sedang Offline
              </p>
              <p className="text-[11px] text-white/90 leading-tight mt-0.5 line-clamp-1">
                Sambungkan internet untuk membuka bab & verifikasi sewa.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleRetry}
              className="py-1.5 px-2.5 rounded-xl bg-white text-amber-800 hover:bg-white/90 font-bold text-[11px] flex items-center gap-1 shadow-xs transition-all active:scale-95"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Coba Lagi</span>
            </button>
            <button
              onClick={() => setIsDismissed(true)}
              className="w-6 h-6 flex items-center justify-center text-white/80 hover:text-white transition-colors"
              title="Sembunyikan"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return null;
};

export default OfflineIndicator;
