import * as XLSX from 'xlsx';

export function removeHarakat(text) {
    if (!text) return "";
    return text.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "");
}

export function downloadFile(content, fileName, contentType) {
    const a = document.createElement("a");
    const file = new Blob([content], { type: contentType });
    a.href = URL.createObjectURL(file);
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(a.href);
}

export function downloadJSON(data, fileName) {
    downloadFile(JSON.stringify(data, null, 2), fileName, "application/json");
}

export function exportLessonToXLSX(lessonData, fileName) {
    if (!lessonData) return false;

    try {
        const workbook = XLSX.utils.book_new();

        // 1. Sheet Info (Metadata Pelajaran)
        const infoRows = [
            ["Kunci", "Nilai"],
            ["Judul Latin", lessonData.title || ""],
            ["Judul Arab", lessonData.titleArabic || ""],
            ["Terjemahan Lengkap", lessonData.fullTranslation || ""],
            ["Referensi", lessonData.reference || lessonData.sumber || ""],
            
            ["Premium", lessonData.isPremium ? "TRUE" : "FALSE"],
            ["Kitab", lessonData.bookSlug || "matan-taqrib"]
        ];
        const infoSheet = XLSX.utils.aoa_to_sheet(infoRows);
        XLSX.utils.book_append_sheet(workbook, infoSheet, "Info");

        // 2. Sheet Materi (Naskah Per-Kata)
        const materiRows = [
            ["Teks Arab", "Terjemahan", "Simbol Logat", "Pegon Indonesia", "I'rab", "Opsi Tasykil", "Kamus", "Pegon Sunda", "Pegon Jawa"]
        ];

        const textList = lessonData.textData || lessonData.content?.text || [];
        if (Array.isArray(textList)) {
            textList.forEach((paragraph, pIndex) => {
                if (!Array.isArray(paragraph)) return;

                let inSyairBlock = false;

                paragraph.forEach((word) => {
                    if (word.isShatrDivider) {
                        materiRows.push([word.isDecoratedShatr ? "|*|" : "||"]);
                        return;
                    }

                    if (word.isBaitDivider) {
                        materiRows.push(["||||"]);
                        return;
                    }

                    if (word.isSyair && !inSyairBlock) {
                        materiRows.push(["[SYAIR]"]);
                        inSyairBlock = true;
                    } else if (!word.isSyair && inSyairBlock) {
                        materiRows.push(["[/SYAIR]"]);
                        inSyairBlock = false;
                    }

                    if (word.isTasykilBreak || (typeof word.gundul === 'string' && word.gundul.startsWith('[TASYKIL_BREAK'))) {
                        const title = word.tasykilBreakTitle || (word.gundul && word.gundul.includes(':') ? word.gundul.replace(/^\[TASYKIL_BREAK\s*:\s*/i, '').replace(/\]$/, '').trim() : '');
                        materiRows.push([title ? `[TASYKIL_BREAK: ${title}]` : '[TASYKIL_BREAK]']);
                        return;
                    }

                    if (word.isNewLine) {
                        // 1 baris kosong untuk line-break di dalam paragraf
                        materiRows.push([]);
                        return;
                    }

                    let arabic = word.berharakat || word.gundul || "";
                    if (word.isDecoratedTitle) {
                        arabic = `=== ${arabic} ===`;
                    } else if (word.isTitle) {
                        arabic = `--- ${arabic} ---`;
                    }

                    const translation = word.terjemahan || "";

                    // Format Simbol Logat: "م:top-right;فاعِل:top-left"
                    const simbolList = word.simbol_logat || [];
                    const simbolLogatStr = Array.isArray(simbolList)
                        ? simbolList
                            .filter(s => s && s.symbol)
                            .map(s => `${s.symbol}:${s.position || 'top-right'}`)
                            .join(';')
                        : "";

                    const pegonId = word.pegon_id || word.pegon || "";
                    const irab = word.irab || "";
                    const tasykilStr = Array.isArray(word.tasykil_options)
                        ? word.tasykil_options.join(',')
                        : (word.tasykil_options || "");
                    const kamus = word.kamus || "";
                    const pegonSu = word.pegon_su || "";
                    const pegonJv = word.pegon_jv || "";

                    materiRows.push([
                        arabic,
                        translation,
                        simbolLogatStr,
                        pegonId,
                        irab,
                        tasykilStr,
                        kamus,
                        pegonSu,
                        pegonJv
                    ]);
                });

                if (inSyairBlock) {
                    materiRows.push(["[/SYAIR]"]);
                    inSyairBlock = false;
                }

                // 2 baris kosong sebagai pemisah antar-paragraf
                if (pIndex < textList.length - 1) {
                    materiRows.push([]);
                    materiRows.push([]);
                }
            });
        }

        const materiSheet = XLSX.utils.aoa_to_sheet(materiRows);
        XLSX.utils.book_append_sheet(workbook, materiSheet, "Materi");

        // 3. Sheet Kuis (Evaluasi Pilihan Ganda)
        const quizRows = [
            ["question", "context", "opt1", "opt2", "opt3", "opt4", "correct", "explanation"]
        ];

        const quizList = lessonData.quizData || lessonData.quiz || lessonData.content?.quiz || [];
        if (Array.isArray(quizList) && quizList.length > 0) {
            quizList.forEach((q) => {
                quizRows.push([
                    q.question || "",
                    q.context || "",
                    q.options?.[0] || "",
                    q.options?.[1] || "",
                    q.options?.[2] || "",
                    q.options?.[3] || "",
                    q.correctAnswer !== undefined ? q.correctAnswer : 0,
                    q.explanation || ""
                ]);
            });
        }

        const kuisSheet = XLSX.utils.aoa_to_sheet(quizRows);
        XLSX.utils.book_append_sheet(workbook, kuisSheet, "Kuis");

        // Nama file unduhan
        let cleanName = (fileName || lessonData.title || "pelajaran").toString();
        cleanName = cleanName.replace(/\.json$/i, '').replace(/\.xlsx$/i, '');
        const downloadName = `${cleanName}.xlsx`;

        XLSX.writeFile(workbook, downloadName);
        return true;
    } catch (err) {
        console.error("Gagal export materi ke XLSX:", err);
        return false;
    }
}

export const copyToClipboard = async (text) => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (err) {
        console.error('Failed to copy: ', err);
        return false;
    }
};

export const readWorkbook = async (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const workbook = XLSX.read(e.target.result, { type: 'binary' });
                resolve(workbook);
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = (err) => reject(err);
        reader.readAsBinaryString(file);
    });
};

export const sheetToJson = (sheet) => {
    return XLSX.utils.sheet_to_json(sheet, { header: 1 });
};
