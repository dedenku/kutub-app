import React, { useState, useEffect, useContext, useMemo, useRef, useLayoutEffect, useCallback } from 'react';
import { AppContext } from '../../contexts/AppContext';
import useSoundEffect from '../../hooks/useSoundEffect';
import ConfirmationModal from '../ui/ConfirmationModal';
import { resolveWordIrabDisplay } from '../../utils/erabExcelUtils';
import { ChevronLeft, ChevronRight, Flame, RotateCcw, CheckCircle2, XCircle, ArrowRight, Bookmark, ArrowUp } from 'lucide-react';

/**
 * Hapus format simbol logat internal dari teks Arab agar tidak tampil sebagai teks mentah
 * di mode Tasykil yang merender teks langsung sebagai string (bukan via komponen Word.jsx).
 * Format yang dibersihkan:
 *  - {م:tr}, {م:top-right}, {[م]:tl}, dll.  → kurung kurawal dengan titik dua
 *  - [م:top-right], [فا:tr], dll.             → kurung siku dengan titik dua (simbol terikat posisi)
 */
const stripEmbeddedSimbolLogat = (text) => {
    if (!text) return text;
    return text
        // Hapus format kurung kurawal: {simbol:posisi} atau {[simbol]:posisi}
        .replace(/\{[^}:]+:[^}]+\}/g, '')
        // Hapus format kurung siku dengan titik dua: [simbol:posisi]
        .replace(/\[[^\]:]+:[^\]]+\]/g, '')
        .trim();
};

const normalizeOptionText = (val) => {
    const str = typeof val === 'string'
        ? val
        : (val?.text || val?.option || String(val || ''));
    return stripEmbeddedSimbolLogat(str).trim().normalize('NFC');
};

/**
 * Menormalkan opsi pengecoh tasykil dan membuang item yang sama persis
 * dengan teks berharakat (jawaban benar) agar tidak muncul opsi ganda.
 */
const normalizeTasykilOptions = (options, correctText = '') => {
    if (!options) return [];
    const rawList = Array.isArray(options)
        ? options.flatMap(item => (typeof item === 'string' ? item.split(/[,،;\u060C]/) : [item]))
        : typeof options === 'string'
            ? options.split(/[,،;\u060C]/)
            : [];

    const normalizedCorrect = normalizeOptionText(correctText);
    const seen = new Set();
    const result = [];

    for (const item of rawList) {
        const cleaned = normalizeOptionText(item);
        if (!cleaned) continue;
        if (normalizedCorrect && cleaned === normalizedCorrect) continue;
        if (seen.has(cleaned)) continue;
        seen.add(cleaned);
        result.push(cleaned);
    }
    return result;
};

const TasykilMode = ({ lessonData, bookData, setSliderState, onExit, isEmbedded: isEmbeddedProp }) => {
    const isEmbedded = Boolean(isEmbeddedProp);
    const { settings, updateSettings } = useContext(AppContext);
    const { playCorrect, playWrong } = useSoundEffect();
    const [isExitModalOpen, setIsExitModalOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const [results, setResults] = useState({});
    const [showPopover, setShowPopover] = useState(false);
    const [isReviewing, setIsReviewing] = useState(false);
    const [reviewFilter, setReviewFilter] = useState('all'); // 'all' | 'wrong' | 'correct'
    const [streak, setStreak] = useState(0);
    const [maxStreak, setMaxStreak] = useState(0);
    const [showScrollTop, setShowScrollTop] = useState(false);
    const lastScrollTop = useRef(0);
    const hideScrollTopTimer = useRef(null);

    // Ref & State untuk mendeteksi apakah tab sesi terpotong di layar mobile
    const sectionsScrollRef = useRef(null);
    const [canScrollSectionsRight, setCanScrollSectionsRight] = useState(false);

    const checkSectionsScroll = useCallback(() => {
        const el = sectionsScrollRef.current;
        if (el) {
            const hasOverflow = el.scrollWidth - el.clientWidth - el.scrollLeft > 4;
            setCanScrollSectionsRight(hasOverflow);
        }
    }, []);

    useEffect(() => {
        checkSectionsScroll();
        window.addEventListener('resize', checkSectionsScroll);
        return () => window.removeEventListener('resize', checkSectionsScroll);
    }, [checkSectionsScroll]);

    const handleScrollSectionsRight = (e) => {
        e?.stopPropagation();
        if (sectionsScrollRef.current) {
            sectionsScrollRef.current.scrollBy({ left: 140, behavior: 'smooth' });
            setTimeout(checkSectionsScroll, 200);
        }
    };

    // Handler konfirmasi saat user akan keluar dari Mode Tasykil
    const handleAttemptExit = (e) => {
        e?.stopPropagation();
        const answeredCountOverall = Object.keys(results).length;
        if (answeredCountOverall >= 1) {
            setIsExitModalOpen(true);
        } else {
            if (onExit) {
                onExit();
            } else {
                updateSettings({ isTasykilMode: false });
            }
        }
    };

    // Store references to the word spans to calculate popover positions
    const wordRefs = useRef({});
    const [popoverPosition, setPopoverPosition] = useState({});

    // Listener untuk mendeteksi posisi scroll: hanya muncul saat scroll ke atas & sembunyi otomatis setelah beberapa saat
    useEffect(() => {
        const container = document.getElementById('tasykil-scroll-container');
        const handleScroll = () => {
            const currentScrollTop = container ? container.scrollTop : (window.scrollY || document.documentElement.scrollTop || 0);

            // Bersihkan timer auto-hide sebelumnya
            if (hideScrollTopTimer.current) {
                clearTimeout(hideScrollTopTimer.current);
            }

            // Tampilkan tombol HANYA saat scroll ke atas dan sudah melewati batas ambang (200px)
            if (currentScrollTop > 200 && currentScrollTop < lastScrollTop.current) {
                setShowScrollTop(true);
                // Sembunyikan setelah 2 detik tidak ada gerakan scroll ke atas
                hideScrollTopTimer.current = setTimeout(() => {
                    setShowScrollTop(false);
                }, 2000);
            } else {
                // Sembunyikan segera jika scroll ke bawah atau sudah dekat puncak
                setShowScrollTop(false);
            }

            lastScrollTop.current = currentScrollTop;
        };

        if (container) {
            container.addEventListener('scroll', handleScroll, { passive: true });
        }
        window.addEventListener('scroll', handleScroll, { passive: true });
        document.addEventListener('scroll', handleScroll, { passive: true });

        return () => {
            if (container) container.removeEventListener('scroll', handleScroll);
            window.removeEventListener('scroll', handleScroll);
            document.removeEventListener('scroll', handleScroll);
            if (hideScrollTopTimer.current) {
                clearTimeout(hideScrollTopTimer.current);
            }
        };
    }, []);

    const handleScrollToTop = (e) => {
        e?.stopPropagation();
        if (hideScrollTopTimer.current) {
            clearTimeout(hideScrollTopTimer.current);
        }
        setShowScrollTop(false);
        const container = document.getElementById('tasykil-scroll-container');
        if (container) {
            container.scrollTo({ top: 0, behavior: 'smooth' });
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Group interactive words into sections based on Tasykil Break
    // Setiap break menjadi penutup & pemberi judul untuk semua kata di belakangnya (sejak awal atau break sebelumnya).
    // Break di akhir naskah memberi judul untuk bagian terakhir.
    const tasykilSections = useMemo(() => {
        if (!lessonData?.textData) return [];
        const sections = [];
        let currentWords = [];

        lessonData.textData.forEach((paragraph, pIndex) => {
            paragraph.forEach((wordData, wIndex) => {
                const rawGundul = (wordData.gundul || '').trim();
                const rawBerharakat = (wordData.berharakat || '').trim();
                const isBreak = Boolean(
                    wordData.isTasykilBreak ||
                    rawGundul.startsWith('[TASYKIL_BREAK') ||
                    rawBerharakat.startsWith('[TASYKIL_BREAK') ||
                    rawGundul === '[BREAK]' ||
                    rawBerharakat === '[BREAK]'
                );

                if (isBreak) {
                    let title = wordData.tasykilBreakTitle || '';
                    if (!title && rawGundul.includes(':')) {
                        title = rawGundul.replace(/^\[(?:TASYKIL_BREAK|BREAK)\s*:\s*/i, '').replace(/\]$/, '').trim();
                    } else if (!title && rawBerharakat.includes(':')) {
                        title = rawBerharakat.replace(/^\[(?:TASYKIL_BREAK|BREAK)\s*:\s*/i, '').replace(/\]$/, '').trim();
                    }

                    const secIdx = sections.length;
                    const secTitle = title || `Bagian ${secIdx + 1}`;
                    const sectionWords = currentWords.map(w => ({
                        ...w,
                        sectionIndex: secIdx
                    }));

                    // Daftarkan seksi untuk kelompok kata di belakang break ini
                    if (sectionWords.length > 0) {
                        sections.push({
                            index: secIdx,
                            title: secTitle,
                            words: sectionWords
                        });
                        currentWords = [];
                    }
                    return;
                }

                const options = normalizeTasykilOptions(wordData.tasykil_options, wordData.berharakat);
                if (options.length > 0) {
                    currentWords.push({
                        ...wordData,
                        tasykil_options: options,
                        pIndex,
                        wIndex,
                        id: `${pIndex}-${wIndex}`
                    });
                }
            });
        });

        // Sisa kata di bagian akhir naskah (jika tidak ada komponen break di ujung akhir naskah)
        if (currentWords.length > 0) {
            const secIdx = sections.length;
            const sectionWords = currentWords.map(w => ({
                ...w,
                sectionIndex: secIdx
            }));
            sections.push({
                index: secIdx,
                title: `Bagian ${secIdx + 1}`,
                words: sectionWords
            });
        }

        // Fallback jika tidak ada break dan tidak ada kata interaktif
        if (sections.length === 0) {
            sections.push({
                index: 0,
                title: 'Bagian 1',
                words: []
            });
        }

        // Pastikan indeks berurutan dan terkalibrasi bersih
        return sections.map((s, idx) => ({
            ...s,
            index: idx,
            words: s.words.map(w => ({ ...w, sectionIndex: idx }))
        }));
    }, [lessonData]);

    const [selectedSectionIdx, setSelectedSectionIdx] = useState(0);

    // Active interactive words based on selected section
    const interactiveWords = useMemo(() => {
        if (selectedSectionIdx === 'all') {
            return tasykilSections.flatMap(s => s.words);
        }
        return tasykilSections[selectedSectionIdx]?.words || [];
    }, [tasykilSections, selectedSectionIdx]);

    const activeWord = interactiveWords[activeIndex];
    const totalInteractive = interactiveWords.length;
    const answeredCount = interactiveWords.filter(w => Boolean(results[w.id])).length;

    const correctCount = interactiveWords.filter(w => results[w.id]?.status === 'correct').length;
    const wrongCount = interactiveWords.filter(w => results[w.id]?.status === 'wrong').length;
    const accuracy = totalInteractive > 0 ? Math.round((correctCount / totalInteractive) * 100) : 0;
    const progress = totalInteractive > 0 ? Math.round((answeredCount / totalInteractive) * 100) : 0;

    const isFinished = totalInteractive > 0 && answeredCount === totalInteractive;

    const [popoverTargetId, setPopoverTargetId] = useState(null);

    const handleSelectSection = (newIdx) => {
        setSelectedSectionIdx(newIdx);
        setIsReviewing(false);

        const targetWords = newIdx === 'all'
            ? tasykilSections.flatMap(s => s.words)
            : (tasykilSections[newIdx]?.words || []);

        if (targetWords.length > 0) {
            const firstUnanswered = targetWords.find(w => !results[w.id]);
            const target = firstUnanswered || targetWords[0];
            const targetIdx = targetWords.findIndex(w => w.id === target.id);
            setActiveIndex(targetIdx >= 0 ? targetIdx : 0);
            setPopoverTargetId(target.id);
            setShowPopover(true);
            scrollToWord(target.id);
        } else {
            setActiveIndex(0);
            setPopoverTargetId(null);
            setShowPopover(false);
        }
    };

    // Setup initial popover on mount or section change
    useEffect(() => {
        if (interactiveWords.length > 0) {
            const firstUnanswered = interactiveWords.find(w => !results[w.id]);
            const target = firstUnanswered || interactiveWords[0];
            const targetIdx = interactiveWords.findIndex(w => w.id === target.id);
            setActiveIndex(targetIdx >= 0 ? targetIdx : 0);
            setPopoverTargetId(target.id);
            setShowPopover(true);
            scrollToWord(target.id);
        } else {
            setPopoverTargetId(null);
            setShowPopover(false);
        }
    }, [selectedSectionIdx, interactiveWords.length]);

    // Update popover options when target changes
    const currentOptions = useMemo(() => {
        if (!popoverTargetId || !lessonData?.textData) return [];
        const [pIdx, wIdx] = popoverTargetId.split('-').map(Number);
        const wordData = lessonData.textData[pIdx]?.[wIdx];
        if (!wordData) return [];

        const options = normalizeTasykilOptions(wordData.tasykil_options, wordData.berharakat);
        if (options.length === 0) return [];

        const targetResult = results[popoverTargetId];
        const correctAnswer = normalizeOptionText(wordData.berharakat);
        const extraSelected = targetResult?.selectedOption ? [normalizeOptionText(targetResult.selectedOption)] : [];
        const allOptions = Array.from(new Set([correctAnswer, ...options, ...extraSelected]))
            .filter(Boolean);

        // Simple deterministic shuffle per word so option positions stay stable across clicks
        let hash = 0;
        for (let i = 0; i < popoverTargetId.length; i++) {
            hash = ((hash << 5) - hash + popoverTargetId.charCodeAt(i)) | 0;
        }
        return allOptions.sort((a, b) => {
            const codeA = (typeof a === 'string' && a.length > 0) ? a.charCodeAt(0) : 0;
            const codeB = (typeof b === 'string' && b.length > 0) ? b.charCodeAt(0) : 0;
            const hA = ((hash ^ codeA) * 31) & 0xff;
            const hB = ((hash ^ codeB) * 31) & 0xff;
            return hA !== hB ? hA - hB : String(a).localeCompare(String(b));
        });
    }, [popoverTargetId, lessonData, results]);

    // Calculate popover position independently of line-height and with smart horizontal screen edge clamping
    useLayoutEffect(() => {
        if (showPopover && popoverTargetId && wordRefs.current[popoverTargetId]) {
            const wordSpan = wordRefs.current[popoverTargetId];
            const computedStyle = getComputedStyle(wordSpan);
            const lineHeight = parseFloat(computedStyle.lineHeight);
            const fontSize = parseFloat(computedStyle.fontSize);

            const spaceAbove = (lineHeight - fontSize) / 2;
            const textBottomPosition = spaceAbove + fontSize;
            const top = textBottomPosition + 8;

            // Clamping horizontal agar popover tidak terpotong di tepi layar (terutama layar HP)
            const popoverEl = document.getElementById(`popover-${popoverTargetId}`);
            let shiftX = 0;
            const safeMargin = 12;

            if (popoverEl) {
                const popoverWidth = popoverEl.offsetWidth || 160;
                const wordRect = wordSpan.getBoundingClientRect();
                const wordCenter = wordRect.left + wordRect.width / 2;
                const halfW = popoverWidth / 2;

                const screenRightEdge = window.innerWidth - safeMargin;
                const screenLeftEdge = safeMargin;

                if (wordCenter + halfW > screenRightEdge) {
                    shiftX = screenRightEdge - (wordCenter + halfW);
                } else if (wordCenter - halfW < screenLeftEdge) {
                    shiftX = screenLeftEdge - (wordCenter - halfW);
                }
            }

            setPopoverPosition({
                top: `${top}px`,
                transform: `translateX(calc(50% + ${Math.round(shiftX)}px))`,
                arrowTransform: `translateX(calc(50% - ${Math.round(shiftX)}px)) rotate(45deg)`
            });
        }
    }, [showPopover, popoverTargetId, settings.arabicSize]);

    // Recalculate popover clamping on window resize
    useEffect(() => {
        const handleResize = () => {
            if (showPopover && popoverTargetId && wordRefs.current[popoverTargetId]) {
                const wordSpan = wordRefs.current[popoverTargetId];
                const popoverEl = document.getElementById(`popover-${popoverTargetId}`);
                if (wordSpan && popoverEl) {
                    const popoverWidth = popoverEl.offsetWidth || 160;
                    const wordRect = wordSpan.getBoundingClientRect();
                    const wordCenter = wordRect.left + wordRect.width / 2;
                    const halfW = popoverWidth / 2;
                    const safeMargin = 12;

                    let shiftX = 0;
                    if (wordCenter + halfW > window.innerWidth - safeMargin) {
                        shiftX = (window.innerWidth - safeMargin) - (wordCenter + halfW);
                    } else if (wordCenter - halfW < safeMargin) {
                        shiftX = safeMargin - (wordCenter - halfW);
                    }

                    setPopoverPosition(prev => ({
                        ...prev,
                        transform: `translateX(calc(50% + ${Math.round(shiftX)}px))`,
                        arrowTransform: `translateX(calc(50% - ${Math.round(shiftX)}px)) rotate(45deg)`
                    }));
                }
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [showPopover, popoverTargetId]);

    // Auto-scroll when popover opens or moves
    const scrollToWord = (targetId) => {
        setTimeout(() => {
            const wordEl = wordRefs.current[targetId];
            if (wordEl) {
                wordEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 80);
    };

    useEffect(() => {
        if (showPopover && popoverTargetId) {
            scrollToWord(popoverTargetId);
        }
    }, [showPopover, popoverTargetId]);

    const navigateToInteractiveWord = (index) => {
        if (index < 0 || index >= interactiveWords.length) return;
        setActiveIndex(index);
        const targetId = interactiveWords[index].id;
        setPopoverTargetId(targetId);
        setShowPopover(true);
        scrollToWord(targetId);
    };

    const handleOptionSelect = (selectedOption, e) => {
        e?.stopPropagation();
        const allQuizWords = tasykilSections.flatMap(s => s.words);
        const currentTargetWord = allQuizWords.find(w => w.id === popoverTargetId) || interactiveWords.find(w => w.id === popoverTargetId) || activeWord;
        if (!currentTargetWord) return;

        const correctAnswer = normalizeOptionText(currentTargetWord.berharakat || '');
        const isCorrect = normalizeOptionText(selectedOption || '') === correctAnswer;

        if (isCorrect) {
            playCorrect();
            setStreak(prev => {
                const next = prev + 1;
                setMaxStreak(m => Math.max(m, next));
                return next;
            });
        } else {
            playWrong();
            setStreak(0);
        }

        const newResults = {
            ...results,
            [currentTargetWord.id]: {
                status: isCorrect ? 'correct' : 'wrong',
                selectedOption: selectedOption
            }
        };
        setResults(newResults);

        // Find next unanswered word
        const nextUnansweredIndex = interactiveWords.findIndex((w, idx) => idx > activeIndex && !newResults[w.id]);
        const anyUnansweredIndex = interactiveWords.findIndex(w => !newResults[w.id]);

        if (nextUnansweredIndex !== -1) {
            setActiveIndex(nextUnansweredIndex);
            setPopoverTargetId(interactiveWords[nextUnansweredIndex].id);
            setShowPopover(true);
        } else if (anyUnansweredIndex !== -1) {
            setActiveIndex(anyUnansweredIndex);
            setPopoverTargetId(interactiveWords[anyUnansweredIndex].id);
            setShowPopover(true);
        } else {
            setShowPopover(false);
            setPopoverTargetId(null);
        }
    };

    const handleWordClick = (pIndex, wIndex, isInteractive, wordResult) => {
        const wordId = `${pIndex}-${wIndex}`;
        const allQuizWords = tasykilSections.flatMap(s => s.words);
        const targetQuizWord = allQuizWords.find(w => w.id === wordId);

        if (!targetQuizWord) {
            setShowPopover(false);
            setPopoverTargetId(null);
            return;
        }

        // Jika kata berada di seksi lain, alihkan seksi aktif ke seksi kata tersebut
        if (selectedSectionIdx !== 'all' && typeof targetQuizWord.sectionIndex === 'number' && targetQuizWord.sectionIndex !== selectedSectionIdx) {
            setSelectedSectionIdx(targetQuizWord.sectionIndex);
        }

        const idx = interactiveWords.findIndex(w => w.id === wordId);
        if (idx !== -1) {
            setActiveIndex(idx);
        }

        if (popoverTargetId === wordId && showPopover) {
            setShowPopover(false);
            setPopoverTargetId(null);
        } else {
            setPopoverTargetId(wordId);
            setShowPopover(true);
        }
    };

    const handleWordDoubleClick = (wordData, isInteractive, wordResult) => {
        if (!wordData) return;
        const rawText = (wordData.berharakat || wordData.gundul || '').trim();
        const isPunctuationOrSymbol = /^[s.,;:!?؟؛،«»()[\]{}—\-_/\\*❖⁕|]+$/.test(rawText) || rawText === '[SYAIR]' || rawText === '[/SYAIR]' || wordData.isNewLine || wordData.isShatrDivider || wordData.isBaitDivider;

        // Jangan buka bottom slider jika merupakan tanda baca / token / kosong
        if (isPunctuationOrSymbol || !rawText) {
            return;
        }

        // Bottomslider i'rab/kamus tidak bisa dibuka pada kata kuis yang jawabannya belum dipilih
        if (isInteractive && !wordResult) {
            return;
        }

        const isIrabEnabled = bookData?.features?.irab !== false;
        const irabResult = isIrabEnabled ? resolveWordIrabDisplay(wordData, bookData?.features) : { hasAny: false };
        const hasIrab = irabResult.hasAny;
        const irabContent = hasIrab ? (
            <div className="space-y-2.5">
                <p className="text-right" dir="rtl">{irabResult.primary}</p>
                {irabResult.secondary && (
                    <div className="pt-2 border-t border-border/50">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1 text-left">
                            Redaksi Tambahan
                        </span>
                        <p className="text-right text-muted-foreground" dir="rtl">{irabResult.secondary}</p>
                    </div>
                )}
            </div>
        ) : null;

        setSliderState({
            isOpen: true,
            title: wordData.berharakat || wordData.gundul,
            content: irabContent,
            hasIrab,
            type: 'irab',
            kamus: wordData.kamus,
            terjemahan: wordData.terjemahan,
            wordData: wordData,
            bookData: bookData,
            bookFeatures: bookData?.features || null,
            bookTitle: bookData?.title || 'Kitab',
            bookSlug: bookData?.slug || '',
            chapterTitle: lessonData?.title || '',
            chapterArabic: lessonData?.titleArabic || ''
        });
    };

    const handleContainerClick = (e) => {
        if (e.target.closest('#text-container') && !e.target.closest('.relative.inline-block')) {
            setShowPopover(false);
            setPopoverTargetId(null);
        }
    };

    const handleRestart = () => {
        setResults(prev => {
            const next = { ...prev };
            interactiveWords.forEach(w => {
                delete next[w.id];
            });
            return next;
        });
        setActiveIndex(0);
        setIsReviewing(false);
        setStreak(0);
        if (interactiveWords.length > 0) {
            setPopoverTargetId(interactiveWords[0].id);
            setShowPopover(true);
        }
    };

    const handleReview = () => {
        setIsReviewing(true);
        setShowPopover(false);
        setPopoverTargetId(null);
        setReviewFilter('all');
    };

    const arabicSize = settings.arabicSize || 2.25;
    const handleIncreaseFontSize = () => {
        updateSettings({ arabicSize: Math.min(3.5, Math.round((arabicSize + 0.15) * 100) / 100) });
    };
    const handleDecreaseFontSize = () => {
        updateSettings({ arabicSize: Math.max(1.4, Math.round((arabicSize - 0.15) * 100) / 100) });
    };

    // Find target word data for active popover
    const activePopoverWordData = useMemo(() => {
        if (!popoverTargetId || !lessonData?.textData) return null;
        const [pIdx, wIdx] = popoverTargetId.split('-').map(Number);
        return lessonData.textData[pIdx]?.[wIdx] || null;
    }, [popoverTargetId, lessonData]);

    const activePopoverResult = popoverTargetId ? results[popoverTargetId] : null;

    return (
        <div
            id="tasykil-scroll-container"
            className={isEmbedded
                ? "relative w-full bg-background text-foreground overflow-y-auto select-none rounded-2xl min-h-[420px]"
                : "fixed inset-0 z-[100] bg-background text-foreground overflow-y-auto w-full h-full select-none"
            }
            onClick={handleContainerClick}
        >
            <ConfirmationModal
                isOpen={isExitModalOpen}
                title="Keluar dari Mode Tasykil?"
                message="Anda telah mengerjakan sebagian latihan tasykil. Progres latihan ini akan hilang jika Anda keluar sekarang. Yakin ingin keluar?"
                confirmText="Ya, Keluar"
                cancelText="Lanjutkan Latihan"
                variant="primary"
                onConfirm={() => {
                    setIsExitModalOpen(false);
                    if (onExit) {
                        onExit();
                    } else {
                        updateSettings({ isTasykilMode: false });
                    }
                }}
                onCancel={() => setIsExitModalOpen(false)}
            />

            {/* Finished Dialog */}
            {isFinished && !isReviewing && (
                <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
                    <div className="bg-card text-card-foreground border border-border rounded-3xl p-5 sm:p-6 md:p-8 max-w-sm w-full text-center shadow-2xl animate-fade-in relative overflow-hidden my-auto max-h-[92vh] overflow-y-auto flex flex-col">
                        <div className="absolute top-0 left-0 w-full h-2 bg-primary"></div>
                        <h2 className="text-2xl md:text-3xl font-bold mb-1">
                            {tasykilSections.length > 1 && selectedSectionIdx !== 'all'
                                ? `${tasykilSections[selectedSectionIdx]?.title || 'Bagian Ini'} Selesai!`
                                : 'Latihan Selesai!'}
                        </h2>
                        <p className="text-muted-foreground text-xs md:text-sm mb-6">
                            {tasykilSections.length > 1 && selectedSectionIdx !== 'all'
                                ? `Hasil capaian harakat untuk ${tasykilSections[selectedSectionIdx]?.title}:`
                                : 'Hasil capaian harakat kitab gundul Anda:'}
                        </p>

                        <div className="grid grid-cols-2 gap-3 mb-6 bg-muted/50 p-4 rounded-2xl border border-border/60">
                            <div className="flex flex-col items-center">
                                <div className="text-3xl md:text-4xl font-black text-green-500">{correctCount}</div>
                                <div className="text-xs font-semibold text-muted-foreground uppercase mt-1">Benar</div>
                            </div>
                            <div className="flex flex-col items-center">
                                <div className="text-3xl md:text-4xl font-black text-destructive">{wrongCount}</div>
                                <div className="text-xs font-semibold text-muted-foreground uppercase mt-1">Salah</div>
                            </div>
                        </div>

                        <div className="mb-6 flex flex-col items-center">
                            <div className="text-5xl md:text-6xl font-black text-primary">{accuracy}%</div>
                            <div className="text-xs text-muted-foreground mt-1 font-medium">Akurasi Bagian Ini</div>
                            {maxStreak >= 2 && (
                                <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-500 text-xs font-bold border border-amber-500/20">
                                    <Flame size={14} className="fill-amber-500" />
                                    <span>Streak Tertinggi: {maxStreak}x Benar</span>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col gap-2.5">
                            {/* Tombol Lanjut ke Bagian Selanjutnya */}
                            {tasykilSections.length > 1 && selectedSectionIdx !== 'all' && typeof selectedSectionIdx === 'number' && selectedSectionIdx < tasykilSections.length - 1 && (
                                <button
                                    onClick={() => handleSelectSection(selectedSectionIdx + 1)}
                                    className="w-full py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl transition-all active:scale-95 shadow-md text-sm flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <span>Lanjut ke {tasykilSections[selectedSectionIdx + 1]?.title || `Bagian ${selectedSectionIdx + 2}`}</span>
                                    <ArrowRight size={16} />
                                </button>
                            )}
                            <button onClick={handleReview} className="w-full py-3 bg-muted hover:bg-muted/80 text-foreground border border-border font-bold rounded-xl transition-all active:scale-95 text-sm cursor-pointer">
                                Tinjau Jawaban
                            </button>
                            <button onClick={handleRestart} className="w-full py-3 bg-card hover:bg-accent text-foreground border border-border font-bold rounded-xl transition-all active:scale-95 text-sm cursor-pointer">
                                Ulangi Bagian Ini
                            </button>
                            <button onClick={() => { if (onExit) { onExit(); } else { updateSettings({ isTasykilMode: false }); } }} className="w-full py-3 bg-card hover:bg-accent text-muted-foreground hover:text-foreground border border-border font-bold rounded-xl transition-all active:scale-95 text-sm cursor-pointer">
                                Kembali ke Bacaan
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className={isEmbedded ? "flex flex-col pb-8" : "flex flex-col min-h-screen pb-24"}>
                {/* Sticky Header and Ultra-Slim Progress Line */}
                <div className="sticky top-0 z-50 bg-background/95 backdrop-blur-md shadow-xs border-b border-border/80">
                    <div className="flex items-center justify-between px-3 sm:px-4 py-1.5 sm:py-2 max-w-5xl mx-auto gap-2">
                        {/* Tombol Keluar */}
                        <button
                            type="button"
                            onClick={handleAttemptExit}
                            className="w-8 h-8 flex items-center justify-center text-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full transition-colors cursor-pointer shrink-0"
                            title="Keluar Mode Tasykil"
                        >
                            &times;
                        </button>

                        {/* Judul Materi Tasykil */}
                        <div className="text-center flex-1 min-w-0 px-1">
                            <h2 className="text-sm sm:text-base md:text-lg font-bold font-arabic text-primary truncate leading-tight" dir="rtl">{lessonData.titleArabic}</h2>
                            <h3 className="text-[9px] sm:text-[11px] font-medium text-muted-foreground truncate leading-tight">{lessonData.title}</h3>
                        </div>

                        {/* Right Header Actions & Stats */}
                        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                            {/* Streak Badge */}
                            {streak >= 2 && (
                                <div className="flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 text-[10px] sm:text-[11px] font-bold border border-amber-500/20 animate-bounce">
                                    <Flame size={12} className="fill-amber-500" />
                                    <span>{streak}x</span>
                                </div>
                            )}

                            {/* Counter Soal / Progress Badge */}
                            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted/80 border border-border/60 text-[10px] sm:text-[11px] font-bold font-mono text-muted-foreground shadow-2xs" title="Jumlah kata terselesaikan">
                                <span className="text-foreground">{answeredCount}</span>
                                <span>/</span>
                                <span>{totalInteractive}</span>
                            </div>

                            {/* Font Size Buttons */}
                            <div className="flex items-center rounded-lg bg-muted/60 border border-border/60 p-0.5">
                                <button
                                    onClick={handleDecreaseFontSize}
                                    className="px-1.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-muted-foreground hover:text-foreground rounded hover:bg-muted transition-colors cursor-pointer"
                                    title="Perkecil Font"
                                >
                                    A-
                                </button>
                                <button
                                    onClick={handleIncreaseFontSize}
                                    className="px-1.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-muted-foreground hover:text-foreground rounded hover:bg-muted transition-colors cursor-pointer"
                                    title="Perbesar Font"
                                >
                                    A+
                                </button>
                            </div>

                            {isReviewing && (
                                <button
                                    onClick={() => setIsReviewing(false)}
                                    className="px-2.5 py-1 bg-primary text-primary-foreground rounded-lg text-[11px] font-bold shadow-xs hover:bg-primary/90 transition-all cursor-pointer"
                                >
                                    Skor
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Ultra-Slim Edge Progress Bar */}
                    <div className="w-full h-[2.5px] bg-muted/50 overflow-hidden relative">
                        <div
                            className="h-full bg-primary transition-all duration-300 shadow-[0_0_8px_rgba(var(--primary),0.5)]"
                            style={{ width: `${progress}%` }}
                        />
                    </div>

                    {/* Section Switcher Tabs jika materi memiliki pemisah sesi (Slim Ribbon) */}
                    {tasykilSections.length > 1 && (
                        <div className="relative max-w-5xl mx-auto border-t border-border/30 bg-muted/15">
                            <div
                                ref={sectionsScrollRef}
                                onScroll={checkSectionsScroll}
                                className="px-3 sm:px-4 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth"
                            >
                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
                                    <Bookmark size={11} className="text-primary" />
                                    <span>Sesi:</span>
                                </span>
                                {tasykilSections.map((sec, sIdx) => {
                                    const secTotal = sec.words.length;
                                    const secAnswered = sec.words.filter(w => results[w.id]).length;
                                    const isSecDone = secTotal > 0 && secAnswered === secTotal;
                                    const isSecActive = selectedSectionIdx === sIdx;

                                    return (
                                        <button
                                            key={sIdx}
                                            type="button"
                                            onClick={() => handleSelectSection(sIdx)}
                                            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold transition-all shrink-0 flex items-center gap-1 cursor-pointer ${isSecActive
                                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                                    : isSecDone
                                                        ? 'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/30 hover:bg-green-500/20'
                                                        : 'bg-muted/70 text-muted-foreground hover:text-foreground hover:bg-muted border border-border/60'
                                                }`}
                                        >
                                            {isSecDone && <CheckCircle2 size={11} className={isSecActive ? 'text-primary-foreground' : 'text-green-500'} />}
                                            <span>{sec.title}</span>
                                            <span className={`text-[9px] px-1 py-0.2 rounded-full ${isSecActive ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-background/80 text-muted-foreground'}`}>
                                                {secAnswered}/{secTotal}
                                            </span>
                                        </button>
                                    );
                                })}
                                <button
                                    type="button"
                                    onClick={() => handleSelectSection('all')}
                                    className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold transition-all shrink-0 cursor-pointer ${selectedSectionIdx === 'all'
                                            ? 'bg-primary text-primary-foreground shadow-xs'
                                            : 'bg-muted/70 text-muted-foreground hover:text-foreground hover:bg-muted border border-border/60'
                                        }`}
                                >
                                    <span>Semua ({tasykilSections.reduce((acc, s) => acc + s.words.length, 0)})</span>
                                </button>
                            </div>

                            {/* Chevron Right indicator jika ada sesi yang terpotong di layar mobile/sempit */}
                            {canScrollSectionsRight && (
                                <div className="absolute right-0 top-0 bottom-0 flex items-center pr-1.5 pl-6 bg-gradient-to-l from-background/95 via-background/80 to-transparent pointer-events-none">
                                    <button
                                        type="button"
                                        onClick={handleScrollSectionsRight}
                                        className="w-5 h-5 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center shadow-xs pointer-events-auto cursor-pointer transition-transform hover:scale-105 active:scale-90"
                                        title="Geser melihat sesi berikutnya"
                                        aria-label="Geser melihat sesi berikutnya"
                                    >
                                        <ChevronRight size={13} className="stroke-[2.5]" />
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Review Mode Filter Tabs */}
                    {isReviewing && (
                        <div className="flex items-center justify-center gap-2 py-1.5 px-3 max-w-md mx-auto border-t border-border/40">
                            <button
                                onClick={() => setReviewFilter('all')}
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all ${reviewFilter === 'all' ? 'bg-primary text-primary-foreground shadow-xs' : 'bg-muted/60 text-muted-foreground hover:bg-muted'}`}
                            >
                                Semua ({totalInteractive})
                            </button>
                            <button
                                onClick={() => setReviewFilter('wrong')}
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all ${reviewFilter === 'wrong' ? 'bg-destructive text-destructive-foreground shadow-xs' : 'bg-destructive/10 text-destructive hover:bg-destructive/20'}`}
                            >
                                Salah ({wrongCount})
                            </button>
                            <button
                                onClick={() => setReviewFilter('correct')}
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all ${reviewFilter === 'correct' ? 'bg-green-600 text-white shadow-xs' : 'bg-green-500/10 text-green-600 dark:text-green-400 hover:bg-green-500/20'}`}
                            >
                                Benar ({correctCount})
                            </button>
                        </div>
                    )}
                </div>

                {/* Main Text Container */}
                <div className="container mx-auto max-w-5xl p-2 sm:p-4 md:p-8 flex-1 flex flex-col gap-6" id="text-container">
                    <div className="bg-card text-card-foreground border border-border p-3.5 sm:p-6 md:p-10 lg:p-12 rounded-2xl sm:rounded-3xl shadow-sm text-right leading-loose font-arabic select-none transition-colors mt-2" dir="rtl" style={{ fontSize: 'var(--arabic-font-size)', lineHeight: 'var(--arabic-line-height)' }}>
                        
                        {/* Judul Sesi Berada di Atas (Desain Elegan Tanpa Ikon Gunting) */}
                        {tasykilSections.length > 1 && (
                            <div className="w-full mb-8 flex items-center justify-center gap-3 select-none" dir="ltr">
                                <div className="h-px bg-gradient-to-r from-transparent via-primary/30 to-primary/30 flex-1 max-w-[80px]"></div>
                                <div className="inline-flex items-center gap-2.5 px-6 py-2 rounded-full bg-primary/5 border border-primary/20 shadow-2xs">
                                    <span className="text-primary text-xs font-serif">❖</span>
                                    <span className="text-xs md:text-sm font-bold text-foreground tracking-wide font-sans">
                                        {tasykilSections[0]?.title || 'Bagian 1'}
                                    </span>
                                    <span className="text-primary text-xs font-serif">❖</span>
                                </div>
                                <div className="h-px bg-gradient-to-l from-transparent via-primary/30 to-primary/30 flex-1 max-w-[80px]"></div>
                            </div>
                        )}

                        {(() => {
                            let breakCounter = 0;
                            return lessonData.textData.map((paragraph, pIndex) => (
                                <p key={pIndex} className="mb-8">
                                    {paragraph.map((wordData, wIndex) => {
                                        const rawGundul = (wordData.gundul || '').trim();
                                        const rawBerharakat = (wordData.berharakat || '').trim();
                                        const isBreak = Boolean(
                                            wordData.isTasykilBreak ||
                                            rawGundul.startsWith('[TASYKIL_BREAK') ||
                                            rawBerharakat.startsWith('[TASYKIL_BREAK') ||
                                            rawGundul === '[BREAK]' ||
                                            rawBerharakat === '[BREAK]'
                                        );

                                        if (isBreak) {
                                            breakCounter++;
                                            const nextSection = tasykilSections[breakCounter];

                                            // Tampilkan pembatas sesi berikutnya
                                            if (nextSection) {
                                                return (
                                                    <span key={wIndex} className="block w-full my-10 text-center select-none" dir="ltr">
                                                        <span className="inline-flex items-center justify-center gap-3 w-full">
                                                            <span className="h-px bg-gradient-to-r from-transparent via-primary/30 to-primary/30 flex-1 max-w-[80px]"></span>
                                                            <span className="inline-flex items-center gap-2.5 px-6 py-2 rounded-full bg-primary/5 border border-primary/20 shadow-2xs">
                                                                <span className="text-primary text-xs font-serif">❖</span>
                                                                <span className="text-xs md:text-sm font-bold text-foreground tracking-wide font-sans">
                                                                    {nextSection.title}
                                                                </span>
                                                                <span className="text-primary text-xs font-serif">❖</span>
                                                            </span>
                                                            <span className="h-px bg-gradient-to-l from-transparent via-primary/30 to-primary/30 flex-1 max-w-[80px]"></span>
                                                        </span>
                                                    </span>
                                                );
                                            }
                                            return null;
                                        }

                                    const wordId = `${pIndex}-${wIndex}`;
                                    const wordOptions = normalizeTasykilOptions(wordData.tasykil_options, wordData.berharakat);
                                    const isQuizWord = wordOptions.length > 0;

                                    if (wordData.isNewLine && !isQuizWord) {
                                        const nlText = stripEmbeddedSimbolLogat((wordData.berharakat || wordData.gundul || '').trim());
                                        return (
                                            <React.Fragment key={wIndex}>
                                                {nlText ? <span className="inline">{nlText}</span> : null}
                                                <span className="block w-full h-0 pointer-events-none select-none"></span>
                                            </React.Fragment>
                                        );
                                    }

                                    const isInteractive = interactiveWords.some(w => w.id === wordId);
                                    const wordResult = results[wordId];
                                    const isActiveTarget = activeWord && activeWord.id === wordId;
                                    const isPopoverTarget = showPopover && popoverTargetId === wordId;

                                    let displayText = stripEmbeddedSimbolLogat(wordData.berharakat);

                                    if (isQuizWord) {
                                        if (!wordResult) {
                                            // Kata soal tasykil selalu tampil gundul sampai dijawab, baik di sesi aktif maupun di sesi lain
                                            displayText = stripEmbeddedSimbolLogat(wordData.gundul || wordData.berharakat);
                                        } else if (wordResult.status === 'wrong') {
                                            displayText = wordResult.selectedOption;
                                        } else {
                                            displayText = stripEmbeddedSimbolLogat(wordData.berharakat);
                                        }
                                    }

                                    // Filter dimming in review mode
                                    let isDimmed = false;
                                    if (isReviewing && isQuizWord && wordResult) {
                                        if (reviewFilter === 'wrong' && wordResult.status !== 'wrong') isDimmed = true;
                                        if (reviewFilter === 'correct' && wordResult.status !== 'correct') isDimmed = true;
                                    }

                                    // Styling Logic
                                    let boxClass = "inline-flex justify-center px-1 rounded-lg transition-all duration-300 relative border-2 ";
                                    let style = { marginLeft: 'var(--word-spacing)' };

                                    if (isDimmed) {
                                        boxClass += "opacity-25 border-transparent text-muted-foreground ";
                                    } else if (isInteractive) {
                                        boxClass += "cursor-pointer ";
                                        if (!wordResult) {
                                            boxClass += "border-dashed ";
                                            if (isActiveTarget) {
                                                boxClass += "border-primary/50 ring-2 ring-primary/40 ring-offset-2 ring-offset-background bg-primary/10 font-bold text-primary ";
                                            } else {
                                                boxClass += "border-border text-muted-foreground hover:border-primary/40 ";
                                            }
                                        } else if (wordResult.status === 'correct') {
                                            boxClass += "border-solid text-green-600 dark:text-green-500 font-bold border-green-500/30 bg-green-500/10 ";
                                        } else if (wordResult.status === 'wrong') {
                                            boxClass += "border-solid text-destructive decoration-wavy decoration-destructive border-destructive/30 ";
                                            if (isPopoverTarget) {
                                                boxClass += "bg-destructive/10 ";
                                            }
                                        }
                                    } else if (isQuizWord) {
                                        // Soal di bagian lain yang tidak aktif: tetap gundul dan dapat diklik untuk beralih fokus
                                        boxClass += "cursor-pointer ";
                                        if (!wordResult) {
                                            boxClass += "border-dashed border-border/60 text-muted-foreground hover:border-primary/40 ";
                                        } else if (wordResult.status === 'correct') {
                                            boxClass += "border-solid text-green-600 dark:text-green-500 font-bold border-green-500/30 bg-green-500/10 ";
                                        } else if (wordResult.status === 'wrong') {
                                            boxClass += "border-solid text-destructive decoration-wavy decoration-destructive border-destructive/30 ";
                                        }
                                    } else {
                                        boxClass += "border-transparent text-foreground cursor-default ";
                                    }

                                    const wordNode = (
                                        <span
                                            key={wordData.isNewLine ? undefined : wIndex}
                                            className="relative inline-block"
                                            style={style}
                                        >
                                            <span
                                                ref={(el) => (wordRefs.current[wordId] = el)}
                                                className={boxClass}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleWordClick(pIndex, wIndex, isInteractive, wordResult);
                                                }}
                                                onDoubleClick={(e) => {
                                                    e.stopPropagation();
                                                    handleWordDoubleClick(wordData, isQuizWord, wordResult);
                                                }}
                                            >
                                                {displayText}
                                            </span>

                                            {/* Dynamic Popover */}
                                            {isPopoverTarget && (
                                                <div
                                                    id={`popover-${wordId}`}
                                                    className="absolute z-30 bg-card/95 backdrop-blur-md text-card-foreground border border-primary/30 rounded-2xl shadow-2xl p-2 sm:p-2.5 w-max min-w-[4.5em] max-w-[calc(100vw-24px)] right-1/2 transition-transform duration-150 text-center ring-1 ring-primary/10"
                                                    style={{
                                                        top: popoverPosition.top || '100%',
                                                        transform: popoverPosition.transform || 'translateX(50%)'
                                                    }}
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <div
                                                        className="absolute -top-[0.25em] right-1/2 w-[0.5em] h-[0.5em] bg-card border-t border-l border-primary/30"
                                                        style={{
                                                            transform: popoverPosition.arrowTransform || 'translateX(50%) rotate(45deg)'
                                                        }}
                                                    ></div>

                                                    <div className="relative z-10 flex flex-col gap-2">
                                                        {/* Review Mode vs Active Quiz Mode Options in Popover */}
                                                        {wordResult ? (
                                                            /* Tampilan Evaluasi Setelah Dijawab: ukuran font sama dengan teks aslinya */
                                                            <div className="flex flex-col gap-2 min-w-[5em]">
                                                                {currentOptions.map((option, idx) => {
                                                                    const isCorrect = normalizeOptionText(option) === normalizeOptionText(wordData.berharakat);
                                                                    const isUserSelection = option === wordResult.selectedOption;
                                                                    const isUserWrongSelection = isUserSelection && !isCorrect;

                                                                    let optionClass = "w-full min-h-[44px] py-2 px-4 border rounded-2xl font-arabic text-center select-none transition-all flex items-center justify-center ";

                                                                    if (isCorrect) {
                                                                        // Jawaban benar: warna hijau
                                                                        optionClass += "bg-green-500/15 text-green-700 dark:text-green-300 border-green-500/40 shadow-2xs font-bold";
                                                                    } else if (isUserWrongSelection) {
                                                                        // Jawaban salah yang dipilih user: warna merah dengan coretan
                                                                        optionClass += "bg-destructive/15 text-destructive border-destructive/40 shadow-2xs font-bold line-through";
                                                                    } else {
                                                                        // Jawaban salah lainnya: warna merah tanpa coretan
                                                                        optionClass += "bg-destructive/5 text-destructive/70 dark:text-destructive/60 border-destructive/25";
                                                                    }

                                                                    return (
                                                                        <div
                                                                            key={idx}
                                                                            className={optionClass}
                                                                            style={{ fontSize: 'var(--arabic-font-size)', lineHeight: 1.3 }}
                                                                        >
                                                                            {option}
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        ) : (
                                                            /* Active Choice Buttons saat kuis berjalan: ukuran font sama dengan teks aslinya */
                                                            <div className="flex flex-col gap-2 min-w-[5em]">
                                                                {currentOptions.map((option, idx) => (
                                                                    <button
                                                                        key={idx}
                                                                        type="button"
                                                                        onClick={(e) => handleOptionSelect(option, e)}
                                                                        className="w-full min-h-[44px] py-2 px-4 border rounded-2xl font-arabic text-center bg-primary/5 hover:bg-primary/15 text-foreground border-primary/20 hover:border-primary/40 font-semibold shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer transition-all flex items-center justify-center"
                                                                        style={{ fontSize: 'var(--arabic-font-size)', lineHeight: 1.3 }}
                                                                    >
                                                                        {option}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </span>
                                    );

                                    if (wordData.isNewLine) {
                                        return (
                                            <React.Fragment key={wIndex}>
                                                {wordNode}
                                                <span className="block w-full h-0 pointer-events-none select-none"></span>
                                            </React.Fragment>
                                        );
                                    }

                                    return wordNode;
                                })}
                            </p>
                        ));
                    })()}
                    </div>
                </div>

                {/* Floating Bottom Navigation Controller */}
                {totalInteractive > 0 && (
                    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40">
                        <div className="flex items-center gap-2 bg-card/95 backdrop-blur-md border border-border/80 text-card-foreground shadow-2xl rounded-full px-3 py-1.5 ring-1 ring-primary/10">
                            <button
                                onClick={() => navigateToInteractiveWord(activeIndex - 1)}
                                disabled={activeIndex <= 0}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 disabled:pointer-events-none transition-all"
                            >
                                <ChevronLeft size={16} />
                                <span className="hidden sm:inline">Sebelumnya</span>
                            </button>

                            <div className="h-4 w-px bg-border"></div>

                            <span className="text-xs font-bold px-2 text-foreground">
                                {activeIndex + 1} <span className="text-muted-foreground font-normal">/ {totalInteractive}</span>
                            </span>

                            <div className="h-4 w-px bg-border"></div>

                            <button
                                onClick={() => navigateToInteractiveWord(activeIndex + 1)}
                                disabled={activeIndex >= totalInteractive - 1}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold text-primary hover:bg-primary/10 disabled:opacity-30 disabled:pointer-events-none transition-all"
                            >
                                <span className="hidden sm:inline">Berikutnya</span>
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}

                {/* Floating Scroll to Top Button */}
                <button
                    type="button"
                    onClick={handleScrollToTop}
                    className={`fixed bottom-20 md:bottom-24 right-5 md:right-8 z-[120] p-3.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-2xl rounded-full transition-all duration-300 active:scale-90 cursor-pointer backdrop-blur-md ring-2 ring-primary/20 flex items-center justify-center ${showScrollTop ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-4 pointer-events-none'}`}
                    title="Kembali ke atas"
                    aria-label="Kembali ke atas"
                >
                    <ArrowUp size={20} className="stroke-[2.5]" />
                </button>
            </div>
        </div>
    );
};

export default TasykilMode;
