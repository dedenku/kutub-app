import React, { useEffect, useContext, useState } from 'react';
import { AppContext } from '../../contexts/AppContext';

/**
 * Komponen AdBanner
 * 
 * Komponen ini berfungsi sebagai cetakan (placeholder) untuk unit iklan Google AdSense.
 * Kehadirannya dikendalikan oleh pengaturan global `enableAds` dari `app-config.js`.
 * 
 * Cara Kerja Google Adsense:
 * 1. Anda mendaftar ke Google AdSense dan di-approve.
 * 2. Google akan memberikan tag skrip (<script async src="..."></script>).
 *    Skrip utama ini biasanya ditaruh di dalam <head> pada file `index.html`.
 * 3. Anda membuat "Unit Iklan" (Ad Unit) di dashboard AdSense dan mendapatkan kode <ins>.
 * 4. Kode <ins> tersebut ditempatkan di komponen ini.
 * 5. Saat komponen ini dimuat (mounted), efek `useEffect` akan memanggil fungsi 
 *    `(window.adsbygoogle = window.adsbygoogle || []).push({})` agar Google mengisi blok <ins> dengan iklan.
 */

const AdBanner = ({ slot, format = 'auto', responsive = 'true', className = '' }) => {
    const { settings } = useContext(AppContext);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        // Logika untuk me-load iklan AdSense sungguhan (hanya dipanggil sekali)
        try {
            if (typeof window !== 'undefined' && settings.enableAds && !isLoaded) {
                // Skrip push asli dari Google AdSense
                // (window.adsbygoogle = window.adsbygoogle || []).push({});
                setIsLoaded(true);
            }
        } catch (error) {
            console.error('Error memuat Google Adsense:', error);
        }
    }, [isLoaded, settings.enableAds]);

    // Jika fitur iklan dimatikan dari pengaturan, komponen ini tidak me-render apapun
    if (!settings.enableAds) {
        return null;
    }

    return (
        <div className={`fixed bottom-0 left-0 right-0 z-[45] p-2 flex justify-center items-center pointer-events-none ${className}`}>
            <div className="w-full max-w-3xl flex justify-center items-center overflow-hidden pointer-events-auto">
                {/* 
                  BLOK MOCK IKLAN (Hanya untuk keperluan desain saat ini).
                  Bila siap, HAPUS tag div blok abu-abu ini, lalu...
                */}
                <div className="w-full h-[60px] md:h-[90px] bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl flex flex-col justify-center items-center text-slate-400 dark:text-slate-500 relative select-none">
                    <span className="text-[10px] md:text-xs absolute top-1 right-2 uppercase font-bold tracking-widest opacity-50">Ad</span>
                    <p className="font-semibold text-xs md:text-sm">Space Iklan Google Adsense</p>
                    <p className="text-[10px] md:text-xs opacity-70">(Sticky Bottom Banner)</p>
                </div>

                {/* 
              ...GANTI DENGAN KODE ASLI AD SENSE BERIKUT INI (hilangkan komentar): 
              
              <ins className="adsbygoogle"
                   style={{ display: 'block', width: '100%' }}
                   data-ad-client="ca-pub-XXXXXXXXXXXXXXX" // Ganti ID Publisher Anda
                   data-ad-slot={slot || "XXXXXXXXXX"}     // Ganti ID Ad Slot Anda
                   data-ad-format={format}
                   data-full-width-responsive={responsive} />
            */}
            </div>
        </div>
    );
};

export default AdBanner;
