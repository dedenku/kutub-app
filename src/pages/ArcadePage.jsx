import React, { useState, useEffect, useMemo, useContext, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gamepad2, LogIn, Sparkles, ArrowLeft } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppContext } from '../contexts/AppContext';
import { fetchArcadeSentences, getInitialArcadeSentences } from '../services/arcadeQuestionService';
import { buildGerbangPoolFromSentences } from '../utils/gerbangIrabAdapter';

const GerbangIrabGame = React.lazy(() => import('../components/arcade/GerbangIrabGame'));

const ArcadePage = () => {
  const navigate = useNavigate();
  const { user, isLoading: authLoading, signInWithGoogle } = useAuth();
  const { systemConfig } = useContext(AppContext);

  const [sentences, setSentences] = useState(() => getInitialArcadeSentences());

  const isArcadeEnabled = systemConfig?.quizConfig?.enableArcadeQuiz !== false;

  useEffect(() => {
    let cancelled = false;
    fetchArcadeSentences()
      .then((list) => {
        if (!cancelled && Array.isArray(list) && list.length > 0) {
          setSentences(list);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const pool = useMemo(() => buildGerbangPoolFromSentences(sentences), [sentences]);

  if (!isArcadeEnabled) {
    return (
      <div className="max-w-lg mx-auto py-16 px-4 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center mx-auto">
          <Gamepad2 className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-extrabold text-foreground">Mode Arcade Sedang Dinonaktifkan</h1>
        <p className="text-sm text-muted-foreground">
          Administrator sedang menonaktifkan fitur game Gerbang I&apos;rab untuk sementara waktu.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition cursor-pointer"
        >
          Kembali ke Perpustakaan
        </button>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
        <span className="text-xs font-medium">Memeriksa sesi masuk...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-12 px-4">
        <div className="bg-card text-card-foreground border border-border rounded-3xl p-6 sm:p-8 shadow-xl text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <Gamepad2 className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
              <Sparkles className="w-3 h-3" />
              <span>Gratis untuk Semua Anggota</span>
            </div>
            <h1 className="text-2xl font-extrabold text-foreground">Gerbang I&apos;rab 3D</h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Latih refleks pengenalan jenis kata, kedudukan nahwu, dan status i&apos;rab secara interaktif. Masuk dengan akun Google Anda untuk mulai bermain gratis!
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full py-3 px-4 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk dengan Google</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full py-2.5 px-4 rounded-2xl bg-muted hover:bg-muted/80 text-foreground font-semibold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Perpustakaan</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
          <span className="text-xs font-medium">Memuat mesin 3D Gerbang I&apos;rab...</span>
        </div>
      }
    >
      <GerbangIrabGame
        pool={pool}
        title="Gerbang I'rab (Arcade)"
        subtitle="Pilih jalur gerbang yang tepat sebelum melewati santri. Gratis untuk seluruh user terdaftar."
        onExit={() => navigate('/')}
      />
    </Suspense>
  );
};

export default ArcadePage;
