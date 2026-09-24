import React, { useState, useEffect } from 'react';
import { Joyride } from 'react-joyride';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, ChevronRight, ChevronLeft, X } from 'lucide-react';
import { appConfig } from '../../config/app-config';

const CustomTooltip = ({
  continuous,
  index,
  step,
  backProps,
  primaryProps,
  skipProps,
  tooltipProps,
  isLastStep,
  size
}) => {
  return (
    <div
      {...tooltipProps}
      className="bg-card text-card-foreground border border-border p-5 rounded-2xl shadow-2xl max-w-sm z-[10000] animate-in fade-in zoom-in-95 duration-200 select-none"
    >
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-border/60">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary/15 text-primary border border-primary/20">
            Langkah {index + 1} dari {size}
          </span>
        </div>
        <button
          {...skipProps}
          className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted transition-colors cursor-pointer"
          title="Tutup Tutorial"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="text-sm leading-relaxed text-foreground/90 font-normal space-y-2">
        {step.content}
      </div>

      <div className="flex justify-between items-center mt-5 pt-3 border-t border-border/60">
        <div>
          {!step.hideBackButton && index > 0 && (
            <button
              {...backProps}
              className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-lg hover:bg-muted transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Kembali</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {step.showSkipButton && !isLastStep && (
            <button
              {...skipProps}
              className="text-xs font-semibold text-muted-foreground hover:text-rose-500 px-2.5 py-1.5 rounded-lg hover:bg-muted transition-colors cursor-pointer"
            >
              Lewati
            </button>
          )}
          <button
            {...primaryProps}
            className="inline-flex items-center gap-1 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold px-4 py-2 rounded-xl shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <span>{continuous && !isLastStep ? 'Lanjut' : 'Selesai'}</span>
            {continuous && !isLastStep && <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};

const Tutorial = ({ onEnsureSidebarsOpen }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [run, setRun] = useState(false);
  const [steps, setSteps] = useState([]);

  const scrollOffset = appConfig.tutorial?.scrollOffset || 160;

  useEffect(() => {
    const shouldStartTutorial = searchParams.get('startTutorial') === 'true';

    if (shouldStartTutorial) {
      if (onEnsureSidebarsOpen) {
        onEnsureSidebarsOpen();
      }

      const timer = setTimeout(() => {
        const isMobile = window.innerWidth < 768;
        const dynamicSteps = [];

        // 1. Sambutan Awal
        dynamicSteps.push({
          target: 'body',
          content: (
            <div className="text-left">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-5 h-5 text-primary shrink-0" />
                <h3 className="font-bold text-base text-primary">Selamat Datang di Tur Interaktif Sorogan!</h3>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Panduan singkat ini akan memandu Anda mengenal cara menggunakan fitur sorogan digital, makna gandul pegon miring, rumus nahwu, dan latihan evaluasi.
              </p>
            </div>
          ),
          placement: 'center',
          disableBeacon: true,
        });

        // 2. Interaksi Kata Arab
        dynamicSteps.push({
          target: '#tour-first-word',
          content: (
            <div className="text-left text-xs sm:text-sm space-y-2">
              <h4 className="font-bold text-foreground">Interaksi Kata Arab</h4>
              <p>
                <strong className="text-primary">Klik 1x:</strong> Menampilkan / menyembunyikan bantuan visual (harakat gundul, makna terjemah, simbol rumus logat).
              </p>
              <p>
                <strong className="text-primary">Klik 2x:</strong> Membuka pop-up analisis tata bahasa (<span className="italic font-medium">I'rab & Tarkib</span>) kata tersebut.
              </p>
            </div>
          ),
          placement: 'bottom',
          offset: 16,
          disableBeacon: true,
        });

        if (isMobile) {
          if (document.querySelector('#tour-mobile-toc-btn')) {
            dynamicSteps.push({
              target: '#tour-mobile-toc-btn',
              content: (
                <div className="text-left text-xs sm:text-sm space-y-1.5">
                  <h4 className="font-bold text-foreground">Menu Daftar Isi</h4>
                  <p>Ketuk tombol ini untuk membuka daftar bab kitab, mencari judul bab, beralih bab materi, dan memantau status sewa / pembelian kitab Anda.</p>
                </div>
              ),
              placement: 'bottom-start',
              disableBeacon: true,
            });
          }

          if (document.querySelector('#tour-mobile-toolbar-btn')) {
            dynamicSteps.push({
              target: '#tour-mobile-toolbar-btn',
              content: (
                <div className="text-left text-xs sm:text-sm space-y-1.5">
                  <h4 className="font-bold text-foreground">Bilah Pengaturan & Latihan</h4>
                  <p>Di layar HP, seluruh alat bantu visual (Harakat, Terjemahan, Pegon, Logat), pengatur ukuran huruf, serta Mode Latihan Tasykil & Kuis ada di dalam tombol ini.</p>
                </div>
              ),
              placement: 'bottom-end',
              disableBeacon: true,
            });
          }
        } else {
          if (document.querySelector('#tour-toolbar-tabs')) {
            dynamicSteps.push({
              target: '#tour-toolbar-tabs',
              content: (
                <div className="text-left text-xs sm:text-sm space-y-1.5">
                  <h4 className="font-bold text-foreground">Tab Tampilan & Latihan</h4>
                  <p>Beralih cepat antara tab <strong>Tampilan</strong> (alat bantu baca & ukuran) dan tab <strong>Latihan</strong> (Tasykil & Kuis).</p>
                </div>
              ),
              placement: 'left',
              disableBeacon: true,
            });
          }

          if (document.querySelector('#tour-word-modes')) {
            dynamicSteps.push({
              target: '#tour-word-modes',
              content: (
                <div className="text-left text-xs sm:text-sm space-y-1.5">
                  <h4 className="font-bold text-foreground">Mode Interaksi Kata</h4>
                  <p>Nyalakan atau matikan bantuan visual yang diinginkan: Harakat, Terjemah per-kata, Simbol Rumus Logat Nahwu pesantren, atau Terjemahan Paragraf Lengkap.</p>
                </div>
              ),
              placement: 'left',
              disableBeacon: true,
            });
          }

          if (document.querySelector('#tour-translation-lang')) {
            dynamicSteps.push({
              target: '#tour-translation-lang',
              content: (
                <div className="text-left text-xs sm:text-sm space-y-1.5">
                  <h4 className="font-bold text-foreground">Pilihan Bahasa & Aksara Pegon</h4>
                  <p>Pilih bahasa terjemahan kata: <strong>Bahasa Indonesia (Latin)</strong>, atau <strong>Makna Gandul Pegon</strong> (Indonesia, Sunda, Jawa) dengan tulisan miring khas pesantren.</p>
                </div>
              ),
              placement: 'left',
              disableBeacon: true,
            });
          }

          if (document.querySelector('#tour-size-stepper')) {
            dynamicSteps.push({
              target: '#tour-size-stepper',
              content: (
                <div className="text-left text-xs sm:text-sm space-y-1.5">
                  <h4 className="font-bold text-foreground">Pengatur Ukuran Huruf</h4>
                  <p>Sesuaikan ukuran font teks Arab, huruf Pegon, terjemah Latin, dan simbol logat secara presisi sesuai kenyamanan pandangan Anda.</p>
                </div>
              ),
              placement: 'left',
              disableBeacon: true,
            });
          }

          if (document.querySelector('#tour-practice-tab')) {
            dynamicSteps.push({
              target: '#tour-practice-tab',
              content: (
                <div className="text-left text-xs sm:text-sm space-y-1.5">
                  <h4 className="font-bold text-foreground">Mode Evaluasi Mandiri</h4>
                  <p>Uji kemampuan membaca Anda dengan <strong>Mode Tasykil</strong> (menebak harakat kalimat) serta <strong>Kuis Ujian Bab</strong> di akhir materi.</p>
                </div>
              ),
              placement: 'left',
              disableBeacon: true,
            });
          }

          if (document.querySelector('#tour-sidebar-toc')) {
            dynamicSteps.push({
              target: '#tour-sidebar-toc',
              content: (
                <div className="text-left text-xs sm:text-sm space-y-1.5">
                  <h4 className="font-bold text-foreground">Daftar Isi & Navigasi Bab</h4>
                  <p>Gunakan sidebar kiri untuk berpindah bab dengan mulus, mencari topik bahasan, dan memantau status sewa / pembelian kitab.</p>
                </div>
              ),
              placement: 'right',
              disableBeacon: true,
            });
          }
        }

        setSteps(dynamicSteps);
        setRun(true);
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [searchParams, setSearchParams]);

  const handleJoyrideCallback = (data) => {
    const { status, action, type, index } = data;
    const finishedStatuses = ['finished', 'skipped'];

    if (finishedStatuses.includes(status) || action === 'close' || type === 'tour:end') {
      setRun(false);
      try {
        const newParams = new URLSearchParams(window.location.search);
        newParams.delete('startTutorial');
        newParams.delete('tutorialChapter');
        setSearchParams(newParams, { replace: true });
      } catch (e) {
        console.error(e);
      }
      return;
    }

    // Pastikan sidebar terbuka untuk langkah berikutnya
    if (onEnsureSidebarsOpen && action === 'next') {
      onEnsureSidebarsOpen();
    }

    // Scroll aman jika melangkah ke kata pertama (#tour-first-word)
    if (type === 'step:after' && index === 0 && action === 'next') {
      setTimeout(() => {
        const firstWord = document.querySelector('#tour-first-word');
        if (firstWord) {
          const y = firstWord.getBoundingClientRect().top + window.pageYOffset - scrollOffset;
          window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
      }, 100);
    }
  };

  return (
    <Joyride
      callback={handleJoyrideCallback}
      continuous={true}
      run={run}
      disableBeacon={true}
      disableOverlayClose={true}
      scrollToFirstStep={true}
      scrollOffset={scrollOffset}
      showProgress={false}
      showSkipButton={true}
      steps={steps}
      tooltipComponent={CustomTooltip}
      styles={{
        options: {
          zIndex: 10000,
        }
      }}
    />
  );
};

export default Tutorial;
