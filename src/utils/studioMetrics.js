/**
 * Menghitung metrik kelengkapan naskah bab untuk editor Studio
 */
export const getChapterCompleteness = (lesson = {}) => {
    // Dukung flowingText.paragraphs maupun textData legacy
    const textData = lesson.flowingText?.paragraphs || lesson.textData || lesson.content?.text || [];
    const flatWords = textData.flat().filter(w => 
        w && !w.isNewLine && !w.isShatrDivider && !w.isBaitDivider && (w.berharakat || w.arab || w.arabic || w.gundul || w.text)
    );
    
    const totalWords = flatWords.length;
    const quizCount = (lesson.quizData || lesson.quiz || []).length;
    const hasFullTranslation = Boolean(lesson.fullTranslation?.trim() || lesson.content?.fullTranslation?.trim());
    const hasTitle = Boolean(lesson.title?.trim());
    const hasTitleArabic = Boolean(lesson.titleArabic?.trim());

    if (totalWords === 0) {
        if (lesson.isMdx || lesson.chapterType === 'mdx') {
            const hasMdx = Boolean(lesson.rawMdxContent?.trim() || lesson.content_mdx?.trim());
            return {
                totalWords: 0,
                translatedWords: 0,
                translationPercent: hasMdx ? 100 : 0,
                gandulPercent: 0,
                nahwuPercent: 0,
                quizCount,
                hasFullTranslation: true,
                isReady: hasTitle && hasMdx,
                score: (hasTitle ? 50 : 0) + (hasMdx ? 50 : 0)
            };
        }

        return {
            totalWords: 0,
            translatedWords: 0,
            translationPercent: 0,
            gandulPercent: 0,
            nahwuPercent: 0,
            quizCount,
            hasFullTranslation,
            isReady: false,
            score: (hasTitle ? 20 : 0) + (hasTitleArabic ? 20 : 0)
        };
    }

    const translatedWords = flatWords.filter(w => {
        const tr = typeof w.terjemahan === 'object' ? w.terjemahan?.indonesia : w.terjemahan;
        return (tr && tr.trim()) || (w.pegon && w.pegon.trim()) || (w.pegon_id && w.pegon_id.trim());
    }).length;

    const gandulWords = flatWords.filter(w => 
        (w.simbol_logat && (Array.isArray(w.simbol_logat) ? w.simbol_logat.length > 0 : w.simbol_logat.trim())) || 
        (w.simbolLogat && w.simbolLogat.trim()) || 
        (w.pegon && w.pegon.trim()) || 
        (w.pegon_id && w.pegon_id.trim()) ||
        (w.pegon_su && w.pegon_su.trim()) || 
        (w.pegon_jv && w.pegon_jv.trim()) ||
        (w.pegonSu && w.pegonSu.trim()) || 
        (w.pegonJv && w.pegonJv.trim())
    ).length;
    const nahwuWords = flatWords.filter(w => w.irab && w.irab.trim()).length;

    const translationPercent = Math.round((translatedWords / totalWords) * 100);
    const gandulPercent = Math.round((gandulWords / totalWords) * 100);
    const nahwuPercent = Math.round((nahwuWords / totalWords) * 100);

    let score = 0;
    if (hasTitle) score += 15;
    if (hasTitleArabic) score += 15;
    score += Math.round(translationPercent * 0.4);
    if (hasFullTranslation) score += 15;
    if (quizCount > 0) score += 15;

    const isReady = Boolean(
        hasTitle && 
        hasTitleArabic && 
        translationPercent >= 80 && 
        hasFullTranslation
    );

    return {
        totalWords,
        translatedWords,
        translationPercent,
        gandulPercent,
        nahwuPercent,
        quizCount,
        hasFullTranslation,
        isReady,
        score: Math.min(100, score)
    };
};

export const calculateChapterMetrics = getChapterCompleteness;

/**
 * Menghasilkan checklist kesiapan terbit untuk Sticky Topbar
 */
export const getReadinessChecklist = (lesson = {}) => {
    const c = getChapterCompleteness(lesson);
    const isMdx = lesson.isMdx || lesson.chapterType === 'mdx';

    if (isMdx) {
        const items = [
            { ok: !!lesson.title?.trim(), label: 'Judul bab Latin terisi' },
            { ok: !!lesson.titleArabic?.trim(), label: 'Judul Arab terisi' },
            { ok: Boolean(lesson.rawMdxContent?.trim() || lesson.content_mdx?.trim()), label: 'Naskah narasi / MDX terisi' }
        ];
        return {
            items,
            passedCount: items.filter(i => i.ok).length,
            totalCount: items.length
        };
    }

    const items = [
        { ok: !!lesson.title?.trim(), label: 'Judul bab Latin terisi' },
        { ok: !!lesson.titleArabic?.trim(), label: 'Judul Arab terisi' },
        { ok: c.totalWords > 0, label: 'Teks Arab tersedia (' + c.totalWords + ' kata)' },
        { ok: c.translationPercent >= 80, label: 'Terjemahan kata terisi (' + c.translationPercent + '%)', warn: c.translationPercent >= 80 && c.translationPercent < 100 },
        { ok: c.hasFullTranslation, label: 'Terjemahan lengkap bab terisi' },
        { ok: c.quizCount > 0, label: 'Soal kuis tersedia (' + c.quizCount + ' soal)', optional: true },
        { ok: c.gandulPercent > 0, label: 'Makna Gandul / Pegon terisi (' + c.gandulPercent + '%)', optional: true }
    ];

    return {
        items,
        passedCount: items.filter(i => i.ok).length,
        totalCount: items.length
    };
};
