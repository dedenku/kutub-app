import React, { useState, useMemo } from 'react';
import { Braces, Check, Copy, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { parseStructuredErabFromExcel, resolveIrabFromData } from '../../utils/erabExcelUtils';
import { extractGrammarTaxonomy } from '../../lib/erab/rules/logatMapping';
import { stripEmbeddedSimbolLogat } from '../../utils/arabicText';

/**
 * Panel ringkas untuk menempel (paste) JSON Kolom J langsung ke data Wizard I'rab
 * tanpa mengubah properti kata lain yang sudah ada.
 */
const ErabJsonPasteBox = ({ word, onApplyJson }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [rawJson, setRawJson] = useState('');
  const [copied, setCopied] = useState(false);
  const [appliedMsg, setAppliedMsg] = useState('');

  const rawWord = useMemo(
    () => stripEmbeddedSimbolLogat(word?.berharakat || word?.gundul || ''),
    [word?.berharakat, word?.gundul]
  );

  const previewResult = useMemo(() => {
    const trimmed = rawJson.trim();
    if (!trimmed) return { status: 'empty', data: null, arabText: '', error: '' };
    const parsed = parseStructuredErabFromExcel(trimmed);
    if (!parsed) {
      return {
        status: 'error',
        data: null,
        arabText: '',
        error: 'Format JSON tidak valid. Pastikan diawali "{" dan berstruktur JSON Kolom J yang benar.',
      };
    }
    const arabText = resolveIrabFromData(parsed, rawWord);
    return { status: 'valid', data: parsed, arabText, error: '' };
  }, [rawJson, rawWord]);

  const handleCopyCurrentJson = async () => {
    if (!word?.erab_data) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(word.erab_data));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Abaikan jika clipboard tidak tersedia
    }
  };

  const handleApply = () => {
    if (previewResult.status !== 'valid' || !previewResult.data) return;
    const erabData = previewResult.data;
    const taxonomy = erabData.taxonomy || extractGrammarTaxonomy(erabData);
    onApplyJson(previewResult.arabText, erabData, taxonomy);
    setRawJson('');
    setAppliedMsg('JSON diterapkan ke Wizard!');
    setTimeout(() => setAppliedMsg(''), 2500);
    setIsOpen(false);
  };

  return (
    <div className="border border-border/80 rounded-2xl bg-muted/20 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="flex items-center gap-2 text-[11px] font-bold text-foreground hover:text-primary transition cursor-pointer flex-1 text-left"
        >
          <Braces className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Tempel JSON Kolom J (Wizard Cepat)</span>
          {appliedMsg && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
              {appliedMsg}
            </span>
          )}
          {isOpen ? <ChevronUp className="w-3.5 h-3.5 ml-auto text-muted-foreground" /> : <ChevronDown className="w-3.5 h-3.5 ml-auto text-muted-foreground" />}
        </button>

        {word?.erab_data && (
          <button
            type="button"
            onClick={handleCopyCurrentJson}
            title="Salin JSON erab_data saat ini"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-background border border-border text-[10px] font-semibold text-muted-foreground hover:text-foreground transition cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Disalin' : 'Salin JSON'}</span>
          </button>
        )}
      </div>

      {isOpen && (
        <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-border/60">
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            Tempel JSON Kolom J (format ringkas maupun lengkap <code className="font-mono">wujuh</code>). Hanya memperbarui data Wizard I'rab tanpa mengubah harakat, logat, atau makna yang sudah ada.
          </p>

          <textarea
            rows={4}
            dir="ltr"
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            placeholder='{"jenis":"isim_murab","kedudukan":"mubtada","status":"rafa","kategori":"mufrad"}'
            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-[11px] font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-y"
          />

          {previewResult.status === 'error' && (
            <div className="flex items-start gap-1.5 px-2.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-[11px]">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{previewResult.error}</span>
            </div>
          )}

          {previewResult.status === 'valid' && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-1">
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 block">
                Pratinjau Hasil Wizard ({previewResult.data.wujuh?.length || 1} wajh):
              </span>
              <p className="font-arabic text-base font-bold text-foreground text-right leading-relaxed" dir="rtl">
                {previewResult.arabText || '—'}
              </p>
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            {rawJson && (
              <button
                type="button"
                onClick={() => setRawJson('')}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
              >
                Bersihkan
              </button>
            )}
            <button
              type="button"
              disabled={previewResult.status !== 'valid'}
              onClick={handleApply}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-[11px] font-bold transition cursor-pointer"
            >
              Terapkan ke Wizard I'rab
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ErabJsonPasteBox;
