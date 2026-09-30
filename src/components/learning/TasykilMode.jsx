import React, { useState, useEffect, useContext, useMemo, useRef, useLayoutEffect } from 'react';
import { AppContext } from '../../contexts/AppContext';
import useSoundEffect from '../../hooks/useSoundEffect';
import ConfirmationModal from '../ui/ConfirmationModal';
import { ChevronLeft, ChevronRight, Flame, BookOpen, RotateCcw, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';

const normalizeTasykilOptions = (options) => {
    if (!options) return [];
    if (Array.isArray(options)) return options.filter(Boolean);
    if (typeof options === 'string') {
        return options.split(',').map(s => s.trim()).filter(Boolean);
    }
    return [];
};

const TasykilMode = ({ lessonData, setSliderState, onExit, isEmbedded: isEmbeddedProp }) => {
    const isEmbedded = Boolean(onExit || isEmbeddedProp);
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

    // Store references to the word spans to calculate popover positions
    const wordRefs = useRef({});
    const [popoverPosition, setPopoverPosition] = useState({});

    // Flatten words to find interactive ones
    const interactiveWords = useMemo(() => {
        let words = [];
        if (!lessonData?.textData) return words;
        lessonData.textData.forEach((paragraph, pIndex) => {
            paragraph.forEach((wordData, wIndex) => {
                const options = normalizeTasykilOptions(wordData.tasykil_options);
                if (options.length > 0) {
                    words.push({ ...wordData, tasykil_options: options, pIndex, wIndex, id: `${pIndex}-${wIndex}` });
                }
            });
        });
        return words;
    }, [lessonData]);

    const activeWord = interactiveWords[activeIndex];
    const totalInteractive = interactiveWords.length;
    const answeredCount = Object.keys(results).length;

    const correctCount = Object.values(results).filter(r => r.status === 'correct').length;
    const wrongCount = Object.values(results).filter(r => r.status === 'wrong').length;
    const accuracy = totalInteractive > 0 ? Math.round((correctCount / totalInteractive) * 100) : 0;
    const progress = totalInteractive > 0 ? Math.round((answeredCount / totalInteractive) * 100) : 0;

    const isFinished = totalInteractive > 0 && answeredCount === totalInteractive;

    const [popoverTargetId, setPopoverTargetId] = useState(null);

    // Setup initial popover on mount
    useEffect(() => {
        if (interactiveWords.length > 0 && !popoverTargetId) {
            setPopoverTargetId(interactiveWords[0].id);
            setShowPopover(true);
        }
    }, [interactiveWords]);

    // Update popover options when target changes
    const currentOptions = useMemo(() => {
        if (!popoverTargetId || !lessonData?.textData) return [];
        const [pIdx, wIdx] = popoverTargetId.split('-').map(Number);
        const wordData = lessonData.textData[pIdx]?.[wIdx];
        if (!wordData) return [];

        const options = normalizeTasykilOptions(wordData.tasykil_options);
        if (options.length === 0) return [];

        const allOptions = Array.from(new Set([wordData.berharakat, ...options]));
        return allOptions.sort(() => Math.random() - 0.5);
    }, [popoverTargetId, lessonData]);

    // Calculate popover position independently of line-height
    useLayoutEffect(() => {
        if (showPopover && popoverTargetId && wordRefs.current[popoverTargetId]) {
            const wordSpan = wordRefs.current[popoverTargetId];
            const computedStyle = getComputedStyle(wordSpan);
            const lineHeight = parseFloat(computedStyle.lineHeight);
            const fontSize = parseFloat(computedStyle.fontSize);

            const spaceAbove = (lineHeight - fontSize) / 2;
            const textBottomPosition = spaceAbove + fontSize;
            const top = textBottomPosition + 8;

            setPopoverPosition({ top: `${top}px` });
        }
    }, [showPopover, popoverTargetId]);

    // Auto-scroll when popover opens or moves
    const scrollToWord = (targetId) => {
        setTimeout(() => {
            const wordEl = wordRefs.current[targetId];
            const scrollContainer = document.getElementById('tasykil-scroll-container');
            if (wordEl && scrollContainer) {
                const rect = wordEl.getBoundingClientRect();
                const containerRect = scrollContainer.getBoundingClientRect();
                if (rect.bottom > containerRect.bottom - 120 || rect.top < containerRect.top + 100) {
                    wordEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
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
        if (!activeWord) return;

        const isCorrect = selectedOption === activeWord.berharakat;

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
            [activeWord.id]: {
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

        if (!isInteractive) {
            setShowPopover(false);
            setPopoverTargetId(null);
            return;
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

        let irabContent = null;
        if (wordData.irab) {
            irabContent = <p className="text-right" dir="rtl">{wordData.irab}</p>;
        } else {
            const transText = typeof wordData.terjemahan === 'object'
                ? (wordData.terjemahan.indonesia || wordData.terjemahan.pegon_id || wordData.terjemahan.jawa)
                : wordData.terjemahan;

            irabContent = (
                <div className="space-y-3 font-sans text-left">
                    {transText && (
                        <div className="bg-primary/5 p-3.5 rounded-2xl border border-primary/15">
                            <span className="text-[11px] font-bold text-primary uppercase tracking-wider block mb-1">
                                Terjemahan / Makna Kata:
                            </span>
                            <p className="text-sm font-semibold text-foreground">{transText}</p>
                        </div>
                    )}
                </div>
            );
        }

        setSliderState({
            isOpen: true,
            title: wordData.berharakat || wordData.gundul,
            content: irabContent,
            type: 'irab',
            kamus: wordData.kamus,
            terjemahan: wordData.terjemahan,
            wordData: wordData,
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
        setResults({});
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
                message="Apakah Anda yakin ingin keluar dari Mode Tasykil? Progres latihan akan hilang."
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
                <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-card text-card-foreground border border-border rounded-3xl p-6 md:p-8 max-w-sm w-full text-center shadow-2xl animate-fade-in relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-2 bg-primary"></div>
                        <h2 className="text-2xl md:text-3xl font-bold mb-1">Latihan Selesai!</h2>
                        <p className="text-muted-foreground text-xs md:text-sm mb-6">Hasil capaian harakat kitab gundul Anda:</p>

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
                            <div className="text-xs text-muted-foreground mt-1 font-medium">Akurasi Keseluruhan</div>
                            {maxStreak >= 2 && (
                                <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-500 text-xs font-bold border border-amber-500/20">
                                    <Flame size={14} className="fill-amber-500" />
                                    <span>Streak Tertinggi: {maxStreak}x Benar</span>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col gap-2.5">
                            <button onClick={handleReview} className="w-full py-3 bg-muted hover:bg-muted/80 text-foreground border border-border font-bold rounded-xl transition-all active:scale-95 text-sm">
                                Tinjau Jawaban
                            </button>
                            <button onClick={handleRestart} className="w-full py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl transition-all active:scale-95 shadow-md text-sm">
                                Ulangi Latihan
                            </button>
                            <button onClick={() => { if (onExit) { onExit(); } else { updateSettings({ isTasykilMode: false }); } }} className="w-full py-3 bg-card hover:bg-accent text-muted-foreground hover:text-foreground border border-border font-bold rounded-xl transition-all active:scale-95 text-sm">
                                Kembali ke Bacaan
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className={isEmbedded ? "flex flex-col pb-8" : "flex flex-col min-h-screen pb-24"}>
                {/* Sticky Header and Progress Bar */}
                <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-md shadow-xs border-b border-border/80">
                    <div className="flex items-center justify-between px-4 py-2.5 max-w-5xl mx-auto gap-3">
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (onExit) {
                                    onExit();
                                } else {
                                    setIsExitModalOpen(true);
                                }
                            }}
                            className="w-9 h-9 flex items-center justify-center text-2xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full transition-colors cursor-pointer"
                            title="Keluar Mode Tasykil"
                        >
                            &times;
                        </button>

                        <div className="text-center flex-1 min-w-0">
                            <h2 className="text-lg md:text-xl font-bold font-arabic text-primary truncate" dir="rtl">{lessonData.titleArabic}</h2>
                            <h3 className="text-xs font-semibold text-muted-foreground truncate">{lessonData.title}</h3>
                        </div>

                        {/* Right Header Actions */}
                        <div className="flex items-center gap-2">
                            {/* Streak Badge */}
                            {streak >= 2 && (
                                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-500 text-xs font-bold border border-amber-500/20 animate-bounce">
                                    <Flame size={14} className="fill-amber-500" />
                                    <span>{streak}x</span>
                                </div>
                            )}

                            {/* Font Size Buttons */}
                            <div className="flex items-center rounded-xl bg-muted/60 border border-border/60 p-0.5">
                                <button
                                    onClick={handleDecreaseFontSize}
                                    className="px-2 py-1 text-xs font-bold text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
                                    title="Perkecil Font"
                                >
                                    A-
                                </button>
                                <button
                                    onClick={handleIncreaseFontSize}
                                    className="px-2 py-1 text-xs font-bold text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
                                    title="Perbesar Font"
                                >
                                    A+
                                </button>
                            </div>

                            {isReviewing && (
                                <button
                                    onClick={() => setIsReviewing(false)}
                                    className="px-3 py-1.5 bg-primary text-primary-foreground rounded-xl text-xs font-bold shadow-xs hover:bg-primary/90 transition-all"
                                >
                                    Skor
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Progress Bar inside sticky header */}
                    <div className="px-4 pb-3 max-w-5xl mx-auto">
                        <div className="w-full flex items-center gap-3">
                            <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden border border-border/40">
                                <div className="bg-primary h-2 rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
                            </div>
                            <span className="text-xs font-bold text-muted-foreground whitespace-nowrap min-w-[50px] text-right">
                                {answeredCount} / {totalInteractive}
                            </span>
                        </div>
                    </div>

                    {/* Review Mode Filter Tabs */}
                    {isReviewing && (
                        <div className="flex items-center justify-center gap-2 pb-3 px-4 max-w-md mx-auto border-t border-border/40 pt-2.5">
                            <button
                                onClick={() => setReviewFilter('all')}
                                className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${reviewFilter === 'all' ? 'bg-primary text-primary-foreground shadow-xs' : 'bg-muted/60 text-muted-foreground hover:bg-muted'}`}
                            >
                                Semua ({totalInteractive})
                            </button>
                            <button
                                onClick={() => setReviewFilter('wrong')}
                                className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${reviewFilter === 'wrong' ? 'bg-destructive text-destructive-foreground shadow-xs' : 'bg-destructive/10 text-destructive hover:bg-destructive/20'}`}
                            >
                                Salah ({wrongCount})
                            </button>
                            <button
                                onClick={() => setReviewFilter('correct')}
                                className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${reviewFilter === 'correct' ? 'bg-green-600 text-white shadow-xs' : 'bg-green-500/10 text-green-600 dark:text-green-400 hover:bg-green-500/20'}`}
                            >
                                Benar ({correctCount})
                            </button>
                        </div>
                    )}
                </div>

                {/* Main Text Container */}
                <div className="container mx-auto max-w-5xl p-4 md:p-8 flex-1 flex flex-col gap-6" id="text-container">
                    <div className="bg-card text-card-foreground border border-border p-6 md:p-10 lg:p-12 rounded-3xl shadow-sm text-right leading-loose font-arabic select-none transition-colors mt-2" dir="rtl" style={{ fontSize: 'var(--arabic-font-size)', lineHeight: 'var(--arabic-line-height)' }}>
                        {lessonData.textData.map((paragraph, pIndex) => (
                            <p key={pIndex} className="mb-8">
                                {paragraph.map((wordData, wIndex) => {
                                    const wordId = `${pIndex}-${wIndex}`;
                                    const isInteractive = normalizeTasykilOptions(wordData.tasykil_options).length > 0;
                                    const wordResult = results[wordId];
                                    const isActiveTarget = activeWord && activeWord.id === wordId;
                                    const isPopoverTarget = showPopover && popoverTargetId === wordId;

                                    let displayText = wordData.berharakat;

                                    if (isInteractive) {
                                        if (!wordResult) {
                                            displayText = wordData.gundul;
                                        } else if (wordResult.status === 'wrong') {
                                            displayText = wordResult.selectedOption;
                                        }
                                    }

                                    // Filter dimming in review mode
                                    let isDimmed = false;
                                    if (isReviewing && isInteractive && wordResult) {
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
                                    } else {
                                        boxClass += "border-transparent text-foreground cursor-default ";
                                    }

                                    return (
                                        <span
                                            key={wIndex}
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
                                                    handleWordDoubleClick(wordData, isInteractive, wordResult);
                                                }}
                                            >
                                                {displayText}
                                            </span>

                                            {/* Dynamic Popover */}
                                            {isPopoverTarget && (
                                                <div
                                                    id={`popover-${wordId}`}
                                                    className="absolute z-50 bg-card/95 backdrop-blur-md text-card-foreground border border-primary/30 rounded-2xl shadow-2xl p-2.5 w-max min-w-[4em] right-1/2 translate-x-1/2 transform transition-all text-center ring-1 ring-primary/10"
                                                    style={popoverPosition}
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <div className="absolute -top-[0.25em] right-1/2 translate-x-1/2 w-[0.5em] h-[0.5em] bg-card border-t border-l border-primary/30 transform rotate-45"></div>

                                                    <div className="relative z-10 flex flex-col gap-2">
                                                        {/* Review Mode Details in Popover */}
                                                        {wordResult ? (
                                                            <div className="flex flex-col gap-1.5 p-1 font-sans text-xs">
                                                                <div className="flex items-center justify-between gap-3 text-[11px] font-semibold border-b border-border/50 pb-1">
                                                                    <span className="text-muted-foreground">Kunci:</span>
                                                                    <span className="font-arabic text-base text-green-600 dark:text-green-400 font-bold" dir="rtl">{wordData.berharakat}</span>
                                                                </div>
                                                                {wordResult.status === 'wrong' && (
                                                                    <div className="flex items-center justify-between gap-3 text-[11px] font-semibold">
                                                                        <span className="text-destructive">Pilihan Anda:</span>
                                                                        <span className="font-arabic text-base text-destructive font-bold line-through" dir="rtl">{wordResult.selectedOption}</span>
                                                                    </div>
                                                                )}
                                                                {(wordData.irab || wordData.kamus) && (
                                                                    <button
                                                                        onClick={() => handleWordDoubleClick(wordData, true, wordResult)}
                                                                        className="mt-1 w-full py-1 px-2 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
                                                                    >
                                                                        <BookOpen size={12} />
                                                                        <span>Lihat I'rab / Kamus</span>
                                                                    </button>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            /* Active Choice Buttons */
                                                            <div className="flex flex-col gap-1.5">
                                                                {currentOptions.map((option, idx) => (
                                                                    <button
                                                                        key={idx}
                                                                        onClick={(e) => handleOptionSelect(option, e)}
                                                                        className="w-full py-1 px-3 border rounded-xl font-arabic text-center leading-normal bg-primary/5 hover:bg-primary/15 text-foreground border-primary/20 hover:border-primary/40 font-semibold shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer transition-all"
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
                                })}
                            </p>
                        ))}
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
            </div>
        </div>
    );
};

export default TasykilMode;
