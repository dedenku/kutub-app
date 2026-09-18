import { sheetToJson, readWorkbook, removeHarakat, generatePreview, checkHasFeatures } from './studioUtils';

const getSheetCaseInsensitive = (wb, aliases) => {
    if (!wb || !wb.Sheets) return null;
    const names = Array.isArray(aliases) ? aliases : [aliases];
    for (const alias of names) {
        const cleanAlias = alias.toLowerCase().trim();
        const foundKey = Object.keys(wb.Sheets).find(
            k => k.toLowerCase().trim() === cleanAlias
        );
        if (foundKey) return wb.Sheets[foundKey];
    }
    return null;
};

export const parseExcelToLesson = async (file) => {
    const workbook = await readWorkbook(file);

    // 1. Parse Info Sheet
    let lessonMetadata = {
        title: "Imported Lesson",
        titleArabic: "درس مستورد",
        level: "Ibtida’i",
        fullTranslation: "",
        reference: "",
        contributor: "",
        isAiAssisted: false
    };

    const infoSheet = getSheetCaseInsensitive(workbook, ['Info', 'Informasi', 'Information', 'Metadata']);
    if (infoSheet) {
        const infoData = sheetToJson(infoSheet);
        infoData.forEach(row => {
            const key = (row[0] || '').toLowerCase().trim();
            const value = row[1] || '';
            if (key.includes('judul latin')) lessonMetadata.title = value;
            if (key.includes('judul arab')) lessonMetadata.titleArabic = value;
            if (key.includes('level')) {
                let level = value.toLowerCase().trim();
                if (level.includes('ibtida')) lessonMetadata.level = "Ibtida’i";
                else if (level.includes('mutawas')) lessonMetadata.level = "Mutawassit";
                else if (level.includes('mutaqad')) lessonMetadata.level = "Mutaqaddim";
            }
            if (key.includes('ai-assisted') || key.includes('ai assisted') || key.includes('ai')) {
                const val = value.toString().toLowerCase().trim();
                lessonMetadata.isAiAssisted = val === 'ya' || val === 'true' || val === 'yes' || val === '1' || val === 'ai-assisted';
            }
            if (key.includes('terjemahan lengkap')) lessonMetadata.fullTranslation = value;
            if (key.includes('referensi') || key.includes('sumber') || key.includes('reference')) lessonMetadata.reference = value;
            if (key.includes('kontributor') || key.includes('contributor') || key.includes('penyusun')) lessonMetadata.contributor = value;
        });
    }

    // 2. Parse Materi Sheet
    const textData = [];
    let currentParagraph = [];
    const materiSheet = getSheetCaseInsensitive(workbook, ['Materi', 'Material', 'Konten', 'Content', 'Text', 'Teks']) 
        || (workbook.SheetNames.length === 1 ? workbook.Sheets[workbook.SheetNames[0]] : null);

    if (!materiSheet) {
        throw new Error('File Excel tidak valid. Gagal menemukan Sheet "Materi" (atau "MATERI").');
    }

    if (materiSheet) {
        const rows = sheetToJson(materiSheet);
        
        if (!rows || rows.length < 2) {
            throw new Error('Sheet "Materi" kosong atau tidak memiliki baris data di bawah header.');
        }

        // Header mapping (Default to new layout: A=Arab, B=Latin, C=Simbol Logat, D=Pegon, E=Irab, F=Tasykil, G=Kamus)
        const colMap = {
            arabic: 0,
            translation: 1,
            simbolLogat: 2,
            pegon: 3,
            irab: 4,
            tasykil: 5,
            kamus: 6
        };

        const headerRow = rows[0] || [];
        if (Array.isArray(headerRow)) {
            headerRow.forEach((colName, idx) => {
                const name = (colName || '').toString().toLowerCase().trim();
                if (name.includes('berharakat') || name.includes('arab') || name.includes('teks')) colMap.arabic = idx;
                else if (name.includes('terjemah') && !name.includes('pegon')) colMap.translation = idx;
                else if (name.includes('logat') || name.includes('rumuz') || name.includes('simbol_logat') || name.includes('nga_logat') || name.includes('simbol')) colMap.simbolLogat = idx;
                else if (name.includes('pegon') || name.includes('gandul')) colMap.pegon = idx;
                else if (name.includes('irab') || name.includes('i\'rab')) colMap.irab = idx;
                else if (name.includes('tasykil') || name.includes('harakat_option')) colMap.tasykil = idx;
                else if (name.includes('kamus') || name.includes('penjelasan') || name.includes('keterangan')) colMap.kamus = idx;
            });
        }

        // Skip header (row 0)
        let emptyRowCount = 0;
        let inSyairMode = false;

        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            const rawArabic = (row && row[colMap.arabic]) || "";
            const arabicStr = typeof rawArabic === 'string' ? rawArabic.trim() : rawArabic.toString().trim();

            if (!arabicStr) {
                emptyRowCount++;
                continue;
            }

            // Detect Sya'ir control tags
            if (arabicStr === '[SYAIR]') {
                inSyairMode = true;
                continue;
            }
            if (arabicStr === '[/SYAIR]') {
                inSyairMode = false;
                continue;
            }
            if (arabicStr === '||' || arabicStr === '|*|') {
                currentParagraph.push({
                    berharakat: arabicStr,
                    gundul: arabicStr,
                    isShatrDivider: true,
                    isDecoratedShatr: arabicStr === '|*|',
                    isSyair: true
                });
                continue;
            }
            if (arabicStr === '||||') {
                currentParagraph.push({
                    berharakat: '||||',
                    gundul: '||||',
                    isBaitDivider: true,
                    isSyair: true
                });
                continue;
            }

            // If we have content and we found 2+ empty rows before it, start a new paragraph
            if (emptyRowCount >= 2) {
                if (currentParagraph.length > 0) {
                    textData.push(currentParagraph);
                    currentParagraph = [];
                }
            }

            const isNewLine = emptyRowCount === 1 && (textData.length > 0 || currentParagraph.length > 0);
            emptyRowCount = 0;

            const translation = row[colMap.translation] || "";
            const simbolLogatRaw = row[colMap.simbolLogat] || "";
            const pegonRaw = row[colMap.pegon] || "";
            const irab = row[colMap.irab] || "";
            const tasykilRaw = row[colMap.tasykil] || "";
            const kamusRaw = row[colMap.kamus] || "";

            // Parse Simbol Logat: "utawi:top-right;iku:top-left" or "[م]:top-right;[فا]:top-left"
            const simbol_logat = [];
            if (simbolLogatRaw) {
                const parts = simbolLogatRaw.toString().split(';');
                parts.forEach(part => {
                    const colonIdx = part.lastIndexOf(':');
                    if (colonIdx !== -1) {
                        const symbol = part.substring(0, colonIdx).trim();
                        const position = part.substring(colonIdx + 1).trim();
                        if (symbol && position) {
                            simbol_logat.push({ symbol, position });
                        }
                    } else {
                        const [symbol, position] = part.split(':').map(s => (s || '').trim());
                        if (symbol && position) {
                            simbol_logat.push({ symbol, position });
                        }
                    }
                });
            }

            // Parse Tasykil Options: "opt1,opt2"
            const tasykil_options = tasykilRaw ? typeof tasykilRaw === 'string' ? tasykilRaw.split(',').map(s => s.trim()).filter(s => s) : [] : [];

            currentParagraph.push({
                berharakat: arabicStr,
                gundul: removeHarakat(arabicStr),
                isNewLine: isNewLine,
                terjemahan: translation,
                simbol_logat: simbol_logat,
                nga_logat: simbol_logat,
                pegon: typeof pegonRaw === 'string' ? pegonRaw.trim() : (pegonRaw ? pegonRaw.toString().trim() : ''),
                irab: irab,
                link: '',
                kamus: typeof kamusRaw === 'string' ? kamusRaw.trim() : (kamusRaw ? kamusRaw.toString().trim() : ''),
                tasykil_options: tasykil_options,
                isSyair: inSyairMode
            });
        }
        if (currentParagraph.length > 0) textData.push(currentParagraph);
    }
    
    if (textData.length === 0) {
        throw new Error('File tidak memiliki struktur teks Arab yang valid. Harap perhatikan format Kolom A pada Sheet Materi.');
    }

    // 3. Parse Kuis Sheet
    const quizData = [];
    const kuisSheet = getSheetCaseInsensitive(workbook, ['Kuis', 'Quiz', 'Soal', 'Questions']);
    if (kuisSheet) {
        const rows = sheetToJson(kuisSheet);
        // Header: question, context, opt1, opt2, opt3, opt4, correct, explanation
        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            if (!row || !row[0]) continue;

            const question = row[0];
            const context = row[1] || "";
            const options = [row[2], row[3], row[4], row[5]].filter(o => o !== undefined && o !== "");
            const correctAnswer = parseInt(row[6] || "0");
            const explanation = row[7] || "";

            quizData.push({
                question,
                context,
                options,
                correctAnswer,
                explanation
            });
        }
    }

    const { hasIrab, hasQuiz, hasPegon } = checkHasFeatures(textData, quizData);

    return {
        id: `import-${Date.now()}`,
        ...lessonMetadata,
        textData: textData,
        quizData: quizData,
        preview: generatePreview(textData),
        hasIrab,
        hasQuiz,
        hasPegon,
        path: '' // Will be set on save if needed
    };
};
