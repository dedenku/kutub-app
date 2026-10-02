import React, { useState } from 'react';
import { HelpCircle, ChevronDown, BookMarked } from 'lucide-react';
import { cn } from '../../lib/utils';

export const TanyaJawab = ({
    tanya = 'Pertanyaan fiqih...',
    soal,
    jawab = 'Jawaban penjelasan hukum...',
    jawaban,
    maraji = 'Referensi Kitab...',
    referensi
}) => {
    const questionText = tanya || soal;
    const answerText = jawab || jawaban;
    const refText = maraji || referensi;
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="my-5 rounded-2xl border border-border bg-card shadow-xs overflow-hidden not-prose">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full p-4 text-left font-bold flex items-center justify-between gap-3 hover:bg-muted/40 transition cursor-pointer"
            >
                <div className="flex items-center gap-3">
                    <span className="p-1.5 rounded-xl bg-primary/10 text-primary shrink-0">
                        <HelpCircle size={16} />
                    </span>
                    <span className="text-xs sm:text-sm text-foreground">{questionText}</span>
                </div>
                <ChevronDown size={18} className={cn("text-muted-foreground transition-transform duration-200 shrink-0", isOpen && "rotate-180")} />
            </button>

            {isOpen && (
                <div className="p-4 sm:p-5 border-t border-border bg-muted/10 space-y-3 animate-in fade-in duration-200">
                    <div className="text-xs sm:text-sm leading-relaxed text-foreground/90">
                        {answerText}
                    </div>
                    {refText && (
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-primary pt-2 border-t border-border/60">
                            <BookMarked size={13} />
                            <span>Maraji': {refText}</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default {
    id: 'tanya-jawab',
    name: '❓ Tanya Jawab Kasus Fiqih',
    icon: '❓',
    category: 'Fatwa',
    type: 'component',
    scope: ['syarah', 'translation', 'general'],
    description: 'Kotak studi kasus accordion tanya jawab fiqih.',
    component: TanyaJawab,
    content: `<TanyaJawab
  tanya="Bagaimana hukum menggunakan cat kuku (kutek) sebelum berwudhu?"
  jawab="Tidak sah wudhunya jika cat tersebut membentuk lapisan yang menghalangi (ha'il) sampainya air ke kuku."
  maraji="Kasyifatus Saja Syarah Safinatun Naja hal. 22"
/>`
};
