import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
    Info, 
    Lightbulb, 
    Sparkles, 
    BookMarked, 
    Scale, 
    AlertTriangle 
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { arabicRatio, extractNodeText } from '../../utils/arabic';
import { INTERACTIVE_COMPONENTS } from '../editor/markdown-studio/templates';

// Definisi konfigurasi Callout Islami
const CALLOUT_CONFIGS = {
    faidah: {
        icon: Sparkles,
        title: 'Faedah & Kaidah Hukum',
        boxClass: 'bg-emerald-500/10 border-emerald-500/50 text-emerald-950 dark:text-emerald-100',
        badgeClass: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        iconClass: 'text-emerald-600 dark:text-emerald-400'
    },
    dalil: {
        icon: BookMarked,
        title: 'Dalil Pokok & Dasar Hukum',
        boxClass: 'bg-amber-500/10 border-amber-500/50 text-amber-950 dark:text-amber-100',
        badgeClass: 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30',
        iconClass: 'text-amber-600 dark:text-amber-400'
    },
    khilaf: {
        icon: Scale,
        title: 'Perbedaan Pendapat (Khilafiyah)',
        boxClass: 'bg-purple-500/10 border-purple-500/50 text-purple-950 dark:text-purple-100',
        badgeClass: 'bg-purple-500/20 text-purple-700 dark:text-purple-300 border-purple-500/30',
        iconClass: 'text-purple-600 dark:text-purple-400'
    },
    tanbih: {
        icon: AlertTriangle,
        title: 'Peringatan & Perhatian (Tanbih)',
        boxClass: 'bg-rose-500/10 border-rose-500/50 text-rose-950 dark:text-rose-100',
        badgeClass: 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/30',
        iconClass: 'text-rose-600 dark:text-rose-400'
    },
    tip: {
        icon: Lightbulb,
        title: 'Tips & Rumus Menghafal',
        boxClass: 'bg-teal-500/10 border-teal-500/50 text-teal-950 dark:text-teal-100',
        badgeClass: 'bg-teal-500/20 text-teal-700 dark:text-teal-300 border-teal-500/30',
        iconClass: 'text-teal-600 dark:text-teal-400'
    },
    note: {
        icon: Info,
        title: 'Catatan Penjelasan',
        boxClass: 'bg-blue-500/10 border-blue-500/50 text-blue-950 dark:text-blue-100',
        badgeClass: 'bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-500/30',
        iconClass: 'text-blue-600 dark:text-blue-400'
    }
};

function detectCalloutType(rawText = '') {
    const text = rawText.trim();
    if (/^\[!(faidah|faedah)\]/i.test(text) || /^💡\s*\*\*(faidah|faedah)/i.test(text)) {
        return 'faidah';
    }
    if (/^\[!dalil\]/i.test(text) || /^📜\s*\*\*dalil/i.test(text)) {
        return 'dalil';
    }
    if (/^\[!khilaf\]/i.test(text) || /^⚖️\s*\*\*khilaf/i.test(text)) {
        return 'khilaf';
    }
    if (/^\[!(tanbih|warning|caution)\]/i.test(text) || /^⚠️\s*\*\*tanbih/i.test(text)) {
        return 'tanbih';
    }
    if (/^\[!tip\]/i.test(text) || /^📌\s*\*\*(tip|rumus|catatan)/i.test(text)) {
        return 'tip';
    }
    if (/^\[!note\]/i.test(text)) {
        return 'note';
    }
    return null;
}

const createMarkdownComponents = () => ({
    h1: ({ node, className, ...props }) => (
        <h1 
            dir="auto"
            className={cn(
                "font-bold text-primary mt-6 mb-3 pb-2 border-b border-border/60 first:mt-0 font-sans tracking-tight",
                className
            )}
            style={{ fontSize: 'calc(var(--full-translation-size, 1.05rem) * 1.55)', lineHeight: '1.4' }}
            {...props} 
        />
    ),
    h2: ({ node, className, ...props }) => (
        <h2 
            dir="auto"
            className={cn(
                "font-bold text-foreground mt-5 mb-2.5 font-sans tracking-tight",
                className
            )}
            style={{ fontSize: 'calc(var(--full-translation-size, 1.05rem) * 1.32)', lineHeight: '1.4' }}
            {...props} 
        />
    ),
    h3: ({ node, className, ...props }) => (
        <h3 
            dir="auto"
            className={cn(
                "font-semibold text-primary/90 mt-4 mb-2 font-sans",
                className
            )}
            style={{ fontSize: 'calc(var(--full-translation-size, 1.05rem) * 1.15)', lineHeight: '1.4' }}
            {...props} 
        />
    ),
    p: ({ node, className, ...props }) => (
        <p 
            dir="auto"
            className={cn(
                "leading-relaxed text-foreground/90 mb-4 font-sans tracking-normal transition-all duration-200",
                className
            )}
            style={{ fontSize: 'var(--full-translation-size, 1.05rem)', lineHeight: '1.85' }} 
            {...props} 
        />
    ),
    blockquote: ({ node, className, children, ...props }) => {
        const rawText = extractNodeText(node);
        const calloutType = detectCalloutType(rawText);

        if (calloutType && CALLOUT_CONFIGS[calloutType]) {
            const config = CALLOUT_CONFIGS[calloutType];
            const Icon = config.icon;

            return (
                <div 
                    dir="auto"
                    className={cn(
                        "my-5 p-4 sm:p-5 rounded-2xl border transition-all duration-200 shadow-2xs space-y-2 not-prose",
                        config.boxClass,
                        className
                    )}
                >
                    <div className="flex items-center gap-2 pb-1.5 border-b border-current/15">
                        <span className={cn("p-1.5 rounded-lg border", config.badgeClass)}>
                            <Icon size={15} className={config.iconClass} />
                        </span>
                        <span className="font-bold text-xs sm:text-sm tracking-wide">
                            {config.title}
                        </span>
                    </div>
                    <div className="pt-1 text-xs sm:text-sm leading-relaxed">
                        {children}
                    </div>
                </div>
            );
        }

        const isArabic = arabicRatio(rawText) > 0.4;

        return (
            <blockquote 
                dir={isArabic ? 'rtl' : 'auto'}
                className={cn(
                    "my-4 p-4 rounded-xl border-s-4 transition-colors",
                    isArabic
                        ? "border-primary bg-primary/[0.06] dark:bg-primary/[0.12] text-right font-arabic text-xl md:text-2xl font-bold text-primary leading-loose not-italic"
                        : "border-primary bg-primary/[0.04] dark:bg-primary/[0.08] text-start font-sans italic text-foreground/85 leading-relaxed",
                    className
                )}
                style={!isArabic ? { fontSize: 'var(--full-translation-size, 1.05rem)', lineHeight: '1.75' } : undefined}
                {...props}
            >
                {children}
            </blockquote>
        );
    },
    ul: ({ node, className, ...props }) => (
        <ul 
            dir="auto"
            className={cn(
                "list-disc ps-6 mb-4 space-y-2 text-foreground/90 font-sans",
                className
            )}
            style={{ fontSize: 'var(--full-translation-size, 1.05rem)', lineHeight: '1.75' }} 
            {...props} 
        />
    ),
    ol: ({ node, className, ...props }) => (
        <ol 
            dir="auto"
            className={cn(
                "list-decimal ps-6 mb-4 space-y-2 text-foreground/90 font-sans",
                className
            )}
            style={{ fontSize: 'var(--full-translation-size, 1.05rem)', lineHeight: '1.75' }} 
            {...props} 
        />
    ),
    li: ({ node, className, ...props }) => (
        <li 
            dir="auto"
            className={cn("leading-relaxed", className)} 
            {...props} 
        />
    ),
    table: ({ node, className, ...props }) => (
        <div className="overflow-x-auto my-6 rounded-xl border border-border shadow-xs not-prose">
            <table 
                dir="auto"
                className={cn("w-full text-left border-collapse font-sans", className)} 
                style={{ fontSize: 'calc(var(--full-translation-size, 1.05rem) * 0.9)' }} 
                {...props} 
            />
        </div>
    ),
    thead: ({ node, className, ...props }) => (
        <thead className={cn("bg-muted/80 text-foreground border-b border-border font-bold", className)} {...props} />
    ),
    tbody: ({ node, className, ...props }) => (
        <tbody className={cn("divide-y divide-border/60 bg-card", className)} {...props} />
    ),
    tr: ({ node, className, ...props }) => (
        <tr className={cn("hover:bg-muted/30 transition-colors", className)} {...props} />
    ),
    th: ({ node, className, ...props }) => (
        <th scope="col" className={cn("p-3.5 font-bold border-b border-border text-foreground", className)} {...props} />
    ),
    td: ({ node, className, ...props }) => (
        <td className={cn("p-3.5 text-foreground/90 align-top", className)} {...props} />
    )
});

const defaultMarkdownComponents = createMarkdownComponents();

/**
 * Parser pintar untuk memecah teks Markdown dan menyisipkan Komponen React Interaktif
 */
function parseInteractiveSegments(rawMarkdown = '') {
    if (!rawMarkdown) return [];

    // Regex untuk mencocokkan tag JSX mandiri <ComponentName ... />
    const componentRegex = /<([A-Z][a-zA-Z0-9_]*)([^>]*?)\/?>/gs;
    const segments = [];
    let lastIndex = 0;
    let match;

    while ((match = componentRegex.exec(rawMarkdown)) !== null) {
        const fullMatch = match[0];
        const compName = match[1];
        const rawPropsStr = match[2];
        const matchIndex = match.index;

        // Ambil potongan teks markdown sebelum tag komponen ini
        if (matchIndex > lastIndex) {
            const textPart = rawMarkdown.slice(lastIndex, matchIndex);
            if (textPart.trim()) {
                segments.push({ type: 'markdown', content: textPart });
            }
        }

        // Cek apakah komponen ini terdaftar di INTERACTIVE_COMPONENTS
        const Comp = INTERACTIVE_COMPONENTS[compName] || INTERACTIVE_COMPONENTS[compName.toLowerCase()];

        if (Comp) {
            // Parse props dari atribut JSX
            const parsedProps = {};
            const propRegex = /([a-zA-Z0-9_]+)=(?:"([^"]*)"|'([^']*)'|{([\s\S]*?)})/g;
            let pMatch;
            while ((pMatch = propRegex.exec(rawPropsStr)) !== null) {
                const pKey = pMatch[1];
                let pVal = pMatch[2] ?? pMatch[3] ?? pMatch[4];
                if (pVal !== undefined) {
                    const trimmed = pVal.trim();
                    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
                        try {
                            pVal = JSON.parse(trimmed.replace(/'/g, '"'));
                        } catch (e) {
                            // Fallback jika bukan valid JSON murni
                            pVal = trimmed.replace(/^\[|\]$/g, '').split(',').map(s => s.trim().replace(/^["']|["']$/g, ''));
                        }
                    } else if (!isNaN(trimmed) && trimmed !== '') {
                        pVal = Number(trimmed);
                    }
                    parsedProps[pKey] = pVal;
                }
            }

            segments.push({
                type: 'component',
                Component: Comp,
                props: parsedProps,
                key: `comp-${compName}-${matchIndex}`
            });
        } else {
            // Jika bukan komponen terdaftar, biarkan sebagai markdown
            segments.push({ type: 'markdown', content: fullMatch });
        }

        lastIndex = matchIndex + fullMatch.length;
    }

    if (lastIndex < rawMarkdown.length) {
        const remaining = rawMarkdown.slice(lastIndex);
        if (remaining.trim()) {
            segments.push({ type: 'markdown', content: remaining });
        }
    }

    return segments;
}

const FullTranslation = ({ text, isVisible = true, variant = 'card' }) => {
    if (!isVisible || !text) {
        return null;
    }

    const segments = parseInteractiveSegments(text);

    const content = (
        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-4">
            {segments.map((seg, idx) => {
                if (seg.type === 'component') {
                    const LiveComp = seg.Component;
                    return <LiveComp key={seg.key || idx} {...seg.props} />;
                }
                return (
                    <ReactMarkdown 
                        key={idx} 
                        remarkPlugins={[remarkGfm]} 
                        components={defaultMarkdownComponents}
                    >
                        {seg.content}
                    </ReactMarkdown>
                );
            })}
        </div>
    );

    if (variant === 'embedded') {
        return (
            <div className="w-full">
                {content}
            </div>
        );
    }

    return (
        <div className="w-full max-w-4xl mx-auto my-4 animate-in fade-in duration-300">
            <div className="p-6 sm:p-8 rounded-2xl bg-card border border-primary/20 shadow-xs relative overflow-hidden">
                {content}
            </div>
        </div>
    );
};

export default FullTranslation;
