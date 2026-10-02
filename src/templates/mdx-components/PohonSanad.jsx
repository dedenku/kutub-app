import React from 'react';
import { BookOpen } from 'lucide-react';

export const PohonSanad = ({
    pengarang = 'Al-Qadhi Abu Syuja\' (w. 593 H)',
    sanad = 'Imam Asy-Syafi\'i → Imam Malik → Nafi\' → Ibnu Umar → Rasulullah ﷺ'
}) => {
    const list = typeof sanad === 'string' ? sanad.split('→').map(s => s.trim()) : (Array.isArray(sanad) ? sanad : []);

    return (
        <div className="my-6 p-5 sm:p-6 rounded-3xl border border-primary/20 bg-card shadow-md space-y-4 not-prose">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
                <span className="p-2 rounded-xl bg-primary/10 text-primary">
                    <BookOpen size={18} />
                </span>
                <div>
                    <h4 className="font-bold text-sm sm:text-base text-foreground">📜 Transmisi Sanad Keilmuan</h4>
                    <p className="text-[11px] text-muted-foreground">{pengarang}</p>
                </div>
            </div>

            <div className="flex flex-col items-center space-y-2 py-2">
                {list.map((node, i) => (
                    <React.Fragment key={i}>
                        <div className="w-full max-w-md p-3 rounded-2xl bg-muted/40 border border-border text-center font-bold text-xs sm:text-sm text-foreground shadow-2xs">
                            {node}
                        </div>
                        {i < list.length - 1 && (
                            <div className="text-primary font-bold text-sm">↓</div>
                        )}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
};

export default {
    id: 'pohon-sanad',
    name: '📜 Bagan Sanad & Silsilah',
    icon: '📜',
    category: 'Sanad',
    type: 'component',
    scope: ['syarah', 'general'],
    description: 'Diagram vertikal transmisi sanad keilmuan.',
    component: PohonSanad,
    content: `<PohonSanad
  pengarang="Al-Qadhi Abu Syuja' (w. 593 H)"
  sanad="Al-Qadhi Abu Syuja' → Aimmatul Fuqaha Syafi'iyyah → Al-Imam Muhammad bin Idris Asy-Syafi'i → Al-Imam Malik bin Anas → Nafi' Maula Ibnu Umar → Sayyidina Abdullah bin Umar → Sayyiduna MUHAMMAD Rasulullah ﷺ"
/>`
};
