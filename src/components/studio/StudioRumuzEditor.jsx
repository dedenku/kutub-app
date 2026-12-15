import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ReactSortable } from 'react-sortablejs';
import {
  ArrowLeft,
  Plus,
  Search,
  X,
  Copy,
  Download,
  RotateCcw,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Check,
  AlertTriangle,
  Sparkles,
  BookOpen,
  Palette,
  ExternalLink,
  Languages,
  CheckSquare,
  Square,
  Save,
  RefreshCw,
  Eye,
  EyeOff
} from 'lucide-react';
import unifiedLogatData from '../../data/rumus-logat-unified.json';
import RumuzWordViewer from '../rumuz/RumuzWordViewer';
import { copyToClipboard } from '../../utils/studioUtils';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import {
  fetchRumusLogatList,
  fetchRumusLogatListWithSource,
  fetchRumusLogatMetadata,
  saveRumusLogatMetadata,
  saveRumusLogatItem,
  syncAllRumusLogatToCloud,
  reorderRumusLogat,
  deleteRumusLogatItem
} from '../../services/rumusLogatService';
import { KEDUDUKAN_LIST, KEDUDUKAN_GROUPS } from '../../lib/erab/rules/grammaticalData';
import { fromDb } from '../../lib/logat/adapter';
import { getPositionMeta } from '../../lib/logat/positions';
import { Printer } from 'lucide-react';

// Helper membuat set simbol yang aktif di palet cepat studio bawaan
const getInitialPaletteSymbolSet = () => {
  const set = new Set();
  try {
    (unifiedLogatData?.paletteGroups || []).forEach(group => {
      (group.items || []).forEach(item => {
        if (item.symbol) set.add(item.symbol.trim());
      });
    });
  } catch (e) {
    // ignore
  }
  return set;
};

const StudioRumuzEditor = ({ onBack }) => {
  const [rumuzData, setRumuzData] = useState(() => {
    // Prioritas: localStorage draft (jika valid & jumlahnya sama dengan data master terbaru serta kolom terisi) -> data terpadu
    const saved = localStorage.getItem('sorogan_studio_rumuz_draft_v2') || localStorage.getItem('sorogan_studio_rumuz_draft');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const hasValidNames = Array.isArray(parsed?.rumuzList) && parsed.rumuzList.some(i => i.alMusyarIlaih || i.al_musyar_ilaih);
        if (parsed && Array.isArray(parsed.rumuzList) && parsed.rumuzList.length > 0 && hasValidNames) {
          return parsed;
        }
      } catch (e) {
        console.error("Gagal membaca draft rumuz tersimpan:", e);
      }
    }

    // Inisialisasi awal dengan menggabungkan status palet cepat
    const paletteSet = getInitialPaletteSymbolSet();
    const mergedList = (unifiedLogatData?.rumuzList || []).map(item => ({
      ...item,
      isInPalette: item.isInPalette !== undefined ? item.isInPalette : (item.is_in_palette !== undefined ? item.is_in_palette : paletteSet.has((item.symbol || '').trim())),
      showInTable: item.showInTable !== undefined ? item.showInTable : (item.show_in_table !== undefined ? item.show_in_table : true),
      kedudukan_id: item.kedudukan_id || null
    }));

    return {
      ...unifiedLogatData,
      rumuzList: mergedList
    };
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [hasPendingMasterReset, setHasPendingMasterReset] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [paletteFilter, setPaletteFilter] = useState('all'); // 'all' | 'palette_only' | 'not_palette'
  const [tableVisibilityFilter, setTableVisibilityFilter] = useState('all'); // 'all' | 'table_only' | 'hidden_only'
  const [selectedLanguage, setSelectedLanguage] = useState('sunda'); // 'sunda' | 'indonesia'
  const [displayMode, setDisplayMode] = useState('pegon'); // 'pegon' | 'compact'
  const [editingItem, setEditingItem] = useState(null); // null | item
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [showDownloadPdf, setShowDownloadPdf] = useState(() => {
    return rumuzData?.metadata?.showDownloadPdf ?? rumuzData?.metadata?.show_download_pdf ?? true;
  });
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');
  const toastTimerRef = useRef(null);
  const [showSimbolLogat, setShowSimbolLogat] = useState(() => {
    return rumuzData?.metadata?.showSimbolLogat ?? rumuzData?.metadata?.show_simbol_logat ?? true;
  });

  const showToast = (msg, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastType(type);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 3500);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Muat data dari Supabase saat awal jika terkonfigurasi
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let isMounted = true;
    const loadFromCloud = async () => {
      try {
        const { items: cloudList, source } = await fetchRumusLogatListWithSource({ forceRefresh: true });
        if (isMounted && source === 'cloud' && Array.isArray(cloudList) && cloudList.length > 0) {
          const mappedList = cloudList.map((item, idx) => fromDb(item, idx));
          setRumuzData(prev => ({
            ...prev,
            rumuzList: mappedList
          }));
          try {
            window.dispatchEvent(new CustomEvent('sorogan-palette-updated'));
          } catch (e) { }
        }

        const cloudMeta = await fetchRumusLogatMetadata();
        if (isMounted && cloudMeta) {
          const isPdfActive = cloudMeta.show_download_pdf !== undefined
            ? cloudMeta.show_download_pdf
            : (cloudMeta.marji_guide?.showDownloadPdf ?? true);
          setShowDownloadPdf(isPdfActive);

          const isSimbolActive = cloudMeta.show_simbol_logat !== undefined
            ? cloudMeta.show_simbol_logat
            : (cloudMeta.marji_guide?.showSimbolLogat ?? cloudMeta.showSimbolLogat ?? true);
          setShowSimbolLogat(isSimbolActive);

          setRumuzData(prev => ({
            ...prev,
            metadata: {
              ...(prev.metadata || {}),
              ...cloudMeta,
              showDownloadPdf: isPdfActive,
              showSimbolLogat: isSimbolActive
            }
          }));
        }
      } catch (e) {
        console.warn("Gagal memuat data rumus dari cloud:", e);
      }
    };

    loadFromCloud();
    return () => { isMounted = false; };
  }, []);

  const saveToLocal = (newData) => {
    setRumuzData(newData);
    try {
      localStorage.setItem('sorogan_studio_rumuz_draft_v2', JSON.stringify(newData));
      window.dispatchEvent(new CustomEvent('sorogan-palette-updated'));
    } catch (e) {
      console.warn("Gagal menyimpan ke localStorage:", e);
    }
  };

  // Daftar Kategori Unik
  const categories = useMemo(() => {
    const list = ['Semua'];
    (rumuzData?.rumuzList || []).forEach(item => {
      if (item.kategori && !list.includes(item.kategori)) {
        list.push(item.kategori);
      }
    });
    return list;
  }, [rumuzData?.rumuzList]);

  // State staging untuk urutan yang belum tersimpan (berbasis ID agar edit lain tidak hilang)
  const [pendingOrderIds, setPendingOrderIds] = useState(null); // null = tidak ada perubahan urutan
  const hasPendingOrder = pendingOrderIds !== null;

  // Daftar yang ditampilkan di tabel (turunkan dari rumuzData agar toggle/edit tetap sinkron)
  const displayList = useMemo(() => {
    const base = rumuzData?.rumuzList || [];
    if (!pendingOrderIds) return base;
    const byId = new Map(base.map(i => [i.id, i]));
    return renumberList(pendingOrderIds.map(id => byId.get(id)).filter(Boolean));
  }, [pendingOrderIds, rumuzData?.rumuzList]);

  // Filtered List berdasarkan pencarian, kategori, status palet, dan visibilitas tabel
  const filteredList = useMemo(() => {
    return displayList.filter(item => {
      const matchCategory = selectedCategory === 'Semua' || item.kategori === selectedCategory;
      if (!matchCategory) return false;

      if (paletteFilter === 'palette_only' && !item.isInPalette) return false;
      if (paletteFilter === 'not_palette' && item.isInPalette) return false;

      if (tableVisibilityFilter === 'table_only' && item.showInTable === false) return false;
      if (tableVisibilityFilter === 'hidden_only' && item.showInTable !== false) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase().trim();
      const symbolMatch = (item.symbol || '').toLowerCase().includes(q);
      const kedudukanMatch = (item.kedudukan || '').includes(q) || (item.kedudukanLatin || '').toLowerCase().includes(q) || (item.alMusyarIlaih || '').includes(q);
      const maknaSundaMatch = (item.maknaSundaLatin || '').toLowerCase().includes(q) || (item.maknaSundaPegon || '').includes(q) || (item.maknaPegonSunda || '').includes(q);
      const maknaIndoMatch = (item.maknaIndo || '').toLowerCase().includes(q) || (item.maknaPegonIndo || '').includes(q);
      const contohMatch = (item.contoh || '').includes(q);

      return symbolMatch || kedudukanMatch || maknaSundaMatch || maknaIndoMatch || contohMatch;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayList, selectedCategory, paletteFilter, tableVisibilityFilter, searchQuery]);

  const isDraggable = selectedCategory === 'Semua' && paletteFilter === 'all' && tableVisibilityFilter === 'all' && !searchQuery.trim();

  // Helper mem-parse contoh kalimat teks menjadi array objek token kata untuk viewer
  const parseContohToWords = (contohStr, defaultSymbol, defaultPos) => {
    if (!contohStr) return [];
    const tokens = contohStr.trim().split(/\s+/);
    const words = [];
    const defaultTargetPos = defaultPos === 'tahtaha' || defaultPos === 'bottom' ? 'bottom-right' : 'top-right';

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

  // Helper menomori ulang seluruh item secara urut (1..N & ١..N)
  const renumberList = (list) => {
    return list.map((item, idx) => {
      const newNo = idx + 1;
      const newNoArabic = String(newNo).split('').map(d => arabicDigits[d] || d).join('');
      return {
        ...item,
        no: newNo,
        noArabic: newNoArabic,
        no_arabic: newNoArabic,
        order_index: idx,
        orderIndex: idx,
      };
    });
  };

  // Drag and drop sorting handler — hanya update staging ID lokal, buang properti react-sortablejs
  const handleSortableChange = (newList) => {
    if (!newList || newList.length === 0) return;
    const clean = newList.map((item) => {
      const rest = { ...item };
      delete rest.chosen;
      delete rest.selected;
      return rest;
    });
    const currentList = displayList;
    const isSameOrder = clean.length === currentList.length &&
      clean.every((item, idx) => item.id === currentList[idx]?.id);
    if (isSameOrder) return;
    setPendingOrderIds(clean.map(item => item.id));
  };

  // Pindah 1 baris ke atas / bawah — hanya update staging ID lokal
  const handleMoveItem = (id, direction) => {
    const list = [...displayList];
    const currentIndex = list.findIndex(i => i.id === id);
    if (currentIndex === -1) return;
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    const [movedItem] = list.splice(currentIndex, 1);
    list.splice(targetIndex, 0, movedItem);
    setPendingOrderIds(list.map(item => item.id));
  };

  // Simpan urutan: commit pendingOrderIds ke rumuzData & Supabase
  const handleSaveOrder = async () => {
    if (!pendingOrderIds) return;
    const committed = renumberList(displayList);
    saveToLocal({ ...rumuzData, rumuzList: committed });
    setPendingOrderIds(null);
    if (isSupabaseConfigured) {
      setIsSyncing(true);
      try {
        await reorderRumusLogat(committed);
        showToast('Urutan rumus logat berhasil disimpan ke Supabase!');
      } catch (err) {
        console.warn('Gagal sync urutan ke Supabase:', err);
        showToast(`Gagal sync urutan ke Supabase: ${err.message || 'Tersimpan lokal'}`, 'error');
      } finally {
        setIsSyncing(false);
      }
    } else {
      showToast('Urutan rumus logat berhasil disimpan!');
    }
  };

  // Batalkan perubahan urutan
  const handleCancelOrder = () => {
    setPendingOrderIds(null);
    showToast('Perubahan urutan dibatalkan');
  };

  // Lompat cepat ke nomor baris tertentu — hanya update staging ID lokal
  const handleJumpToNumber = (id, currentNo) => {
    const list = [...displayList];
    const currentIndex = list.findIndex(i => i.id === id);
    if (currentIndex === -1) return;

    const item = list[currentIndex];
    const currentDisplayNo = currentIndex + 1;
    const promptText = `Pindahkan rumus '${item?.symbol || ''}' (${item?.alMusyarIlaih || item?.kedudukanLatin || ''}) ke nomor urut berapa? (1 - ${list.length})`;
    const input = window.prompt(promptText, String(currentDisplayNo || currentNo));
    if (input === null) return;
    const targetNo = parseInt(input.trim(), 10);
    if (isNaN(targetNo) || targetNo < 1 || targetNo > list.length) {
      alert(`Nomor tidak valid. Masukkan nomor antara 1 dan ${list.length}.`);
      return;
    }
    if (targetNo === currentDisplayNo) return;

    const targetIndex = targetNo - 1;
    const [movedItem] = list.splice(currentIndex, 1);
    list.splice(targetIndex, 0, movedItem);
    setPendingOrderIds(list.map(i => i.id));
  };

  // Toggle status masuk palet cepat studio
  const handleTogglePalette = async (id) => {
    const prevList = rumuzData?.rumuzList || [];
    let updatedItem = null;
    const list = prevList.map(item => {
      if (item.id === id) {
        const nextState = !item.isInPalette;
        updatedItem = { ...item, isInPalette: nextState };
        return updatedItem;
      }
      return item;
    });
    saveToLocal({ ...rumuzData, rumuzList: list });
    if (isSupabaseConfigured && updatedItem) {
      try {
        await saveRumusLogatItem(updatedItem);
        showToast(`Status palet cepat '${updatedItem?.symbol}' diperbarui`);
      } catch (err) {
        console.warn('Gagal update palet ke Supabase:', err);
        saveToLocal({ ...rumuzData, rumuzList: prevList });
        showToast(`Gagal memperbarui palet: ${err.message || 'Coba lagi'}`, 'error');
      }
    } else {
      showToast(`Status palet cepat '${updatedItem?.symbol}' diperbarui`);
    }
  };

  // Toggle status tampil / sembunyi dari tabel publik /rumus-logat
  const handleToggleShowInTable = async (id) => {
    const prevList = rumuzData?.rumuzList || [];
    let updatedItem = null;
    const list = prevList.map(item => {
      if (item.id === id) {
        const nextVal = item.showInTable !== undefined ? !item.showInTable : false;
        updatedItem = {
          ...item,
          showInTable: nextVal
        };
        return updatedItem;
      }
      return item;
    });

    saveToLocal({ ...rumuzData, rumuzList: list });
    const label = updatedItem?.alMusyarIlaih || updatedItem?.kedudukanLatin || updatedItem?.symbol || '';
    if (isSupabaseConfigured && updatedItem) {
      try {
        await saveRumusLogatItem(updatedItem);
        showToast(`Rumus '${label}' ${updatedItem?.showInTable ? 'ditampilkan' : 'disembunyikan'} di tabel publik`);
      } catch (err) {
        console.warn('Gagal update status tabel publik ke Supabase:', err);
        saveToLocal({ ...rumuzData, rumuzList: prevList });
        showToast(`Gagal mengubah visibilitas tabel: ${err.message || 'Coba lagi'}`, 'error');
      }
    } else {
      showToast(`Rumus '${label}' ${updatedItem?.showInTable ? 'ditampilkan' : 'disembunyikan'} di tabel publik`);
    }
  };

  // Simpan Item (Tambah atau Perbarui)
  const handleSaveItem = async (itemData) => {
    const list = [...(rumuzData?.rumuzList || [])];

    // Cek apakah simbol atau posisi berubah dari data asli
    const originalItem = list.find(i => i.id === itemData.id);
    const symbolChanged = originalItem && (
      (originalItem.symbol || '') !== (itemData.symbol || '') ||
      (originalItem.position || '') !== (itemData.position || '')
    );

    // Regenerasi contohWords jika: (1) belum ada, (2) simbol/posisi berubah
    const generatedWords = (!itemData.contohWords || itemData.contohWords.length === 0 || symbolChanged)
      ? parseContohToWords(itemData.contoh, itemData.symbol, itemData.position)
      : itemData.contohWords;

    let targetItem = {
      ...itemData,
      contohWords: generatedWords
    };

    if (isCreatingNew) {
      const newId = `rumuz-${Date.now()}`;
      const nextNo = list.length + 1;
      const noArabic = String(nextNo).split('').map(d => arabicDigits[d] || d).join('');

      targetItem = {
        ...targetItem,
        id: newId,
        no: nextNo,
        noArabic: noArabic
      };
      list.push(targetItem);
    } else {
      const index = list.findIndex(i => i.id === itemData.id);
      if (index !== -1) {
        list[index] = targetItem;
      }
    }

    const renumbered = renumberList(list);
    const savedTarget = renumbered.find(i => i.id === targetItem.id) || targetItem;
    saveToLocal({ ...rumuzData, rumuzList: renumbered });

    // Sync ke Supabase
    if (isSupabaseConfigured) {
      setIsSyncing(true);
      try {
        await saveRumusLogatItem(savedTarget);
        setEditingItem(null);
        setIsCreatingNew(false);
        showToast('Rumus berhasil disimpan dan disinkronkan ke Supabase!');
      } catch (err) {
        console.error('Gagal simpan ke Supabase:', err);
        showToast(`Gagal menyimpan ke Supabase: ${err.message || 'Coba lagi'}`, 'error');
      } finally {
        setIsSyncing(false);
      }
    } else {
      setEditingItem(null);
      setIsCreatingNew(false);
      showToast('Rumus berhasil disimpan di lokal browser');
    }
  };

  // Hapus Item
  const handleDeleteItem = async (id) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus rumus logat ini?")) return;
    const list = (rumuzData?.rumuzList || []).filter(i => i.id !== id);
    const renumbered = renumberList(list);
    saveToLocal({ ...rumuzData, rumuzList: renumbered });

    if (isSupabaseConfigured) {
      try {
        await deleteRumusLogatItem(id);
        await reorderRumusLogat(renumbered);
        showToast('Rumus logat dihapus dari Supabase');
      } catch (err) {
        console.error('Gagal hapus dari Supabase:', err);
        showToast(`Gagal hapus dari Supabase: ${err.message || 'Tersimpan lokal'}`, 'error');
      }
    } else {
      showToast('Rumus logat berhasil dihapus');
    }
  };

  // Unduh Berkas JSON Terpadu
  const handleDownloadJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(rumuzData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "rumus-logat.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Berkas rumus-logat.json berhasil diunduh');
  };

  // Salin JSON ke Clipboard
  const handleCopyJSON = async () => {
    const jsonStr = JSON.stringify(rumuzData, null, 2);
    const ok = await copyToClipboard(jsonStr);
    if (ok) {
      showToast('Seluruh data JSON rumus logat disalin ke clipboard');
    } else {
      showToast('Gagal menyalin ke clipboard');
    }
  };

  // Reset ke Default
  const handleResetToDefault = () => {
    if (!window.confirm("Kembalikan data rumus logat ke data asli bawaan? Perubahan lokal akan ditimpa.")) return;
    localStorage.removeItem('sorogan_studio_rumuz_draft');
    localStorage.removeItem('sorogan_studio_rumuz_draft_v2');
    localStorage.removeItem('sorogan_rumus_logat_cache');
    localStorage.removeItem('sorogan_rumus_logat_cache_v2');
    localStorage.removeItem('sorogan_rumus_metadata_cache');
    localStorage.removeItem('sorogan_rumus_metadata_cache_v2');
    const paletteSet = getInitialPaletteSymbolSet();
    const mergedList = renumberList((unifiedLogatData?.rumuzList || []).map((item, idx) => fromDb({
      ...item,
      isInPalette: item.isInPalette !== undefined ? item.isInPalette : (item.is_in_palette !== undefined ? item.is_in_palette : paletteSet.has((item.symbol || '').trim())),
      showInTable: item.showInTable !== undefined ? item.showInTable : (item.show_in_table !== undefined ? item.show_in_table : true),
      kedudukan_id: item.kedudukan_id || null
    }, idx)));
    const nextData = {
      ...unifiedLogatData,
      metadata: rumuzData?.metadata || unifiedLogatData?.metadata,
      marjiGuide: rumuzData?.marjiGuide || unifiedLogatData?.marjiGuide,
      rumuzList: mergedList
    };
    saveToLocal(nextData);
    setHasPendingMasterReset(true);
    try {
      window.dispatchEvent(new CustomEvent('sorogan-palette-updated'));
    } catch (e) { }
    showToast('Data berhasil dikembalikan ke data master. Klik "Simpan ke Cloud" untuk menerapkan ke Supabase.');
  };

  const handleSaveMasterToCloud = async () => {
    setIsSyncing(true);
    try {
      await syncAllRumusLogatToCloud(rumuzData?.rumuzList || [], null);
      setHasPendingMasterReset(false);
      showToast('Seluruh data master rumus logat berhasil disimpan ke Supabase!');
    } catch (err) {
      console.error('Gagal menyimpan master rumus logat ke Supabase:', err);
      showToast(`Gagal menyimpan ke Supabase: ${err.message || 'Terjadi kesalahan'}`, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  // Muat ulang paksa dari Supabase
  const handleRefreshCloud = async () => {
    setIsLoading(true);
    try {
      localStorage.removeItem('sorogan_studio_rumuz_draft');
      localStorage.removeItem('sorogan_studio_rumuz_draft_v2');
      localStorage.removeItem('sorogan_rumus_logat_cache');
      localStorage.removeItem('sorogan_rumus_logat_cache_v2');
      localStorage.removeItem('sorogan_rumus_metadata_cache');
      localStorage.removeItem('sorogan_rumus_metadata_cache_v2');
      const cloudList = await fetchRumusLogatList({ forceRefresh: true });
      if (Array.isArray(cloudList) && cloudList.length > 0) {
        const mappedList = cloudList.map((item, idx) => fromDb(item, idx));
        setRumuzData(prev => ({ ...prev, rumuzList: mappedList }));
        try {
          window.dispatchEvent(new CustomEvent('sorogan-palette-updated'));
        } catch (e) { }
        showToast(`Berhasil memuat ${mappedList.length} rumus logat dari Supabase!`);
      } else {
        showToast('Data cloud kosong, beralih ke data lokal');
      }
    } catch (e) {
      console.warn('Gagal refresh dari Supabase:', e);
      showToast('Gagal memuat dari Supabase');
    } finally {
      setIsLoading(false);
    }
  };

  // Toggle tampilkan tombol download PDF di halaman publik /rumus-logat
  const handleToggleDownloadPdf = async () => {
    const nextVal = !showDownloadPdf;
    setShowDownloadPdf(nextVal);

    const updatedMeta = {
      ...(rumuzData?.metadata || unifiedLogatData?.metadata || {}),
      showDownloadPdf: nextVal,
      show_download_pdf: nextVal
    };

    saveToLocal({
      ...rumuzData,
      metadata: updatedMeta
    });

    if (isSupabaseConfigured) {
      try {
        await saveRumusLogatMetadata(updatedMeta);
        showToast(`Tombol Unduh PDF ${nextVal ? 'diaktifkan' : 'dinonaktifkan'} di halaman publik`);
      } catch (err) {
        console.warn('Gagal sinkron metadata ke Supabase:', err);
        showToast(`Gagal sinkron metadata: ${err.message || 'Tersimpan lokal'}`, 'error');
      }
    } else {
      showToast(`Tombol Unduh PDF ${nextVal ? 'diaktifkan' : 'dinonaktifkan'}`);
    }
  };

  // Toggle tampilkan simbol logat di halaman publik /rumus-logat
  const handleToggleShowSimbolLogat = async () => {
    const nextVal = !showSimbolLogat;
    setShowSimbolLogat(nextVal);

    const updatedMeta = {
      ...(rumuzData?.metadata || unifiedLogatData?.metadata || {}),
      showSimbolLogat: nextVal,
      show_simbol_logat: nextVal,
      marji_guide: {
        ...(rumuzData?.metadata?.marji_guide || rumuzData?.marjiGuide || unifiedLogatData?.marjiGuide || {}),
        showSimbolLogat: nextVal
      }
    };

    saveToLocal({
      ...rumuzData,
      metadata: updatedMeta
    });

    if (isSupabaseConfigured) {
      try {
        await saveRumusLogatMetadata(updatedMeta);
        showToast(`Tampilan Simbol Logat publik ${nextVal ? 'diaktifkan' : 'disembunyikan'}`);
      } catch (err) {
        console.warn('Gagal sinkron metadata simbol logat ke Supabase:', err);
        showToast(`Gagal sinkron metadata: ${err.message || 'Tersimpan lokal'}`, 'error');
      }
    } else {
      showToast(`Tampilan Simbol Logat publik ${nextVal ? 'diaktifkan' : 'disembunyikan'}`);
    }
  };

  // Render Baris Tabel
  const renderRow = (item) => {
    const masterIndex = displayList.findIndex(i => i.id === item.id);
    const isFirst = masterIndex === 0;
    const isLast = masterIndex === displayList.length - 1;

    return (
      <tr key={item.id} className="hover:bg-muted/40 transition group border-b border-border/50" dir="rtl">
        {/* Kolom Kedudukan & Kategori Nahwu */}
        <td className="py-2.5 px-3 align-middle">
          <div className="font-arabic text-base font-bold text-foreground leading-snug">
            {item.alMusyarIlaih || item.al_musyar_ilaih || item.kedudukan || '–'}
          </div>
          <div className="text-[11px] font-bold text-primary" dir="ltr">{item.kedudukanLatin || item.al_musyar_ilaih_latin || item.name || ''}</div>
          <div className="text-[10px] text-muted-foreground flex items-center gap-1.5 flex-wrap">
            <span>{item.kategori}</span>
            {item.kedudukan_id?.startsWith('group_') && (
              <span className="px-1.5 py-0.2 rounded-sm bg-amber-500/10 text-amber-600 dark:text-amber-400 font-sans text-[9px] font-bold border border-amber-500/20" dir="ltr">
                ★ Multi-I'rab
              </span>
            )}
          </div>
        </td>

        {/* Kolom Makna Gandul Pegon */}
        <td className="py-2.5 px-3 align-middle font-arabic text-sm">
          <div className="flex flex-col gap-0.5">
            <div className="font-bold text-foreground leading-tight">{item.maknaPegonIndo || item.makna_pegon_indo || item.maknaIndo || '–'}</div>
            <div className="border-t border-border/60 w-full my-0.5" />
            <div className="font-bold text-primary leading-tight">{item.maknaPegonSunda || item.makna_pegon_sunda || item.maknaSundaPegon || '–'}</div>
          </div>
        </td>

        {/* Kolom Contoh Kalimat & Pratinjau Interaktif */}
        <td className="py-2.5 px-3 text-right align-middle min-w-[160px]">
          <RumuzWordViewer
            words={item.contohWords || item.contoh_words}
            fallbackText={item.contoh}
            defaultSymbol={item.symbol}
            defaultPosition={item.position === 'tahtaha' || item.position === 'bottom' ? 'bottom-right' : 'top-right'}
          />
        </td>

        {/* Kolom Visibilitas Tabel Publik */}
        <td className="py-2.5 px-2 text-center align-middle" dir="ltr">
          <button
            type="button"
            onClick={() => handleToggleShowInTable(item.id)}
            className={`w-8 h-8 rounded-lg border transition inline-flex items-center justify-center cursor-pointer ${item.showInTable !== false
              ? 'bg-primary/10 text-primary border-primary/30 hover:bg-primary/20'
              : 'bg-muted text-muted-foreground border-border/60 opacity-50 hover:opacity-100'
            }`}
            title={item.showInTable !== false ? 'Tampil di tabel publik – klik untuk sembunyikan' : 'Tersembunyi dari tabel publik – klik untuk tampilkan'}
          >
            {item.showInTable !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>
        </td>

        {/* Kolom Palet Cepat Studio */}
        <td className="py-2.5 px-2 text-center align-middle" dir="ltr">
          <button
            type="button"
            onClick={() => handleTogglePalette(item.id)}
            className={`w-8 h-8 rounded-lg border transition inline-flex items-center justify-center cursor-pointer ${item.isInPalette
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
              : 'bg-muted text-muted-foreground border-border/60 opacity-50 hover:opacity-100'
            }`}
            title={item.isInPalette ? 'Aktif di Palet Cepat – klik untuk lepas' : 'Non-aktif di Palet Cepat – klik untuk aktifkan'}
          >
            {item.isInPalette ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
          </button>
        </td>

        {/* Kolom Aksi — compact icon-only */}
        <td className="py-2.5 px-2 text-center align-middle" dir="ltr">
          <div className="flex items-center justify-center gap-1">
            <button
              type="button"
              onClick={async () => {
                const pos = item.position === 'tahtaha' || item.position === 'bottom' ? 'br' : 'tr';
                const snippet = `[${item.symbol}:${pos}]`;
                await copyToClipboard(snippet);
                showToast(`Format '${snippet}' disalin`);
              }}
              className="w-7 h-7 flex items-center justify-center bg-muted hover:bg-card border border-border rounded-lg text-muted-foreground hover:text-foreground transition cursor-pointer"
              title="Salin format [simbol:posisi]"
            >
              <Copy className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsCreatingNew(false);
                setEditingItem({
                  ...item,
                  isInPalette: item.isInPalette ?? true,
                  showInTable: item.showInTable !== false,
                  kedudukan_id: item.kedudukan_id || ''
                });
              }}
              className="w-7 h-7 flex items-center justify-center bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-lg transition cursor-pointer"
              title="Edit Rumus"
            >
              <Pencil className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => handleDeleteItem(item.id)}
              className="w-7 h-7 flex items-center justify-center bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/20 rounded-lg transition cursor-pointer"
              title="Hapus Rumus"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </td>

        {/* Kolom Posisi */}
        <td className="py-2.5 px-3 text-center align-middle">
          <span className={`inline-block px-2 py-1 rounded-full text-[10px] font-bold border font-arabic ${
            item.position === 'tahtaha' ? 'bg-muted text-muted-foreground border-border'
            : item.position === 'hidzaaha' ? 'bg-accent text-accent-foreground border-border'
            : 'bg-primary/10 text-primary border-primary/20'
          }`}>
            {item.position === 'tahtaha' ? 'تَحْتَهَا' : item.position === 'hidzaaha' ? 'حِذَاءَهَا' : 'فَوْقَهَا'}
          </span>
        </td>

        {/* Kolom Simbol Logat */}
        <td className="py-2.5 px-3 text-center align-middle">
          <span className="inline-flex items-center justify-center min-w-[2.2rem] h-8 px-2 rounded-full border border-primary/40 text-primary font-arabic text-base font-bold bg-primary/5 shadow-2xs">
            {item.symbol}
          </span>
        </td>

        {/* Kolom Urutan & Drag Handle */}
        <td className="py-2.5 px-2 text-center align-middle" dir="ltr">
          <div className="flex items-center justify-center gap-0.5">
            {isDraggable && (
              <span
                className="drag-handle cursor-grab active:cursor-grabbing p-1 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition select-none"
                title="Tarik & lepas untuk memindahkan urutan"
              >
                <GripVertical className="w-3.5 h-3.5" />
              </span>
            )}
            <button
              type="button"
              onClick={() => handleJumpToNumber(item.id, item.no)}
              className="text-center hover:bg-primary/10 px-1 py-0.5 rounded-lg transition cursor-pointer"
              title="Klik untuk memindahkan ke nomor urut tertentu"
            >
              <span className="font-arabic font-bold text-primary block text-xs leading-none">{item.no_arabic || item.noArabic}</span>
              <span className="text-[9px] text-muted-foreground block leading-none font-mono">#{item.no}</span>
            </button>
            <div className="flex flex-col gap-0.5">
              <button
                type="button"
                onClick={() => handleMoveItem(item.id, 'up')}
                disabled={isFirst}
                className="p-0.5 rounded text-muted-foreground hover:text-primary hover:bg-primary/10 disabled:opacity-20 disabled:pointer-events-none transition cursor-pointer"
                title="Geser naik"
              >
                <ChevronUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => handleMoveItem(item.id, 'down')}
                disabled={isLast}
                className="p-0.5 rounded text-muted-foreground hover:text-primary hover:bg-primary/10 disabled:opacity-20 disabled:pointer-events-none transition cursor-pointer"
                title="Geser turun"
              >
                <ChevronDown className="w-3 h-3" />
              </button>
            </div>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role={toastType === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-2xl shadow-xl text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3 ${
            toastType === 'error'
              ? 'bg-destructive text-destructive-foreground'
              : 'bg-foreground text-background'
          }`}
        >
          {toastType === 'error' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-emerald-500 shrink-0" />
          )}
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header & Action Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-5 border-b border-border">
        <div>
          <div className="flex items-center gap-2.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="p-2 rounded-xl bg-muted hover:bg-card border border-border text-foreground transition cursor-pointer"
                title="Kembali ke Dashboard Studio"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2 flex-wrap">
                <span>Editor Rumus Logat (Rumuz al-Ma'ani)</span>
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold border border-primary/20">
                  Studio Admin
                </span>
                {isSupabaseConfigured ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Cloud Supabase Aktif</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    <span>Mode Lokal / Cache</span>
                  </span>
                )}
                {isSyncing && (
                  <span className="text-[10px] text-muted-foreground animate-pulse italic">
                    (Menyinkronkan...)
                  </span>
                )}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Kelola daftar rumus nahwu, makna gandul Sunda & Indonesia, sinkronisasi palet cepat, dan format simbol.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={() => {
              setIsCreatingNew(true);
              setEditingItem({
                symbol: '',
                position: 'fawqaha',
                makanArab: 'فَوْقَهَا',
                alMusyarIlaih: '',
                kedudukanLatin: '',
                alIrab: 'مَرْفُوعٌ',
                kategori: 'Marfu\'at',
                maknaPegonIndo: '',
                maknaPegonSunda: '',
                contoh: '',
                keterangan: '',
                isInPalette: true,
                showInTable: true,
                kedudukan_id: ''
              });
            }}
            className="flex-1 md:flex-none px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Rumus</span>
          </button>
          <button
            type="button"
            onClick={handleCopyJSON}
            className="flex-1 md:flex-none px-3.5 py-2 bg-muted hover:bg-card text-foreground border border-border rounded-xl text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
            title="Salin seluruh isi JSON ke Clipboard"
          >
            <Copy className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Salin JSON</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadJSON}
            className="flex-1 md:flex-none px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh JSON</span>
          </button>
          <button
            type="button"
            onClick={handleToggleDownloadPdf}
            className={`flex-1 md:flex-none px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 border shadow-2xs cursor-pointer ${showDownloadPdf
              ? 'bg-primary/10 hover:bg-primary/20 text-primary border-primary/30'
              : 'bg-muted hover:bg-card text-muted-foreground border-border'
              }`}
            title="Aktifkan / Sembunyikan tombol 'Unduh / Cetak PDF (A4)' di halaman publik /rumus-logat"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Tombol PDF: {showDownloadPdf ? 'Aktif' : 'Non-aktif'}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleShowSimbolLogat}
            className={`flex-1 md:flex-none px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 border shadow-2xs cursor-pointer ${showSimbolLogat
              ? 'bg-primary/10 hover:bg-primary/20 text-primary border-primary/30'
              : 'bg-muted hover:bg-card text-muted-foreground border-border'
              }`}
            title="Tampilkan / Sembunyikan badge Simbol Logat pada contoh kalimat di halaman publik /rumus-logat"
          >
            {showSimbolLogat ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>Simbol Contoh: {showSimbolLogat ? 'Tampil' : 'Sembunyi'}</span>
          </button>
          <a
            href="/rumus-logat"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 bg-muted hover:bg-card text-muted-foreground hover:text-foreground border border-border rounded-xl transition cursor-pointer"
            title="Lihat Pratinjau di Halaman Publik /rumus-logat"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={handleRefreshCloud}
            disabled={isLoading}
            className="p-2 bg-muted hover:bg-card text-muted-foreground hover:text-foreground border border-border rounded-xl transition cursor-pointer disabled:opacity-50"
            title="Sinkronkan & muat ulang data terbaru dari Cloud Supabase"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-primary' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleResetToDefault}
            className="p-2 bg-muted hover:bg-card text-muted-foreground hover:text-foreground border border-border rounded-xl transition cursor-pointer"
            title="Reset ke data bawaan master"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Language & Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-card border border-border rounded-2xl shadow-2xs">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground flex items-center gap-1">
            <Languages className="w-3.5 h-3.5 text-primary" />
            <span>Bahasa Pratinjau:</span>
          </span>
          <div className="inline-flex p-0.5 bg-muted rounded-xl border border-border text-xs">
            <button
              type="button"
              onClick={() => setSelectedLanguage('sunda')}
              className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${selectedLanguage === 'sunda' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              Sunda
            </button>
            <button
              type="button"
              onClick={() => setSelectedLanguage('indonesia')}
              className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${selectedLanguage === 'indonesia' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              Indonesia
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">Tabel Publik:</span>
          <div className="inline-flex p-0.5 bg-muted rounded-xl border border-border text-xs">
            <button
              type="button"
              onClick={() => setTableVisibilityFilter('all')}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${tableVisibilityFilter === 'all' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setTableVisibilityFilter('table_only')}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${tableVisibilityFilter === 'table_only' ? 'bg-card text-primary shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              Tampil
            </button>
            <button
              type="button"
              onClick={() => setTableVisibilityFilter('hidden_only')}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${tableVisibilityFilter === 'hidden_only' ? 'bg-card text-amber-600 dark:text-amber-400 shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              Sembunyi
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">Filter Palet Studio:</span>
          <div className="inline-flex p-0.5 bg-muted rounded-xl border border-border text-xs">
            <button
              type="button"
              onClick={() => setPaletteFilter('all')}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${paletteFilter === 'all' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setPaletteFilter('palette_only')}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${paletteFilter === 'palette_only' ? 'bg-card text-emerald-600 dark:text-emerald-400 shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              Hanya Tombol Cepat
            </button>
          </div>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari simbol, istilah nahwu, atau arti..."
            className="w-full pl-9 pr-8 py-2 text-xs bg-card border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          {categories.map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer border ${selectedCategory === cat
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Sticky bar: Simpan hasil Reset Master ke Cloud Supabase */}
      {hasPendingMasterReset && (
        <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-amber-500/15 border border-amber-500/35 rounded-xl shadow-md text-xs font-bold text-amber-800 dark:text-amber-200 animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Data master lokal sudah dimuat. Klik <strong>Simpan ke Cloud</strong> agar perubahan tersimpan permanen di Supabase.</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setHasPendingMasterReset(false)}
              className="px-3 py-1.5 rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleSaveMasterToCloud}
              disabled={isSyncing}
              className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition disabled:opacity-60 disabled:cursor-wait cursor-pointer flex items-center gap-1.5"
            >
              {isSyncing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Simpan ke Cloud
            </button>
          </div>
        </div>
      )}

      {/* Sticky bar: Simpan / Batal urutan */}
      {hasPendingOrder && (
        <div className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-2.5 bg-primary/10 border border-primary/30 rounded-xl shadow-md text-xs font-bold text-primary animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2">
            <GripVertical className="w-4 h-4 shrink-0" />
            <span>Urutan baru belum disimpan. Klik <strong>Simpan Urutan</strong> untuk menerapkan perubahan.</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCancelOrder}
              className="px-3 py-1.5 rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSaveOrder}
              disabled={isSyncing}
              className="px-4 py-1.5 rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition disabled:opacity-60 disabled:cursor-wait cursor-pointer flex items-center gap-1.5"
            >
              {isSyncing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Simpan Urutan
            </button>
          </div>
        </div>
      )}

      {/* Main Table */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-xs">
        {!isDraggable && (
          <div className="px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-300 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                Mode <strong>Tarik & Lepas (Drag & Drop)</strong> aktif saat semua filter (kategori, palet, visibilitas tabel) disetel ke <strong>Semua</strong> tanpa pencarian teks. Gunakan tombol panah atau klik nomor urut untuk memindahkan baris sekarang.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Semua');
                setPaletteFilter('all');
                setTableVisibilityFilter('all');
                setSearchQuery('');
              }}
              className="text-primary underline font-bold hover:opacity-80 cursor-pointer"
            >
              Tampilkan Semua
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs border-collapse" dir="rtl">
            <thead>
              <tr className="bg-muted/50 text-foreground border-b border-border font-bold text-[11px]">
                <th className="py-3 px-3 text-right font-arabic font-bold">الكدودوكن</th>
                <th className="py-3 px-3 text-right font-arabic font-bold">المعانى</th>
                <th className="py-3 px-3 text-right font-arabic font-bold min-w-[160px]">الأمثلة</th>
                <th className="py-3 px-2 text-center w-20" dir="ltr">Tabel</th>
                <th className="py-3 px-2 text-center w-20" dir="ltr">Palet</th>
                <th className="py-3 px-2 text-center w-24" dir="ltr">Aksi</th>
                <th className="py-3 px-3 text-center w-20 font-arabic font-bold">المكان</th>
                <th className="py-3 px-3 text-center w-14 font-arabic font-bold">الرمز</th>
                <th className="py-3 px-2 text-center w-24" dir="ltr">Urutan</th>
              </tr>
            </thead>
            {filteredList.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan="9" className="py-12 text-center text-muted-foreground" dir="ltr">
                    Tidak ada data yang cocok dengan kriteria pencarian.
                  </td>
                </tr>
              </tbody>
            ) : isDraggable ? (
              <ReactSortable
                tag="tbody"
                list={displayList}
                setList={handleSortableChange}
                handle=".drag-handle"
                animation={150}
                ghostClass="bg-primary/10"
              >
                {filteredList.map((item) => renderRow(item))}
              </ReactSortable>
            ) : (
              <tbody>
                {filteredList.map((item) => renderRow(item))}
              </tbody>
            )}
          </table>
        </div>

        {/* Tombol Tambah Simbol — mudah diakses di bawah tabel */}
        <div className="flex justify-center pt-3 pb-1">
          <button
            type="button"
            onClick={() => {
              setIsCreatingNew(true);
              setEditingItem({
                symbol: '',
                position: 'fawqaha',
                makanArab: 'فَوْقَهَا',
                makan_arab: 'فَوْقَهَا',
                alMusyarIlaih: '',
                kedudukanLatin: '',
                alIrab: 'مَرْفُوعٌ',
                kategori: "Marfu'at",
                maknaPegonIndo: '',
                maknaPegonSunda: '',
                contoh: '',
                keterangan: '',
                isInPalette: true,
                showInTable: true,
                kedudukan_id: ''
              });
            }}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 border-dashed rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Simbol Logat Baru</span>
          </button>
        </div>
      </div>

      {/* Modal Edit / Tambah */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-xs flex items-start justify-center p-4 overflow-y-auto animate-in fade-in"
          onClick={(e) => { if (e.target === e.currentTarget) setEditingItem(null); }}
        >
          <div className="bg-card border border-border rounded-3xl max-w-2xl w-full shadow-2xl my-8 relative flex flex-col">
            {/* Header sticky */}
            <div className="flex justify-between items-center border-b border-border px-6 py-4 sticky top-0 bg-card rounded-t-3xl z-10">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Palette className="w-4 h-4 text-primary" />
                <span>{isCreatingNew ? 'Tambah Rumus Logat Baru' : 'Edit Rumus Logat'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="px-6 py-5 space-y-5 overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Simbol */}
              <div>
                <label className="block font-bold text-foreground mb-1">
                  Simbol Logat:
                </label>
                <input
                  type="text"
                  value={editingItem.symbol || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, symbol: e.target.value })}
                  placeholder="م atau [١]"
                  className="w-full px-3 py-2 border border-border rounded-xl bg-background font-arabic text-base text-center text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              {/* Posisi Letak */}
              <div>
                <label className="block font-bold text-foreground mb-1">
                  Posisi Letak Simbol:
                </label>
                <select
                  value={editingItem.position || 'fawqaha'}
                  onChange={(e) => {
                    const meta = getPositionMeta(e.target.value);
                    setEditingItem({
                      ...editingItem,
                      position: meta.key,
                      positionLabel: meta.label,
                      makanArab: meta.arab
                    });
                  }}
                  className="w-full px-3 py-2 border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 text-xs"
                >
                  <option value="fawqaha">Atas (فوقها) - Default</option>
                  <option value="tahtaha">Bawah (تحتها)</option>
                  <option value="hidzaaha">Samping (حذاءها)</option>
                </select>
              </div>

              {/* Kedudukan Arab */}
              <div>
                <label className="block font-bold text-foreground mb-1">
                  المشار إليه (Kedudukan Nahwu):
                </label>
                <input
                  type="text"
                  value={editingItem.alMusyarIlaih || editingItem.kedudukan || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, alMusyarIlaih: e.target.value, kedudukan: e.target.value })}
                  placeholder="مُبْتَدَأٌ"
                  className="w-full px-3 py-2 border border-border rounded-xl bg-background font-arabic text-sm text-right text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  dir="rtl"
                />
              </div>

              {/* Nama Latin */}
              <div>
                <label className="block font-bold text-foreground mb-1">
                  Nama Kedudukan (Latin):
                </label>
                <input
                  type="text"
                  value={editingItem.kedudukanLatin || editingItem.name || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, kedudukanLatin: e.target.value, name: e.target.value })}
                  placeholder="Mubtada'"
                  className="w-full px-3 py-2 border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              {/* Status I'rab */}
              <div>
                <label className="block font-bold text-foreground mb-1">
                  الإعراب (Status I'rab):
                </label>
                <input
                  type="text"
                  value={editingItem.alIrab || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, alIrab: e.target.value })}
                  placeholder="مَرْفُوعٌ / مَنْصُوبٌ / تَابِعٌ"
                  className="w-full px-3 py-2 border border-border rounded-xl bg-background font-arabic text-sm text-right text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  dir="rtl"
                />
              </div>

              {/* Relasi Kedudukan Wizard I'rab */}
              <div className="col-span-1 md:col-span-2">
                <label className="block font-bold text-foreground mb-1 flex items-center justify-between">
                  <span>Sinkronisasi Kedudukan Wizard I'rab (Opsional):</span>
                  {editingItem.kedudukan_id && (
                    <span className="text-[10px] font-mono text-primary font-normal">
                      id: {editingItem.kedudukan_id}
                    </span>
                  )}
                </label>
                <select
                  value={editingItem.kedudukan_id || ''}
                  onChange={(e) => {
                    const selId = e.target.value;
                    const groupMatched = KEDUDUKAN_GROUPS.find(g => g.id === selId);
                    if (groupMatched) {
                      setEditingItem({
                        ...editingItem,
                        kedudukan_id: selId,
                        alMusyarIlaih: editingItem.alMusyarIlaih || groupMatched.namaAr,
                        kedudukanLatin: editingItem.kedudukanLatin || groupMatched.namaId
                      });
                      return;
                    }
                    const matched = KEDUDUKAN_LIST.find(k => k.id === selId);
                    if (matched) {
                      setEditingItem({
                        ...editingItem,
                        kedudukan_id: selId,
                        alMusyarIlaih: editingItem.alMusyarIlaih || matched.namaAr,
                        kedudukanLatin: editingItem.kedudukanLatin || matched.namaId
                      });
                    } else {
                      setEditingItem({
                        ...editingItem,
                        kedudukan_id: ''
                      });
                    }
                  }}
                  className="w-full px-3 py-2 border border-border rounded-xl bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">-- Tidak Terhubung / Entri Kustom --</option>

                  <optgroup label="🌟 Grup Multi-I'rab (1 Simbol untuk Semua Keadaan)">
                    {KEDUDUKAN_GROUPS.map((g) => (
                      <option key={g.id} value={g.id}>
                        ★ {g.namaId} ({g.namaAr})
                      </option>
                    ))}
                  </optgroup>

                  <optgroup label="Marfu'at (Rafa')">
                    {KEDUDUKAN_LIST.filter(k => k.kategori === 'marfuat').map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.namaId} ({k.namaAr})
                      </option>
                    ))}
                  </optgroup>

                  <optgroup label="Manshubat (Nashab)">
                    {KEDUDUKAN_LIST.filter(k => k.kategori === 'manshubat').map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.namaId} ({k.namaAr})
                      </option>
                    ))}
                  </optgroup>

                  <optgroup label="Majrurat (Jar)">
                    {KEDUDUKAN_LIST.filter(k => k.kategori === 'majrurat').map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.namaId} ({k.namaAr})
                      </option>
                    ))}
                  </optgroup>

                  <optgroup label="Fi'il Mudhari'">
                    {KEDUDUKAN_LIST.filter(k => k.kategori === 'fiil_mudhari').map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.namaId} ({k.namaAr})
                      </option>
                    ))}
                  </optgroup>
                </select>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Hubungkan dengan aturan wizard i'rab agar sistem dapat menyinkronkan simbol logat secara otomatis saat mengurai naskah.
                </p>
              </div>

              {/* Status Tampil di Tabel Publik */}
              <div className="flex flex-col justify-center">
                <label className="block font-bold text-foreground mb-1">
                  Visibilitas Tabel Publik:
                </label>
                <label className="flex items-center gap-2 p-2 border border-border rounded-xl bg-background cursor-pointer hover:bg-muted/30">
                  <input
                    type="checkbox"
                    checked={editingItem.showInTable !== false}
                    onChange={(e) => setEditingItem({ ...editingItem, showInTable: e.target.checked, show_in_table: e.target.checked })}
                    className="w-4 h-4 rounded text-primary focus:ring-primary/20"
                  />
                  <span className="text-xs font-semibold text-foreground">
                    Tampilkan di Tabel Publik (/rumus-logat)
                  </span>
                </label>
              </div>

              {/* Status Palet Cepat Studio */}
              <div className="flex flex-col justify-center">
                <label className="block font-bold text-foreground mb-1">
                  Integrasi Palet Studio:
                </label>
                <label className="flex items-center gap-2 p-2 border border-border rounded-xl bg-background cursor-pointer hover:bg-muted/30">
                  <input
                    type="checkbox"
                    checked={editingItem.isInPalette ?? true}
                    onChange={(e) => setEditingItem({ ...editingItem, isInPalette: e.target.checked })}
                    className="w-4 h-4 rounded text-primary focus:ring-primary/20"
                  />
                  <span className="text-xs font-semibold text-foreground">
                    Tampilkan di Tombol Cepat Palet Logat Studio
                  </span>
                </label>
              </div>

              {/* Kategori */}
              <div className="col-span-1 md:col-span-2">
                <label className="block font-bold text-foreground mb-1">
                  Kategori:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    list="category-suggestions"
                    value={editingItem.kategori || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, kategori: e.target.value })}
                    placeholder="Pilih atau ketik kategori baru..."
                    className="w-full px-3 py-2 border border-border rounded-xl bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <datalist id="category-suggestions">
                    {categories.filter(c => c !== 'Semua').map(cat => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {categories.filter(c => c !== 'Semua').map(cat => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setEditingItem({ ...editingItem, kategori: cat })}
                      className={`text-[10px] px-2 py-0.5 rounded-lg border transition cursor-pointer ${editingItem.kategori === cat
                        ? 'bg-primary text-primary-foreground border-primary font-bold'
                        : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'
                        }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Makna Indonesia */}
              <div>
                <label className="block font-bold text-foreground mb-1">
                  المعانى (Indonesia Pegon):
                </label>
                <input
                  type="text"
                  value={editingItem.maknaPegonIndo || editingItem.maknaIndo || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, maknaPegonIndo: e.target.value, maknaIndo: e.target.value })}
                  placeholder="أَدَافُونْ"
                  className="w-full px-3 py-2 border border-border rounded-xl bg-background font-arabic text-sm text-right text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  dir="rtl"
                />
              </div>

              {/* Makna Sunda */}
              <div>
                <label className="block font-bold text-foreground mb-1">
                  المعانى (Sunda Pegon):
                </label>
                <input
                  type="text"
                  value={editingItem.maknaPegonSunda || editingItem.maknaSundaPegon || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, maknaPegonSunda: e.target.value, maknaSundaPegon: e.target.value })}
                  placeholder="أَرِي"
                  className="w-full px-3 py-2 border border-border rounded-xl bg-background font-arabic text-sm text-right text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  dir="rtl"
                />
              </div>

              {/* Contoh Kalimat Arab */}
              <div className="col-span-1 md:col-span-2">
                <label className="block font-bold text-foreground mb-1">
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
                  className="w-full px-3 py-2 border border-border rounded-xl bg-background font-arabic text-base text-right text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  dir="rtl"
                />
                {/* Live Preview Box */}
                <div className="mt-2.5 p-3.5 bg-muted/40 rounded-2xl border border-border flex flex-col items-end">
                  <div className="w-full flex items-center justify-between pb-2 border-b border-border/60 mb-2">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-primary" />
                      <span>Preview Pratinjau Kalimat:</span>
                    </span>
                    <span className="text-[10px] text-primary font-bold">
                      {selectedLanguage === 'sunda' ? 'Sunda' : 'Indonesia'}
                    </span>
                  </div>
                  <RumuzWordViewer
                    words={editingItem.contohWords && editingItem.contohWords.length > 0 ? editingItem.contohWords : parseContohToWords(editingItem.contoh, editingItem.symbol, editingItem.position)}
                    fallbackText={editingItem.contoh}
                    language={selectedLanguage}
                    displayMode={displayMode}
                    defaultSymbol={editingItem.symbol}
                    defaultPosition={editingItem.position === 'tahtaha' || editingItem.position === 'bottom' ? 'bottom-right' : 'top-right'}
                  />
                </div>
              </div>

              {/* Keterangan Tambahan */}
              <div className="col-span-1 md:col-span-2">
                <label className="block font-bold text-foreground mb-1">
                  Keterangan / Fungsi Nahwu:
                </label>
                <textarea
                  rows={2}
                  value={editingItem.keterangan || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, keterangan: e.target.value })}
                  placeholder="Penjelasan ringkas tentang kedudukan dan fungsi rumus nahwu..."
                  className="w-full px-3 py-2 border border-border rounded-xl bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              </div>
            </div>

            {/* Tombol Simpan / Batal — sticky di bawah modal */}
            <div className="flex justify-end gap-2 px-6 py-4 border-t border-border sticky bottom-0 bg-card rounded-b-3xl">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 bg-muted hover:bg-card text-muted-foreground hover:text-foreground border border-border rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleSaveItem(editingItem)}
                className="px-5 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs font-bold shadow-xs transition cursor-pointer"
              >
                Simpan Rumus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudioRumuzEditor;
