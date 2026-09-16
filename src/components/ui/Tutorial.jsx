import React, { useState, useEffect } from 'react';
import { Joyride } from 'react-joyride';

// Komponen kustom Tooltip: Dipaksa selalu menggunakan tema Terang (Light Mode)
// agar panah bawaan Joyride (putih) menyatu sempurna tanpa masalah rendering di berbagai device.
const CustomTooltip = ({
  continuous,
  index,
  step,
  backProps,
  closeProps,
  primaryProps,
  skipProps,
  tooltipProps,
  isLastStep
}) => {
  return (
    <div 
      {...tooltipProps} 
      className="bg-white text-slate-800 p-5 rounded-xl shadow-xl max-w-sm z-[10000]"
    >
      <div className="text-sm leading-relaxed mb-5 font-medium text-slate-600">
        {step.content}
      </div>
      
      <div className="flex justify-between items-center mt-2 pt-2">
        <div className="flex items-center gap-2">
          {!step.hideBackButton && index > 0 && (
             <button 
               {...backProps} 
               className="text-slate-400 hover:text-slate-700 text-sm font-medium px-2 py-1.5 rounded transition-colors"
             >
               Kembali
             </button>
          )}
        </div>
        <div className="flex items-center gap-3">
          {step.showSkipButton && !isLastStep && (
            <button 
              {...skipProps} 
              className="text-slate-400 hover:text-red-500 text-sm font-medium px-2 py-1.5 rounded transition-colors"
            >
              Lewati
            </button>
          )}
          <button 
            {...primaryProps} 
            className="bg-primary hover:bg-primary/90 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm transition-transform hover:-translate-y-0.5"
          >
            {continuous && !isLastStep ? 'Lanjut' : 'Selesai'}
          </button>
        </div>
      </div>
    </div>
  );
};

import { AppContext } from '../../contexts/AppContext';

const Tutorial = () => {
  const [run, setRun] = useState(false);
  const [steps, setSteps] = useState([]);

  useEffect(() => {
    const hasSeen = localStorage.getItem('hasSeenTutorial') === 'true';

    if (!hasSeen) {
      const timer = setTimeout(() => {
        localStorage.setItem('hasSeenTutorial', 'true');

        const dynamicSteps = [
          {
            target: 'body',
            content: (
              <div className="text-left">
                <h3 className="font-bold text-lg mb-2 text-primary">Selamat Datang di Sorogan!</h3>
                <p className="text-sm opacity-90">Mari ikuti panduan singkat ini untuk mengetahui cara menggunakan fitur-fitur belajar interaktif di aplikasi ini.</p>
              </div>
            ),
            placement: 'center',
            disableBeacon: true,
          },
          {
            target: '#tour-first-word',
            content: (
              <div className="text-left text-sm opacity-90">
                <p className="mb-2"><strong className="text-primary">Klik 1x</strong> pada kata bahasa Arab untuk menampilkan atau menyembunyikan bantuan interaktif (harakat, terjemahan, simbol logat, dll).</p>
                <p><strong className="text-primary">Klik 2x</strong> untuk melihat analisis gramatikal (I'rab) dari kata tersebut secara lengkap jika tersedia.</p>
              </div>
            ),
            placement: 'bottom',
          }
        ];

        const isMobile = window.innerWidth < 768;

        if (isMobile) {
          if (document.querySelector('#tour-mobile-toc')) {
            dynamicSteps.push({
              target: '#tour-mobile-toc',
              content: 'Ketuk ikon menu ini untuk menampilkan Daftar Isi dan berpindah antar bab materi.',
              placement: 'bottom-start',
            });
          }
          if (document.querySelector('#tour-mobile-settings')) {
            dynamicSteps.push({
              target: '#tour-mobile-settings',
              content: 'Di layar kecil, seluruh Alat Bantu Visual (Harakat, Terjemah, Simbol Logat), Mode Evaluasi, serta Kustomisasi Font ada di dalam tombol Pengaturan ini.',
              placement: 'bottom-end',
            });
          }
        } else {
          dynamicSteps.push({
            target: '#tour-harakat',
            content: 'Aktifkan mode ini untuk memunculkan harakat saat Anda mengklik sebuah kata.',
            placement: 'bottom',
          });
          
          dynamicSteps.push({
            target: '#tour-translation',
            content: 'Aktifkan mode ini untuk memunculkan terjemahan per kata saat diklik.',
            placement: 'bottom',
          });

          if (document.querySelector('#tour-ngalogat')) {
            dynamicSteps.push({
              target: '#tour-ngalogat',
              content: 'Aktifkan mode ini untuk menampilkan simbol rumus pesantren tradisional (simbol logat).',
              placement: 'bottom',
            });
          }
          
          if (document.querySelector('#tour-pegon')) {
            dynamicSteps.push({
              target: '#tour-pegon',
              content: 'Aktifkan mode ini untuk menampilkan terjemahan aksara Pegon tradisional di atas teks Arab.',
              placement: 'bottom',
            });
          }

          if (document.querySelector('#tour-show-all')) {
            dynamicSteps.push({
              target: '#tour-show-all',
              content: 'Gunakan tombol ini untuk langsung menampilkan keseluruhan teks terjemahan paragraf secara utuh.',
              placement: 'bottom',
            });
          }

          if (document.querySelector('#tour-tasykil')) {
            dynamicSteps.push({
              target: '#tour-tasykil',
              content: 'Uji kemampuan Anda dengan menebak harakat kalimat secara interaktif menggunakan Mode Tasykil.',
              placement: 'bottom',
            });
          }

          if (document.querySelector('#tour-quiz')) {
            dynamicSteps.push({
              target: '#tour-quiz',
              content: 'Kerjakan kuis latihan untuk mengevaluasi pemahaman Anda pada materi bab ini.',
              placement: 'bottom',
            });
          }

          dynamicSteps.push({
            target: '#tour-settings',
            content: 'Buka pengaturan ini untuk menyesuaikan ukuran teks, spasi, warna simbol logat, dan mengaktifkan Mode Fokus.',
            placement: 'bottom-end',
          });
        }

        setSteps(dynamicSteps);
        setRun(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleJoyrideCallback = (data) => {
    const { status, action, type } = data;
    const finishedStatuses = ['finished', 'skipped'];
    
    if (finishedStatuses.includes(status) || action === 'close' || type === 'tour:end') {
      localStorage.setItem('hasSeenTutorial', 'true');
      setRun(false);
    }
  };

  return (
    <Joyride
      callback={handleJoyrideCallback}
      continuous={true}
      run={run}
      scrollToFirstStep={true}
      scrollOffset={250}
      showProgress={false}
      showSkipButton={true}
      steps={steps}
      tooltipComponent={CustomTooltip}
    />
  );
};

export default Tutorial;
