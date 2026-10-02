import React, { useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, HelpCircle, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';

export const KuisCepat = ({
    soal = 'Pertanyaan kuis pemahaman...',
    tanya,
    pilihan = ['Pilihan A', 'Pilihan B', 'Pilihan C'],
    opsi,
    kunci = 0,
    kunciJawaban,
    penjelasan = '',
    pembahasan = ''
}) => {
    const questionText = tanya || soal;
    const rawOptions = opsi || pilihan;
    const optionsList = Array.isArray(rawOptions)
        ? rawOptions
        : String(rawOptions || '').split('|').map(s => s.trim()).filter(Boolean);

    const correctIndex = parseInt(kunciJawaban ?? kunci ?? 0, 10);
    const explanationText = pembahasan || penjelasan;

    const [selectedIdx, setSelectedIdx] = useState(null);
    const [isSubmitted, setIsSubmitted] = useState(false);

    const handleSelect = (idx) => {
        if (isSubmitted) return;
        setSelectedIdx(idx);
    };

    const handleSubmit = () => {
        if (selectedIdx === null) return;
        setIsSubmitted(true);
    };

    const handleReset = () => {
        setSelectedIdx(null);
        setIsSubmitted(false);
    };

    const isCorrect = selectedIdx === correctIndex;

    return (
        <div className="my-6 p-5 sm:p-6 rounded-3xl border border-primary/20 bg-card shadow-md space-y-4 not-prose">
            {/* Header Kuis */}
            <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-primary/10 text-primary">
                        <HelpCircle size={18} />
                    </span>
                    <div>
                        <h4 className="font-bold text-sm sm:text-base text-foreground">🎯 Kuis Uji Pemahaman</h4>
                        <p className="text-[11px] text-muted-foreground">Pilih satu jawaban yang paling tepat di bawah ini</p>
                    </div>
                </div>
                {isSubmitted && (
                    <button
                        type="button"
                        onClick={handleReset}
                        className="p-1.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition flex items-center gap-1 text-xs font-bold cursor-pointer"
                        title="Ulangi Kuis"
                    >
                        <RotateCcw size={13} />
                        <span className="hidden sm:inline">Ulangi</span>
                    </button>
                )}
            </div>

            {/* Teks Soal */}
            <div className="text-sm sm:text-base font-semibold text-foreground leading-relaxed">
                {questionText}
            </div>

            {/* Opsi Pilihan Jawaban */}
            <div className="space-y-2 pt-1">
                {optionsList.map((opt, idx) => {
                    const isSelected = selectedIdx === idx;
                    const isTargetCorrect = isSubmitted && idx === correctIndex;
                    const isTargetWrong = isSubmitted && isSelected && !isCorrect;

                    return (
                        <button
                            key={idx}
                            type="button"
                            onClick={() => handleSelect(idx)}
                            disabled={isSubmitted}
                            className={cn(
                                "w-full p-3.5 rounded-2xl border text-left text-xs sm:text-sm transition flex items-center justify-between gap-3 cursor-pointer",
                                !isSubmitted && isSelected
                                    ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                                    : !isSubmitted
                                        ? "border-border bg-muted/20 hover:bg-muted/50 text-foreground"
                                        : isTargetCorrect
                                            ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold"
                                            : isTargetWrong
                                                ? "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300 font-bold"
                                                : "border-border/60 bg-muted/10 opacity-50 text-muted-foreground"
                            )}
                        >
                            <div className="flex items-center gap-3">
                                <span className={cn(
                                    "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border",
                                    isSelected && !isSubmitted
                                        ? "bg-primary text-primary-foreground border-primary"
                                        : isTargetCorrect
                                            ? "bg-emerald-500 text-white border-emerald-500"
                                            : isTargetWrong
                                                ? "bg-rose-500 text-white border-rose-500"
                                                : "bg-background border-border text-muted-foreground"
                                )}>
                                    {String.fromCharCode(65 + idx)}
                                </span>
                                <span>{opt}</span>
                            </div>

                            {isSubmitted && isTargetCorrect && (
                                <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                            )}
                            {isSubmitted && isTargetWrong && (
                                <XCircle size={18} className="text-rose-500 shrink-0" />
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Tombol Periksa Jawaban */}
            {!isSubmitted ? (
                <div className="pt-2 flex justify-end">
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={selectedIdx === null}
                        className="px-5 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl shadow-xs transition disabled:opacity-40 cursor-pointer"
                    >
                        Periksa Jawaban
                    </button>
                </div>
            ) : (
                /* Feedback & Pembahasan */
                <div className={cn(
                    "p-4 rounded-2xl border text-xs sm:text-sm space-y-2 animate-in fade-in duration-300",
                    isCorrect
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-950 dark:text-emerald-100"
                        : "bg-rose-500/10 border-rose-500/30 text-rose-950 dark:text-rose-100"
                )}>
                    <div className="flex items-center gap-2 font-bold">
                        {isCorrect ? (
                            <>
                                <Sparkles size={16} className="text-emerald-500" />
                                <span>Masya Allah, Jawaban Anda Benar! 🎉</span>
                            </>
                        ) : (
                            <>
                                <XCircle size={16} className="text-rose-500" />
                                <span>Jawaban Kurang Tepat. Jawaban yang benar adalah {String.fromCharCode(65 + correctIndex)}.</span>
                            </>
                        )}
                    </div>

                    {explanationText && (
                        <div className="pt-1.5 text-xs text-muted-foreground border-t border-current/15 leading-relaxed">
                            <strong>💡 Pembahasan:</strong> {explanationText}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default {
    id: 'kuis-cepat',
    name: '🎯 Kuis Uji Pemahaman',
    icon: '🎯',
    category: 'Interaktif',
    type: 'component',
    scope: ['syarah', 'translation', 'general'],
    description: 'Komponen kuis interaktif pilihan ganda untuk latihan santri.',
    component: KuisCepat,
    content: `<KuisCepat
  soal="Berapakah jumlah rukun wudhu yang wajib dipenuhi menurut madzhab Syafi'i?"
  pilihan={["4 Perkara", "6 Perkara (Niat, Wajah, Tangan, Kepala, Kaki, Tertib)", "8 Perkara", "10 Perkara"]}
  kunci={1}
  penjelasan="Rukun wudhu ada 6 perkara sebagaimana termaktub dalam matan: Niat saat membasuh muka, membasuh seluruh wajah, membasuh kedua tangan hingga siku, mengusap sebagian kepala, membasuh kedua kaki hingga mata kaki, dan tertib."
/>`
};
