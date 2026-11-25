import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, BookOpen, Check, RotateCcw } from 'lucide-react';
import DictionaryContent from '../ui/DictionaryContent';
import { stripArabicMarkup } from '../../services/localDictionaryService';

function formatLexiconToString(lexicon) {
  if (!lexicon) return '';
  if (Array.isArray(lexicon)) return lexicon.join('، ');
  return String(lexicon);
}

function parseDraftToLexicon(draft) {
  const trimmed = (draft || '').trim();
  if (!trimmed) return '';
  if (trimmed.includes(',') || trimmed.includes('،')) {
    const arr = trimmed.split(/[,،]+/).map(s => s.trim()).filter(Boolean);
    return arr.length > 1 ? arr : (arr[0] || '');
  }
  return trimmed;
}

/**
 * Dialog modal yang nyaman dan luas untuk mem-preview dan menyesuaikan lema kamus langsung di Studio.
 */
const DictionaryPreviewModal = ({ isOpen, onClose, arabicWord, explicitLexicon, onSaveLexicon }) => {
  const [draftLexicon, setDraftLexicon] = useState(() => formatLexiconToString(explicitLexicon));

  useEffect(() => {
    if (isOpen) {
      setDraftLexicon(formatLexiconToString(explicitLexicon));
    }
  }, [isOpen, explicitLexicon]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanWord = stripArabicMarkup(arabicWord || '');
  const hasChanges = formatLexiconToString(explicitLexicon).trim() !== draftLexicon.trim();

  const handleApply = () => {
    if (onSaveLexicon) {
      onSaveLexicon(parseDraftToLexicon(draftLexicon));
    }
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10050] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] bg-card text-card-foreground border border-border rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/60 bg-muted/20">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Preview & Uji Lema Kamus</h3>
              {cleanWord && (
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <span>Lafaz asli:</span>
                  <span className="font-arabic font-bold text-primary text-sm" dir="rtl">{cleanWord}</span>
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            title="Tutup (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Bar Edit Langsung Lema Lexicon */}
        <div className="px-5 py-3.5 bg-muted/30 border-b border-border/60 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-foreground">
              Uji & Edit Lema Pencarian (Lexicon):
            </label>
            {draftLexicon && (
              <button
                type="button"
                onClick={() => setDraftLexicon('')}
                className="text-[11px] text-muted-foreground hover:text-destructive flex items-center gap-1 font-medium cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Auto-Detect</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              dir="rtl"
              value={draftLexicon}
              onChange={(e) => setDraftLexicon(e.target.value)}
              placeholder="Kosongkan = auto-detect, atau ketik lema (pisah koma: على، سيد)"
              className="flex-1 px-3.5 py-2 bg-background border border-border rounded-xl text-sm font-arabic text-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
            {onSaveLexicon && (
              <button
                type="button"
                onClick={handleApply}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                  hasChanges
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                    : 'bg-primary text-primary-foreground hover:bg-primary/90'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{hasChanges ? 'Simpan ke Lexicon' : 'Selesai'}</span>
              </button>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground">
            Ketik langsung untuk menguji hasil kamus di bawah. Klik <strong>Simpan ke Lexicon</strong> untuk menerapkan ke kata ini.
          </p>
        </div>

        {/* Body Modal */}
        <div className="p-5 overflow-y-auto overscroll-contain flex-grow">
          <DictionaryContent
            arabicWord={arabicWord}
            explicitLexicon={draftLexicon}
          />
        </div>
      </div>
    </div>,
    document.body
  );
};

export default DictionaryPreviewModal;
