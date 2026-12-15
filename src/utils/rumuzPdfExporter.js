import { toArabicIndicDigits } from '../lib/utils';
import { fromDb } from '../lib/logat/adapter';
import { getPositionMeta } from '../lib/logat/positions';

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 20 Greek & Mathematical Selectable Unicode Symbols for Marji' & Ruju' Examples
 * (بَعْضُ اَمْثِلَةِ عَلَامَةِ الرُّجُوْعِ)
 */
export const GREEK_MARJI_SYMBOLS = [
  'φ', 'ψ', 'λ', 'γ', 'θ', 'ω', 'δ', 'α', 'β', 'μ',
  'π', 'σ', 'τ', 'η', 'ρ', 'ζ', 'ξ', 'ε', '∞', '√'
];

export function renderMarjiSymbolHTML(index) {
  const char = GREEK_MARJI_SYMBOLS[index] || '';
  return `<span style="font-family: 'Times New Roman', 'Noto Serif', serif; font-size: 16px; font-weight: 400; line-height: 1; user-select: text; -webkit-user-select: text;">${char}</span>`;
}

export function renderMarjiSymbolsTableHTML() {
  const row1 = ['φ', 'ψ', 'λ', 'γ', 'θ', 'ω', 'δ', 'α', 'β', 'μ'];
  const row2 = ['π', 'σ', 'τ', 'η', 'ρ', 'ζ', 'ξ', 'ε', '∞', '√'];

  const row1Cells = row1.map((char) => `<td class="m-sym-cell"><span class="m-sym-char">${char}</span></td>`).join('');
  const row2Cells = row2.map((char) => `<td class="m-sym-cell"><span class="m-sym-char">${char}</span></td>`).join('');

  return `
    <div class="marji-symbols-block" dir="ltr">
      <div class="marji-symbols-header">
        <span class="marji-symbols-title">بَعْضُ اَمْثِلَةِ عَلَامَةِ الرُّجُوْعِ</span>
      </div>
      <div class="marji-symbols-table-wrapper">
        <table class="marji-symbols-table">
          <tbody>
            <tr>${row1Cells}</tr>
            <tr>${row2Cells}</tr>
          </tbody>
        </table>
      </div>
    </div>
  `;
}

/**
 * Helper to render an Arabic word with floating or inline symbols in pure HTML/CSS for print
 */
function renderWordHTML(word) {
  let simbolList = [];
  if (Array.isArray(word.simbol_logat) && word.simbol_logat.length > 0) {
    simbolList = word.simbol_logat;
  } else if (word.simbol) {
    simbolList = [{ symbol: word.simbol, position: word.position || 'top-right' }];
  }

  const text = word.text || '';
  const isBracketedWord = text.startsWith('[') && text.endsWith(']') && text.length >= 2;

  // 1. Inline bracketed symbol like [اهـ], [الخ], [صلعم]
  if (isBracketedWord) {
    const rawContent = text.slice(1, -1);
    const content = escapeHtml(toArabicIndicDigits(rawContent));
    return `<span class="inline-symbol">${content}</span>`;
  }

  const inlineSymbols = simbolList.filter(s => s.position === 'hidzaaha' || s.position === 'samping');
  const floatingSymbols = simbolList.filter(s => s.position !== 'hidzaaha' && s.position !== 'samping');

  let floatingHTML = '';
  floatingSymbols.forEach(logat => {
    const raw = logat.symbol || '';
    if (!raw) return;
    const isBracketed = raw.startsWith('[') && raw.endsWith(']') && raw.length > 2;
    const clean = isBracketed ? raw.slice(1, -1) : raw;
    const display = escapeHtml(toArabicIndicDigits(clean));

    let posClass = 'sym-top-right';
    if (logat.position === 'bottom-right' || logat.position === 'tahtaha') posClass = 'sym-bottom-right';
    else if (logat.position === 'bottom-left') posClass = 'sym-bottom-left';
    else if (logat.position === 'top') posClass = 'sym-top';
    else if (logat.position === 'bottom') posClass = 'sym-bottom';
    else if (logat.position === 'top-left') posClass = 'sym-top-left';

    if (isBracketed) {
      floatingHTML += `<span class="sym-badge ${posClass}">${display}</span>`;
    } else {
      floatingHTML += `<span class="sym-floating ${posClass}">${display}</span>`;
    }
  });

  let inlineHTML = '';
  inlineSymbols.forEach(logat => {
    const raw = logat.symbol || '';
    if (!raw) return;
    const clean = raw.startsWith('[') && raw.endsWith(']') ? raw.slice(1, -1) : raw;
    const display = escapeHtml(toArabicIndicDigits(clean));
    inlineHTML += `<span class="inline-symbol">${display}</span>`;
  });

  return `
    <span class="word-unit">
      <span class="word-text">${escapeHtml(text)}${floatingHTML}</span>
      ${inlineHTML}
    </span>
  `;
}

/**
 * Generate complete standalone HTML string for A4 Print / PDF
 */
export function generateRumuzPrintHTML(rumusLogatData, itemsToPrint = null) {
  const { metadata = {}, marjiGuide = {}, rumuzList = [] } = rumusLogatData || {};
  const rawList = Array.isArray(itemsToPrint)
    ? itemsToPrint
    : (rumuzList || []).filter((it) => it.show_in_table !== false && it.showInTable !== false);
  const list = rawList.map((it, idx) => fromDb(it, idx));

  const rowsHTML = list.map((item) => {
    const maknaIndo = item.maknaPegonIndo || item.maknaIndo || '-';
    const maknaSunda = item.maknaPegonSunda || item.maknaSundaPegon || '-';

    // Build Contoh Words HTML
    let contohWordsHTML = '';
    if (item.contohWords && Array.isArray(item.contohWords) && item.contohWords.length > 0) {
      contohWordsHTML = item.contohWords.map(w => renderWordHTML(w)).join(' ');
    } else if (item.contoh) {
      const parts = item.contoh.split(/\s+/);
      contohWordsHTML = parts.map((w, idx) => {
        if (idx === 0 && item.symbol && item.position !== 'hidzaaha') {
          return renderWordHTML({ text: w, simbol_logat: [{ symbol: item.symbol, position: item.position === 'tahtaha' ? 'bottom-right' : 'top-right' }] });
        }
        return renderWordHTML({ text: w });
      }).join(' ');
    }

    const posMeta = getPositionMeta(item.position || item.makanArab);
    const posLabel = item.makanArab || posMeta.arab;
    const posClass = posMeta.key === 'tahtaha' ? 'pos-tahtaha' : posMeta.key === 'hidzaaha' ? 'pos-hidzaaha' : 'pos-fawqaha';

    return `
      <tr>
        <td class="col-no">${escapeHtml(item.noArabic || item.no)}</td>
        <td class="col-symbol">
          <div class="symbol-circle">${escapeHtml(item.symbol)}</div>
        </td>
        <td class="col-makan">
          <span class="pos-badge ${posClass}">${escapeHtml(posLabel)}</span>
        </td>
        <td class="col-musyar">${escapeHtml(item.alMusyarIlaih || item.kedudukan)}</td>
        <td class="col-irab"><span class="irab-badge">${escapeHtml(item.alIrab || '-')}</span></td>
        <td class="col-maani">
          <div class="maani-container">
            <div class="maani-indo">${escapeHtml(maknaIndo)}</div>
            <div class="maani-divider"></div>
            <div class="maani-sunda">${escapeHtml(maknaSunda)}</div>
          </div>
        </td>
        <td class="col-contoh">
          <div class="contoh-sentence" dir="rtl">${contohWordsHTML}</div>
        </td>
      </tr>
    `;
  }).join('');

  // Download timestamp string
  const now = new Date();
  const downloadTimeStr = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;

  // Marji Words HTML
  let marjiWordsHTML = '';
  if (marjiGuide.contohWords && Array.isArray(marjiGuide.contohWords)) {
    marjiWordsHTML = marjiGuide.contohWords.map(w => renderWordHTML(w)).join(' ');
  }

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>Rumus Logat</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Noto+Naskh+Arabic:wght@400;600;700&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 14mm 8mm 14mm 8mm;
      @top-center {
        content: "رُمُوزُ الْمَعَانِي فِي مَعْرِفَةِ الضَّوَابِطِ السُّونْدَاوِيَّةِ";
        font-family: 'Amiri', 'Noto Naskh Arabic', serif;
        font-size: 11px;
        font-weight: 700;
        color: #0f766e;
      }
      @bottom-left {
        content: "Diunduh dari https://sorogan.pphijaz.net/ pada: ${downloadTimeStr}";
        font-family: 'Plus Jakarta Sans', sans-serif;
        font-size: 8px;
        color: #64748b;
      }
      @bottom-right {
        content: counter(page) " / " counter(pages);
        font-family: 'Plus Jakarta Sans', sans-serif;
        font-size: 8.5px;
        color: #64748b;
      }
    }
    @page :first {
      @top-center {
        content: "";
      }
    }
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
      background: #ffffff;
      color: #0f172a;
      font-size: 11px;
      line-height: 1.4;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      direction: rtl;
    }

    /* Header Kitab */
    .header-box {
      border: 1.5px solid #0f766e;
      border-radius: 10px;
      padding: 10px 16px;
      margin-bottom: 12px;
      background: #f0fdfa;
      text-align: center;
      position: relative;
      direction: rtl;
    }
    .kitab-title {
      font-family: 'Amiri', 'Noto Naskh Arabic', serif;
      font-size: 21px;
      font-weight: 700;
      color: #115e59;
      line-height: 1.3;
      margin-bottom: 4px;
    }
    .author-block {
      font-family: 'Amiri', 'Noto Naskh Arabic', serif;
      font-size: 13px;
      color: #134e4a;
      line-height: 1.45;
      margin-top: 3px;
      direction: rtl;
    }
    .author-name {
      font-size: 14px;
      font-weight: 700;
      color: #0f766e;
    }
    .author-sub {
      font-size: 12px;
      color: #334155;
      margin-top: 1px;
    }
    .author-loc {
      font-size: 11.5px;
      color: #475569;
      margin-top: 1px;
    }

    /* Table Styles */
    table {
      width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
      margin-bottom: 12px;
      page-break-inside: auto;
    }
    thead {
      display: table-header-group;
    }
    tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }
    th {
      background-color: #f1f5f9;
      color: #134e4a;
      font-family: 'Amiri', 'Noto Naskh Arabic', serif;
      font-size: 13px;
      font-weight: 700;
      border: 1px solid #cbd5e1;
      padding: 6px 3px;
      text-align: center;
      vertical-align: middle;
      word-wrap: break-word;
      overflow-wrap: break-word;
    }
    td {
      border: 1px solid #cbd5e1;
      padding: 5px 4px;
      vertical-align: middle;
      font-family: 'Noto Naskh Arabic', serif;
      font-size: 13px;
      word-wrap: break-word;
      overflow-wrap: break-word;
    }

    /* Column Widths & Alignments */
    .col-no { width: 4.5%; text-align: center; font-weight: 700; color: #0f766e; font-size: 12px; }
    .col-symbol { width: 6%; text-align: center; }
    .col-makan { width: 9%; text-align: center; }
    .col-musyar { width: 14.5%; text-align: right; font-weight: 700; color: #042f2e; font-size: 13px; }
    .col-irab { width: 9%; text-align: center; }
    .col-maani { width: 20%; text-align: right; }
    .col-contoh { width: 37%; text-align: right; }

    /* Symbol Badge */
    .symbol-circle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 26px;
      height: 26px;
      padding: 0 4px;
      border-radius: 9999px;
      border: 1px solid #0d9488;
      background: #f0fdfa;
      color: #0f766e;
      font-weight: 700;
      font-size: 14px;
      line-height: 1;
    }

    /* Position Badges */
    .pos-badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 9999px;
      font-size: 10px;
      font-weight: 700;
    }
    .pos-fawqaha { background: #dcfce7; color: #166534; }
    .pos-tahtaha { background: #fef3c7; color: #92400e; }
    .pos-hidzaaha { background: #e0f2fe; color: #075985; }

    .irab-badge {
      display: inline-block;
      padding: 1px 5px;
      border-radius: 4px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      font-size: 10.5px;
      font-weight: 700;
      color: #334155;
    }

    /* Ma'ani 2-Line Container */
    .maani-container {
      display: flex;
      flex-direction: column;
      gap: 1px;
      text-align: right;
    }
    .maani-indo {
      font-weight: 700;
      color: #1e293b;
      font-size: 12px;
      line-height: 1.2;
    }
    .maani-divider {
      border-top: 1px solid #99f6e4;
      margin: 1px 0;
      width: 100%;
    }
    .maani-sunda {
      font-weight: 700;
      color: #0f766e;
      font-size: 12px;
      line-height: 1.2;
    }

    /* Word Units & Floating Badges */
    .contoh-sentence {
      display: inline-flex;
      flex-wrap: nowrap;
      align-items: center;
      justify-content: flex-start;
      white-space: nowrap;
      direction: rtl;
    }
    .word-unit {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      white-space: nowrap;
      margin-top: 3px;
      margin-bottom: 3px;
      margin-left: 0.45rem;
    }
    .word-text {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-family: 'Noto Naskh Arabic', serif;
      font-size: 14.5px;
      color: #0f172a;
      line-height: 1.25;
      white-space: nowrap;
    }
    .sym-floating {
      position: absolute;
      font-family: 'Noto Naskh Arabic', serif;
      font-size: 0.6em;
      font-weight: 400;
      color: #0d9488;
      line-height: 1;
      white-space: nowrap;
      z-index: 20;
    }
    .sym-badge {
      position: absolute;
      font-family: 'Noto Naskh Arabic', serif;
      font-size: 0.54em;
      font-weight: 400;
      color: #0f766e;
      background: transparent;
      border: 0.65px solid rgba(15, 118, 110, 0.5);
      border-radius: 9999px;
      min-width: 1.2em;
      height: 1.2em;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
      padding: 0 0.1em;
      box-sizing: border-box;
      white-space: nowrap;
      z-index: 20;
    }
    .sym-top-right {
      top: -0.9em;
      right: -0.35em;
    }
    .sym-bottom-right {
      bottom: -0.45em;
      right: 0em;
    }
    .sym-top {
      top: -0.9em;
      left: 50%;
      transform: translateX(-50%);
    }
    .sym-bottom {
      bottom: -0.45em;
      left: 50%;
      transform: translateX(-50%);
    }
    .sym-bottom-left {
      bottom: -0.45em;
      left: 0em;
    }
    .sym-top-left {
      top: -0.9em;
      left: -0.35em;
    }

    .inline-symbol {
      font-family: 'Noto Naskh Arabic', serif;
      font-weight: 700;
      color: #0d9488;
      font-size: 13.5px;
      margin-right: 4px;
      margin-left: 2px;
    }

    /* Marji Section matching Guide Page */
    .marji-box {
      border: 1.2px solid rgba(245, 158, 11, 0.35);
      background: #fef8ee;
      border-radius: 12px;
      padding: 12px 16px;
      margin-top: 10px;
      page-break-inside: avoid;
      direction: ltr;
      text-align: left;
    }
    .marji-symbols-block {
      margin: 0 0 10px 0;
      width: 100%;
      text-align: center;
    }
    .marji-symbols-header {
      margin-bottom: 6px;
      text-align: center;
    }
    .marji-symbols-title {
      font-family: 'Amiri', 'Noto Naskh Arabic', serif;
      font-size: 17px;
      font-weight: 700;
      color: #b91c1c; /* Authentic red calligraphy style */
      display: inline-block;
      line-height: 1.3;
    }
    .marji-symbols-table-wrapper {
      display: flex;
      justify-content: center;
      width: 100%;
    }
    .marji-symbols-table {
      width: 100%;
      max-width: 580px;
      border-collapse: collapse;
      border: 1.5px solid #0f766e;
      background: #ffffff;
      margin: 0 auto;
      border-radius: 8px;
    }
    .marji-symbols-table td {
      border: 1px solid #0f766e;
      width: 10%;
      height: 26px;
      text-align: center;
      vertical-align: middle;
      padding: 2px 1px;
    }
    .m-sym-cell {
      text-align: center;
      vertical-align: middle;
    }
    .m-sym-char {
      font-family: 'Times New Roman', 'Noto Serif', serif;
      font-size: 15px;
      font-weight: 400;
      color: #0f766e;
      user-select: text;
      -webkit-user-select: text;
    }
    .marji-desc {
      font-size: 10.5px;
      color: #334155;
      line-height: 1.45;
      margin-bottom: 8px;
      direction: ltr;
      text-align: left;
    }
    .marji-contoh-row {
      border-top: 1px solid #fde68a;
      padding-top: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .marji-label {
      font-size: 10.5px;
      font-weight: 700;
      color: #92400e;
      white-space: nowrap;
    }
    .marji-explanation {
      font-size: 9.5px;
      color: #334155;
      background: #ffffff;
      border: 1px solid #fde68a;
      border-radius: 6px;
      padding: 4px 10px;
      direction: ltr;
      text-align: left;
      flex: 1;
      max-width: 490px;
    }

    /* Footer */
    .print-footer {
      margin-top: 12px;
      text-align: center;
      font-size: 8.5px;
      color: #475569;
      border-top: 1px solid #cbd5e1;
      padding-top: 6px;
      direction: ltr;
      line-height: 1.45;
    }
    .footer-institute {
      color: #334155;
    }
    .footer-app {
      margin-top: 2px;
      color: #0f766e;
      font-size: 8px;
    }
  </style>
</head>
<body>
  <div class="header-box">
    <div class="kitab-title">${escapeHtml(metadata.title || 'رُمُوزُ الْمَعَانِي فِي مَعْرِفَةِ الضَّوَابِطِ السُّونْدَاوِيَّةِ')}</div>
    <div class="author-block">
      <div>رتّبها: <span class="author-name">ديدين كاعبال الأومام</span></div>
      <div class="author-sub">(طالب في معهد الحجازيّة الإسلامي)</div>
      <div class="author-loc">كاروت – جاوى بارات</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="col-no">الرّقم</th>
        <th class="col-symbol">الرّمز</th>
        <th class="col-makan">المكان</th>
        <th class="col-musyar">المشار إليه</th>
        <th class="col-irab">الإعراب</th>
        <th class="col-maani">المعانى</th>
        <th class="col-contoh">الامثلة</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHTML}
    </tbody>
  </table>

  <div class="marji-box" dir="ltr">
    ${renderMarjiSymbolsTableHTML()}
    <div class="marji-desc" dir="ltr">
      <div>${escapeHtml(marjiGuide.description || '')}</div>
      <div style="margin-top: 3px; color: #92400e;">${escapeHtml(marjiGuide.descriptionIndo || '')}</div>
    </div>
    <div class="marji-contoh-row" dir="ltr">
      <div style="display: flex; align-items: center; gap: 8px;">
        <span class="marji-label">Contoh Marji' & Ruju':</span>
        <div class="contoh-sentence" dir="rtl">${marjiWordsHTML}</div>
      </div>
      <div class="marji-explanation" dir="ltr">💡 ${escapeHtml(marjiGuide.exampleExplanation || '')}</div>
    </div>
  </div>

  <div class="print-footer">
    <div class="footer-institute"><strong>Pondok Pesantren Al-Hijaziyyah</strong>: Kampung Urug Babakan, Desa Cikedokan, Kec. Bayongbong, Kab. Garut – Jawa Barat | ppalhijaziyyah@gmail.com</div>
    <div class="footer-app">Diterbitkan secara digital melalui <strong>Sorogan App</strong> — Media Interaktif Pembelajaran Membaca Teks Arab Gundul</div>
  </div>
</body>
</html>`;
}

async function triggerPrintAfterFonts(targetWindow) {
  try {
    if (targetWindow?.document?.fonts?.ready) {
      await targetWindow.document.fonts.ready;
    }
  } catch {
    // ignore font readiness errors
  }
  targetWindow?.focus?.();
  targetWindow?.print?.();
}

/**
 * Triggers PDF export by opening the printable A4 HTML view in a dedicated window
 */
export function exportRumuzTableToPDF(rumusLogatData, itemsToPrint = null) {
  const htmlContent = generateRumuzPrintHTML(rumusLogatData, itemsToPrint);
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const printWindow = window.open(blobUrl, '_blank');
  if (printWindow) {
    printWindow.addEventListener('load', async () => {
      await triggerPrintAfterFonts(printWindow);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
    });
  } else {
    // If popup blocked, create a temporary iframe
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    iframe.contentDocument.open();
    iframe.contentDocument.write(htmlContent);
    iframe.contentDocument.close();
    triggerPrintAfterFonts(iframe.contentWindow).finally(() => {
      setTimeout(() => {
        if (iframe.parentNode) document.body.removeChild(iframe);
        URL.revokeObjectURL(blobUrl);
      }, 3000);
    });
  }
}
