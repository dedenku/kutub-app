import React from 'react';
import { Lock, Crown, LogIn, Sparkles, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const LockedChapterCard = ({ bookTitle, chapterTitle, onUnlock }) => {
    const { user, signInWithGoogle } = useAuth();

    return (
        <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-background to-background p-6 md:p-8 text-center my-6 shadow-md">
            {/* Background Glow */}
            <div className="absolute top-0 right-1/2 translate-x-1/2 -mt-12 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 max-w-md mx-auto flex flex-col items-center">
                {/* Lock Badge */}
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4 shadow-inner">
                    <Lock className="w-7 h-7" />
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold mb-2 border border-amber-500/20">
                    <Crown className="w-3.5 h-3.5" />
                    <span>Materi Khusus Kutub Pro</span>
                </div>

                <h3 className="text-xl font-bold text-foreground mb-1">
                    {chapterTitle}
                </h3>
                <p className="text-xs text-muted-foreground mb-6">
                    Bab ini merupakan bagian materi lanjutan dari <span className="font-semibold text-foreground">{bookTitle}</span>.
                </p>

                {/* Benefits List */}
                <div className="w-full bg-card/60 border border-border/80 rounded-xl p-4 mb-6 text-left text-xs space-y-2">
                    <div className="flex items-center gap-2 text-foreground/90">
                        <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                        <span>Akses 100% seluruh bab dan pasal lanjutan</span>
                    </div>
                    <div className="flex items-center gap-2 text-foreground/90">
                        <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                        <span>Makna gandul pegon miring & simbol nahwu lengkap</span>
                    </div>
                    <div className="flex items-center gap-2 text-foreground/90">
                        <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                        <span>Mode latihan tasykil & kuis pemahaman tanpa batas</span>
                    </div>
                </div>

                {/* Action Buttons */}
                {!user ? (
                    <button
                        onClick={signInWithGoogle}
                        className="w-full py-3 px-6 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-md active:scale-95"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24">
                            <path
                                fill="currentColor"
                                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            />
                            <path
                                fill="currentColor"
                                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            />
                            <path
                                fill="currentColor"
                                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                            />
                            <path
                                fill="currentColor"
                                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                            />
                        </svg>
                        <span>Masuk dengan Google untuk Membuka Akses</span>
                    </button>
                ) : (
                    <button
                        onClick={onUnlock}
                        className="w-full py-3 px-6 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-md active:scale-95"
                    >
                        <Crown className="w-4 h-4" />
                        <span>Buka Akses Kitab Ini Sekarang</span>
                    </button>
                )}
            </div>
        </div>
    );
};

export default LockedChapterCard;
