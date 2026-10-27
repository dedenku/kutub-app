import React, { useState, useMemo } from 'react';
import { ReactSortable } from 'react-sortablejs';
import initialRumuzData from '../../data/rumus-logat.json';
import RumuzWordViewer from '../../components/guide/RumuzWordViewer';
import { copyToClipboard } from '../../utils/studioUtils';

const StudioRumuzEditor = ({ onBack }) => {
  const [rumuzData, setRumuzData] = useState(() => {
    // Try to load saved drafts from localStorage if any, or default to JSON
    const saved = localStorage.getItem('sorogan_studio_rumuz_draft');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved rumuz draft", e);
      }
    }
    return initialRumuzData;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedLanguage, setSelectedLanguage] = useState('sunda'); // 'sunda' | 'indonesia'
  const [displayMode, setDisplayMode] = useState('pegon'); // 'pegon' | 'latin' | 'compact'
  const [editingItem, setEditingItem] = useState(null); // null | item
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  const saveToLocal = (newData) => {
    setRumuzData(newData);
    localStorage.setItem('sorogan_studio_rumuz_draft', JSON.stringify(newData));
    showToast('Perubahan disimpan sementara di browser!');
  };

  // Categories
  const categories = useMemo(() => {
    const list = ['Semua'];
    rumuzData.rumuzList.forEach(item => {
      if (item.kategori && !list.includes(item.kategori)) {
        list.push(item.kategori);
      }
    });
    return list;
  }, [rumuzData.rumuzList]);

  // Filtered List
  const filteredList = useMemo(() => {
    return rumuzData.rumuzList.filter(item => {
      const matchCategory = selectedCategory === 'Semua' || item.kategori === selectedCategory;
      if (!matchCategory) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase().trim();
      const symbolMatch = (item.symbol || '').toLowerCase().includes(q);
      const kedudukanMatch = (item.kedudukan || '').includes(q) || (item.kedudukanLatin || '').toLowerCase().includes(q);
      const maknaSundaMatch = (item.maknaSundaLatin || '').toLowerCase().includes(q) || (item.maknaSundaPegon || '').includes(q);
      const maknaIndoMatch = (item.maknaIndo || '').toLowerCase().includes(q);
      const contohMatch = (item.contoh || '').includes(q);

      return symbolMatch || kedudukanMatch || maknaSundaMatch || maknaIndoMatch || contohMatch;
    });
  }, [rumuzData.rumuzList, selectedCategory, searchQuery]);

  const isDraggable = selectedCategory === 'Semua' && !searchQuery.trim();

  // Enhanced Helper to parse contoh text into words with multi-symbols
  const parseContohToWords = (contohStr, defaultSymbol, defaultPos) => {
    if (!contohStr) return [];
    const tokens = contohStr.trim().split(/\s+/);
    const words = [];
    const defaultTargetPos = defaultPos === 'tahtaha' ? 'bottom-right' : 'top-right';

    for (let token of tokens) {
      const textMatch = token.match(/^([^\[\(]+)/);
      const text = textMatch ? textMatch[1] : token;

      const bracketsMatch = token.match(/\[(.*?)\]|\((.*?)\)/g);
      if (bracketsMatch && bracketsMatch.length > 0) {
        const simbol_logat = [];
        for (let b of bracketsMatch) {
          const rawContent = b.replace(/^[\[\(]|[\]\)]$/g, '');
          const parts = rawContent.split(';');
          for (let p of parts) {
            if (!p.trim()) continue;
            let sym = p.trim();
            let pos = defaultTargetPos;
            if (sym.includes(':')) {
              const pair = sym.split(':');
              sym = pair[0].trim();
              pos = pair[1].trim() || defaultTargetPos;
            }
            simbol_logat.push({ symbol: sym, position: pos });
          }
        }
        words.push({
          text: text,
          simbol_logat: simbol_logat,
          simbol: simbol_logat[0]?.symbol || '',
          position: simbol_logat[0]?.position || defaultTargetPos
        });
      } else {
        words.push({ text: token });
      }
    }

    const hasSymbol = words.some(w => (w.simbol_logat && w.simbol_logat.length > 0) || w.simbol);
    if (!hasSymbol && defaultSymbol && words.length > 0) {
      words[0].simbol_logat = [{ symbol: defaultSymbol, position: defaultTargetPos }];
      words[0].simbol = defaultSymbol;
      words[0].position = defaultTargetPos;
    }

    return words;
  };

  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

  // Helper to renumber all items in a list consecutively (1..N & ١..N)
  const renumberList = (list) => {
    return list.map((item, idx) => {
      const newNo = idx + 1;
      const newNoArabic = String(newNo).split('').map(d => arabicDigits[d] || d).join('');
      return {
        ...item,
        no: newNo,
        noArabic: newNoArabic
      };
    });
  };

  // Drag and Drop sortable handler
  const handleSortableChange = (newList) => {
    if (!newList || newList.length === 0) return;
    const currentList = rumuzData.rumuzList;
    const isSameOrder = newList.length === currentList.length &&
      newList.every((item, idx) => item.id === currentList[idx]?.id);
    if (isSameOrder) return;

    const renumbered = renumberList(newList);
    saveToLocal({ ...rumuzData, rumuzList: renumbered });
    showToast('Urutan rumus logat berhasil diperbarui!');
  };

  // Move item 1 step up or down
  const handleMoveItem = (id, direction) => {
    const list = [...rumuzData.rumuzList];
    const currentIndex = list.findIndex(i => i.id === id);
    if (currentIndex === -1) return;
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    const [movedItem] = list.splice(currentIndex, 1);
    list.splice(targetIndex, 0, movedItem);

    const renumbered = renumberList(list);
    saveToLocal({ ...rumuzData, rumuzList: renumbered });
    showToast(`Urutan rumus #${renumbered[targetIndex].no} diperbarui!`);
  };

  // Quick Jump to specific row number
  const handleJumpToNumber = (id, currentNo) => {
    const list = [...rumuzData.rumuzList];
    const item = list.find(i => i.id === id);
    const promptText = `Pindahkan rumus '${item?.symbol || ''}' (${item?.alMusyarIlaih || item?.kedudukanLatin || ''}) ke nomor urut berapa? (1 - ${list.length})`;
    const input = window.prompt(promptText, String(currentNo));
    if (input === null) return;
    const targetNo = parseInt(input.trim(), 10);
    if (isNaN(targetNo) || targetNo < 1 || targetNo > list.length) {
      alert(`Nomor tidak valid. Harap masukkan nomor urut antara 1 dan ${list.length}.`);
      return;
    }
    if (targetNo === currentNo) return;

    const currentIndex = list.findIndex(i => i.id === id);
    if (currentIndex === -1) return;

    const targetIndex = targetNo - 1;
    const [movedItem] = list.splice(currentIndex, 1);
    list.splice(targetIndex, 0, movedItem);

    const renumbered = renumberList(list);
    saveToLocal({ ...rumuzData, rumuzList: renumbered });
    showToast(`Rumus '${item?.symbol}' dipindahkan ke nomor #${targetNo}!`);
  };

  // Handle Save (Add or Update)
  const handleSaveItem = (itemData) => {
    const list = [...rumuzData.rumuzList];
    const generatedWords = (!itemData.contohWords || itemData.contohWords.length === 0)
      ? parseContohToWords(itemData.contoh, itemData.symbol, itemData.position)
      : itemData.contohWords;

    const finalItem = {
      ...itemData,
      contohWords: generatedWords
    };

    if (isCreatingNew) {
      const newId = `rumuz-${Date.now()}`;
      const nextNo = list.length + 1;
      const noArabic = String(nextNo).split('').map(d => arabicDigits[d] || d).join('');

      list.push({
        ...finalItem,
        id: newId,
        no: nextNo,
        noArabic: noArabic
      });
    } else {
      const index = list.findIndex(i => i.id === itemData.id);
      if (index !== -1) {
        list[index] = finalItem;
      }
    }

    const renumbered = renumberList(list);
    saveToLocal({ ...rumuzData, rumuzList: renumbered });
    setEditingItem(null);
    setIsCreatingNew(false);
  };

  // Handle Delete
  const handleDeleteItem = (id) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus rumus logat ini?")) return;
    const list = rumuzData.rumuzList.filter(i => i.id !== id);
    const renumbered = renumberList(list);
    saveToLocal({ ...rumuzData, rumuzList: renumbered });
    showToast('Rumus logat berhasil dihapus.');
  };

  // Download JSON file
  const handleDownloadJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(rumuzData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "rumus-logat.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Berkas rumus-logat.json berhasil diunduh!');
  };

  // Copy JSON to clipboard
  const handleCopyJSON = async () => {
    const jsonStr = JSON.stringify(rumuzData, null, 2);
    const ok = await copyToClipboard(jsonStr);
    if (ok) {
      showToast('Seluruh data JSON rumus logat disalin ke clipboard!');
    } else {
      showToast('Gagal menyalin ke clipboard.');
    }
  };

  // Reset to original
  const handleResetToDefault = () => {
    if (!window.confirm("Kembalikan data rumus logat ke data asli bawaan? Perubahan lokal akan ditimpa.")) return;
    localStorage.removeItem('sorogan_studio_rumuz_draft');
    setRumuzData(initialRumuzData);
    showToast('Data berhasil dikembalikan ke default.');
  };

  const renderRow = (item) => {
    const masterIndex = rumuzData.rumuzList.findIndex(i => i.id === item.id);
    const isFirst = masterIndex === 0;
    const isLast = masterIndex === rumuzData.rumuzList.length - 1;

    return (
      <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-750/50 transition">
        <td className="py-2.5 px-2 text-center align-middle">
          <div className="flex items-center justify-center gap-1">
            {isDraggable && (
              <span
                className="drag-handle cursor-grab active:cursor-grabbing p-1 text-gray-400 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition select-none"
                title="Tarik & lepas untuk memindahkan urutan"
              >
                <svg className="w-4 h-4 inline-block" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M7 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 2zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 14zm6-12a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 2zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 14z" />
                </svg>
              </span>
            )}
            <button
              type="button"
              onClick={() => handleJumpToNumber(item.id, item.no)}
              className="group/num text-center font-mono hover:bg-teal-50 dark:hover:bg-teal-900/40 px-1 py-0.5 rounded transition cursor-pointer"
              title="Klik untuk memindahkan ke nomor urut tertentu"
            >
              <span className="font-arabic font-bold text-teal-600 dark:text-teal-400 block text-xs leading-none group-hover/num:underline">
                {item.noArabic}
              </span>
              <span className="text-[10px] text-gray-400 dark:text-gray-500 block leading-none font-bold group-hover/num:text-teal-600">
                #{item.no}
              </span>
            </button>
            <div className="flex flex-col gap-0.5">
              <button
                type="button"
                onClick={() => handleMoveItem(item.id, 'up')}
                disabled={isFirst}
                className="p-0.5 text-[9px] leading-none rounded text-gray-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-900/40 disabled:opacity-20 disabled:pointer-events-none transition"
                title="Geser naik (▲)"
              >
                ▲
              </button>
              <button
                type="button"
                onClick={() => handleMoveItem(item.id, 'down')}
                disabled={isLast}
                className="p-0.5 text-[9px] leading-none rounded text-gray-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-900/40 disabled:opacity-20 disabled:pointer-events-none transition"
                title="Geser turun (▼)"
              >
                ▼
              </button>
            </div>
          </div>
        </td>
        <td className="py-3 px-3 text-center align-middle">
          <span className="inline-flex items-center justify-center min-w-[2rem] h-8 px-1.5 rounded-full border border-teal-500/50 text-teal-700 dark:text-teal-300 font-arabic text-base font-bold bg-teal-50 dark:bg-teal-900/30">
            {item.symbol}
          </span>
        </td>
        <td className="py-3 px-3 align-middle">
          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
            {item.positionLabel || item.position}
          </span>
        </td>
        <td className="py-3 px-3 align-middle">
          <div className="font-arabic text-base font-bold text-gray-900 dark:text-gray-100">{item.kedudukan}</div>
          <div className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">{item.kedudukanLatin}</div>
          <div className="text-[10px] text-gray-400 truncate max-w-xs">{item.kategori}</div>
        </td>
        <td className="py-3 px-3 align-middle font-arabic text-sm">
          <div className="flex flex-col gap-0.5 text-right">
            <div className="font-bold text-gray-800 dark:text-gray-100">
              {item.maknaPegonIndo || item.maknaIndo}
            </div>
            <div className="border-t border-teal-200/60 dark:border-teal-800/50 w-full my-0.5" />
            <div className="font-bold text-teal-700 dark:text-teal-300">
              {item.maknaPegonSunda || item.maknaSundaPegon}
            </div>
          </div>
        </td>
        <td className="py-3 px-3 text-right align-middle">
          <RumuzWordViewer
            words={item.contohWords}
            fallbackText={item.contoh}
            defaultSymbol={item.symbol}
            defaultPosition={item.position === 'tahtaha' ? 'bottom-right' : 'top-right'}
          />
        </td>
        <td className="py-3 px-3 text-center align-middle">
          <div className="flex items-center justify-center gap-1.5">
            <button
              onClick={async () => {
                const snippet = `[${item.symbol}]:${item.position === 'tahtaha' ? 'bottom-right' : 'top-right'}`;
                await copyToClipboard(snippet);
                showToast(`Format '${snippet}' disalin!`);
              }}
              className="px-2 py-1 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded font-medium text-[11px] transition"
              title="Salin Format Simbol Excel ([simbol]:posisi)"
            >
              📋
            </button>
            <button
              onClick={() => {
                setIsCreatingNew(false);
                setEditingItem(item);
              }}
              className="px-2 py-1 bg-teal-100 dark:bg-teal-900/40 hover:bg-teal-200 text-teal-700 dark:text-teal-300 rounded font-medium text-[11px] transition"
              title="Edit Rumus"
            >
              ✏️ Edit
            </button>
            <button
              onClick={() => handleDeleteItem(item.id)}
              className="px-2 py-1 bg-red-100 dark:bg-red-900/40 hover:bg-red-200 text-red-600 dark:text-red-300 rounded font-medium text-[11px] transition"
              title="Hapus Rumus"
            >
              🗑️
            </button>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 text-xs font-semibold flex items-center gap-2 animate-bounce">
          <span>✅</span> {toastMessage}
        </div>
      )}

      {/* Header & Action bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 dark:border-gray-700 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <button
              onClick={onBack}
              className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 transition"
              title="Kembali ke Dashboard Studio"
            >
              ←
            </button>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
              Editor Rumus Logat (Rumuz al-Ma'ani)
            </h2>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Kelola daftar rumus nahwu marji', makna sunda, makna indonesia, posisi, dan contoh kalimat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => {
              setIsCreatingNew(true);
              setEditingItem({
                symbol: '',
                position: 'fawqaha',
                makanArab: 'فَوْقَهَا',
                alMusyarIlaih: '',
                alIrab: 'مَرْفُوعٌ',
                kategori: 'Marfu\'at',
                maknaPegonIndo: '',
                maknaPegonSunda: '',
                contoh: '',
                keterangan: ''
              });
            }}
            className="flex-1 md:flex-none px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs transition"
          >
            + Tambah Rumus
          </button>
          <button
            onClick={handleCopyJSON}
            className="flex-1 md:flex-none px-3.5 py-2 bg-orange-100 hover:bg-orange-200 dark:bg-orange-950/40 dark:hover:bg-orange-900/60 text-orange-700 dark:text-orange-300 rounded-lg text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5"
            title="Salin seluruh isi JSON ke Clipboard"
          >
            <span>📋 Copy JSON</span>
          </button>
          <button
            onClick={handleDownloadJSON}
            className="flex-1 md:flex-none px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5"
          >
            <span>💾 Unduh JSON</span>
          </button>
          <button
            onClick={handleResetToDefault}
            className="px-3 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg text-xs font-semibold transition"
            title="Reset ke data bawaan"
          >
            🔄 Reset
          </button>
        </div>
      </div>

      {/* Language & Format Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-500 dark:text-gray-400">Bahasa Pratinjau:</span>
          <div className="inline-flex p-0.5 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
            <button
              onClick={() => setSelectedLanguage('sunda')}
              className={`px-2.5 py-1 rounded text-xs font-bold transition ${
                selectedLanguage === 'sunda' ? 'bg-teal-500 text-white' : 'text-gray-600 dark:text-gray-300'
              }`}
            >
              🌿 Sunda
            </button>
            <button
              onClick={() => setSelectedLanguage('indonesia')}
              className={`px-2.5 py-1 rounded text-xs font-bold transition ${
                selectedLanguage === 'indonesia' ? 'bg-teal-500 text-white' : 'text-gray-600 dark:text-gray-300'
              }`}
            >
              🇮🇩 Indonesia
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-500 dark:text-gray-400">Terjemah Pegon:</span>
          <div className="inline-flex p-0.5 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
            <button
              onClick={() => setDisplayMode('pegon')}
              className={`px-2.5 py-1 rounded text-xs font-bold transition ${
                displayMode === 'pegon' ? 'bg-teal-500 text-white' : 'text-gray-600 dark:text-gray-300'
              }`}
            >
              📜 Tampilkan
            </button>
            <button
              onClick={() => setDisplayMode('compact')}
              className={`px-2.5 py-1 rounded text-xs font-bold transition ${
                displayMode === 'compact' ? 'bg-teal-500 text-white' : 'text-gray-600 dark:text-gray-300'
              }`}
            >
              🔲 Sembunyikan
            </button>
          </div>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari simbol, istilah, atau arti..."
            className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                selectedCategory === cat
                  ? 'bg-teal-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-xs">
        {!isDraggable && (
          <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/50 text-[11px] text-amber-800 dark:text-amber-300 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span>💡</span>
              <span>
                Mode <strong>Tarik & Lepas (Drag & Drop)</strong> aktif saat filter kategori <strong>Semua</strong> tanpa pencarian. Gunakan tombol panah <strong>▲/▼</strong> atau klik nomor urut untuk memindahkan baris sekarang.
              </span>
            </div>
            <button
              onClick={() => {
                setSelectedCategory('Semua');
                setSearchQuery('');
              }}
              className="text-teal-700 dark:text-teal-300 underline font-bold hover:text-teal-900 dark:hover:text-teal-100 whitespace-nowrap"
            >
              Tampilkan Semua
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-750 text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-gray-700 font-bold uppercase tracking-wider">
                <th className="py-2.5 px-2 text-center w-24">Urutan</th>
                <th className="py-2.5 px-3 text-center w-16">Simbol</th>
                <th className="py-2.5 px-3 w-28">Posisi</th>
                <th className="py-2.5 px-3">Kedudukan / Nahwu</th>
                <th className="py-2.5 px-3">Makna Gandul & Terjemah</th>
                <th className="py-2.5 px-3 text-right min-w-[240px]">Contoh & Makna Gandul</th>
                <th className="py-2.5 px-3 text-center w-28">Aksi</th>
              </tr>
            </thead>
            {filteredList.length === 0 ? (
              <tbody className="divide-y divide-gray-150 dark:divide-gray-700">
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-400">
                    Tidak ada data yang cocok dengan pencarian.
                  </td>
                </tr>
              </tbody>
            ) : isDraggable ? (
              <ReactSortable
                tag="tbody"
                list={rumuzData.rumuzList}
                setList={handleSortableChange}
                handle=".drag-handle"
                animation={150}
                ghostClass="bg-teal-50 dark:bg-teal-900/40"
                className="divide-y divide-gray-150 dark:divide-gray-700"
              >
                {filteredList.map((item) => renderRow(item))}
              </ReactSortable>
            ) : (
              <tbody className="divide-y divide-gray-150 dark:divide-gray-700">
                {filteredList.map((item) => renderRow(item))}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {/* Modal Edit / Tambah */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl border border-gray-200 dark:border-gray-700 my-8">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-3">
              <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">
                {isCreatingNew ? '➕ Tambah Rumus Logat Baru' : '✏️ Edit Rumus Logat'}
              </h3>
              <button
                onClick={() => setEditingItem(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl font-bold"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {/* Simbol */}
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Simbol Logat:
                </label>
                <input
                  type="text"
                  value={editingItem.symbol || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, symbol: e.target.value })}
                  placeholder="م atau [١]"
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 font-arabic text-base text-center"
                />
              </div>

              {/* Posisi Letak */}
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Posisi Letak Simbol:
                </label>
                <select
                  value={editingItem.position || 'fawqaha'}
                  onChange={(e) => {
                    const pos = e.target.value;
                    let label = 'Atas (فوقها)';
                    if (pos === 'tahtaha') label = 'Bawah (تحتها)';
                    if (pos === 'hidzaaha') label = 'Samping (حذاءها)';
                    setEditingItem({
                      ...editingItem,
                      position: pos,
                      positionLabel: label
                    });
                  }}
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 text-xs"
                >
                  <option value="fawqaha">Atas (فوقها) - Default</option>
                  <option value="tahtaha">Bawah (تحتها)</option>
                  <option value="hidzaaha">Samping (حذاءها)</option>
                </select>
              </div>

              {/* Kedudukan Arab (المشار إليه) */}
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  المشار إليه (Kedudukan Nahwu):
                </label>
                <input
                  type="text"
                  value={editingItem.alMusyarIlaih || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, alMusyarIlaih: e.target.value })}
                  placeholder="مُبْتَدَأٌ"
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 font-arabic text-sm text-right"
                  dir="rtl"
                />
              </div>

              {/* Status I'rab (الإعراب) */}
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  الإعراب (Status I'rab):
                </label>
                <input
                  type="text"
                  value={editingItem.alIrab || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, alIrab: e.target.value })}
                  placeholder="مَرْفُوعٌ / مَنْصُوبٌ / تَابِعٌ"
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 font-arabic text-sm text-right"
                  dir="rtl"
                />
              </div>

              {/* Kategori (Dapat memilih kategori yang ada atau membuat kategori baru) */}
              <div className="col-span-1 md:col-span-2">
                <div className="flex justify-between items-center mb-1">
                  <label className="block font-bold text-gray-700 dark:text-gray-300">
                    Kategori:
                  </label>
                  <span className="text-[10px] text-gray-400">
                    (Bisa pilih dari daftar atau ketik nama kategori baru)
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    list="category-suggestions"
                    value={editingItem.kategori || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, kategori: e.target.value })}
                    placeholder="Pilih atau ketik kategori baru..."
                    className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 text-xs"
                  />
                  <datalist id="category-suggestions">
                    {categories.filter(c => c !== 'Semua').map(cat => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  <span className="text-[10px] text-gray-400 self-center mr-1">Kategori saat ini:</span>
                  {categories.filter(c => c !== 'Semua').map(cat => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setEditingItem({ ...editingItem, kategori: cat })}
                      className={`text-[10px] px-2 py-0.5 rounded-md border transition ${
                        editingItem.kategori === cat
                          ? 'bg-teal-500 text-white border-teal-500 font-bold'
                          : 'bg-gray-100 dark:bg-gray-750 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Makna Indonesia (المعانى - Atas) */}
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  المعانى (Indonesia Pegon):
                </label>
                <input
                  type="text"
                  value={editingItem.maknaPegonIndo || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, maknaPegonIndo: e.target.value })}
                  placeholder="أَدَافُونْ"
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 font-arabic text-sm text-right"
                  dir="rtl"
                />
              </div>

              {/* Makna Sunda (المعانى - Bawah) */}
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  المعانى (Sunda Pegon):
                </label>
                <input
                  type="text"
                  value={editingItem.maknaPegonSunda || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, maknaPegonSunda: e.target.value })}
                  placeholder="أَرِي"
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 font-arabic text-sm text-right"
                  dir="rtl"
                />
              </div>

              {/* Contoh Kalimat Arab */}
              <div className="col-span-1 md:col-span-2">
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Contoh Kalimat (Arab):
                </label>
                <input
                  type="text"
                  value={editingItem.contoh || ''}
                  onChange={(e) => {
                    const text = e.target.value;
                    const parsed = parseContohToWords(text, editingItem.symbol, editingItem.position);
                    setEditingItem({
                      ...editingItem,
                      contoh: text,
                      contohWords: parsed
                    });
                  }}
                  placeholder="misal: زَيْدٌ قَائِمٌ[خ] atau كَانَ زَيْدٌ[فا] قَائِمًا[خا]"
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 font-arabic text-base text-right"
                  dir="rtl"
                />
                {/* Live Preview Box with Switchers */}
                <div className="mt-2 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col items-end">
                  <div className="w-full flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700 mb-2">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">Preview Tampilan Kalimat:</span>
                    <div className="flex gap-2">
                      <span className="text-[10px] text-teal-600 dark:text-teal-400 font-semibold">
                        {selectedLanguage === 'sunda' ? '🌿 Sunda' : '🇮🇩 Indonesia'} • {displayMode}
                      </span>
                    </div>
                  </div>
                  <RumuzWordViewer
                    words={editingItem.contohWords && editingItem.contohWords.length > 0 ? editingItem.contohWords : parseContohToWords(editingItem.contoh, editingItem.symbol, editingItem.position)}
                    fallbackText={editingItem.contoh}
                    language={selectedLanguage}
                    displayMode={displayMode}
                    defaultSymbol={editingItem.symbol}
                    defaultPosition={editingItem.position === 'tahtaha' ? 'bottom-right' : 'top-right'}
                  />
                </div>
              </div>

              {/* Keterangan Tambahan */}
              <div className="col-span-1 md:col-span-2">
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Keterangan / Fungsi Nahwu:
                </label>
                <textarea
                  rows={2}
                  value={editingItem.keterangan || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, keterangan: e.target.value })}
                  placeholder="Penjelasan ringkas tentang kedudukan dan fungsi rumus nahwu..."
                  className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 text-xs"
                />
              </div>
            </div>

            {/* Buttons */}
            <div className="flex justify-end gap-2 pt-3 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg text-xs font-semibold transition"
              >
                Batal
              </button>
              <button
                onClick={() => handleSaveItem(editingItem)}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs transition"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudioRumuzEditor;
