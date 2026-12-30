import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Lock,
  Gamepad2,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  Search,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Sparkles,
  X,
} from 'lucide-react';
import { useAdminRole } from '../../hooks/useAdminRole';
import {
  fetchArcadeSentences,
  saveArcadeSentencesToSupabase,
  normalizeArcadeSentences,
} from '../../services/arcadeQuestionService';
import {
  DEFAULT_ARCADE_SENTENCES,
  buildGerbangPoolFromLesson,
} from '../../utils/gerbangIrabAdapter';
import { KEDUDUKAN_LIST } from '../../lib/erab/rules/grammaticalData';
import { removeHarakat } from '../../utils/studioUtils';
import {
  fetchBooksFromSupabase,
  fetchChaptersFromSupabase,
} from '../../utils/supabaseBookService';

const JENIS_CHOICES = [
  { id: 'isim', label: 'Isim (اسم)' },
  { id: 'fiil', label: "Fi'il (فعل)" },
  { id: 'harf', label: 'Harf (حرف)' },
];

const STATUS_CHOICES = [
  { id: '', label: 'Tidak ada / Mabni' },
  { id: 'rafa', label: "Rafa' (رفع)" },
  { id: 'nashab', label: 'Nashab (نصب)' },
  { id: 'jar', label: 'Jar (جر)' },
  { id: 'jazm', label: 'Jazm (جزم)' },
];

const SOURCE_BADGE = {
  builtin: { label: 'Bawaan', cls: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20' },
  manual: { label: 'Manual', cls: 'bg-primary/10 text-primary border-primary/20' },
  imported: { label: 'Impor Kitab', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' },
};

const StudioArcadePage = () => {
  const { isSuperAdmin, isAdminStudio, role, loading: roleLoading } = useAdminRole();

  const [sentences, setSentences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [toast, setToast] = useState(null);

  // Filter & selection
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
  const [selectedId, setSelectedId] = useState(null);
  const [selectedWordIdx, setSelectedWordIdx] = useState(0);
  const [previewGundul, setPreviewGundul] = useState(false);

  // Import from book modal
  const [importOpen, setImportOpen] = useState(false);
  const [books, setBooks] = useState([]);
  const [booksLoading, setBooksLoading] = useState(false);
  const [selectedBookSlug, setSelectedBookSlug] = useState('');
  const [chapters, setChapters] = useState([]);
  const [chaptersLoading, setChaptersLoading] = useState(false);
  const [selectedChapterSlug, setSelectedChapterSlug] = useState('');

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    let active = true;
    fetchArcadeSentences()
      .then((data) => {
        if (!active) return;
        setSentences(data);
        if (data.length > 0) setSelectedId(data[0].id);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredSentences = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sentences.filter((s) => {
      if (statusFilter === 'active' && s.isActive === false) return false;
      if (statusFilter === 'inactive' && s.isActive !== false) return false;
      if (!q) return true;
      const joined = (s.words || []).join(' ').toLowerCase();
      const gundul = removeHarakat(joined).toLowerCase();
      const exp = (s.targets || []).map((t) => t.explanation || '').join(' ').toLowerCase();
      return joined.includes(q) || gundul.includes(q) || exp.includes(q);
    });
  }, [sentences, searchQuery, statusFilter]);

  const selectedSentence = useMemo(
    () => sentences.find((s) => s.id === selectedId) || null,
    [sentences, selectedId]
  );

  const selectedTarget = useMemo(() => {
    if (!selectedSentence) return null;
    return (selectedSentence.targets || []).find((t) => t.wordIdx === selectedWordIdx) || null;
  }, [selectedSentence, selectedWordIdx]);

  const activeCount = useMemo(
    () => sentences.filter((s) => s.isActive !== false).length,
    [sentences]
  );

  const updateSentence = (id, updater) => {
    setSentences((prev) => prev.map((s) => (s.id === id ? updater(s) : s)));
    setHasUnsaved(true);
  };

  const handleAddSentence = () => {
    const newId = `manual-${Date.now()}`;
    const newEntry = {
      id: newId,
      source: 'manual',
      isActive: true,
      words: ['كَتَبَ', 'الطَّالِبُ'],
      targets: [
        {
          wordIdx: 0,
          jenis: 'fiil',
          kedudukan: null,
          status: null,
          explanation: '',
          explanationAr: '',
        },
      ],
    };
    setSentences((prev) => [newEntry, ...prev]);
    setSelectedId(newId);
    setSelectedWordIdx(0);
    setHasUnsaved(true);
  };

  const handleDeleteSentence = (id) => {
    setSentences((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id || null);
        setSelectedWordIdx(0);
      }
      return next;
    });
    setHasUnsaved(true);
  };

  const handleSentenceTextChange = (text) => {
    if (!selectedSentence) return;
    const words = text
      .split(/\s+/)
      .map((w) => w.trim())
      .filter(Boolean);
    updateSentence(selectedSentence.id, (s) => ({
      ...s,
      words,
      targets: (s.targets || []).filter((t) => t.wordIdx >= 0 && t.wordIdx < words.length),
    }));
    if (selectedWordIdx >= words.length) {
      setSelectedWordIdx(Math.max(0, words.length - 1));
    }
  };

  const handleToggleTargetWord = (wordIdx) => {
    if (!selectedSentence) return;
    const exists = (selectedSentence.targets || []).some((t) => t.wordIdx === wordIdx);
    updateSentence(selectedSentence.id, (s) => {
      if (exists) {
        return {
          ...s,
          targets: (s.targets || []).filter((t) => t.wordIdx !== wordIdx),
        };
      }
      return {
        ...s,
        targets: [
          ...(s.targets || []),
          {
            wordIdx,
            jenis: 'isim',
            kedudukan: 'mubtada',
            status: 'rafa',
            explanation: '',
            explanationAr: '',
          },
        ].sort((a, b) => a.wordIdx - b.wordIdx),
      };
    });
  };

  const handleUpdateTargetField = (field, value) => {
    if (!selectedSentence || !selectedTarget) return;
    updateSentence(selectedSentence.id, (s) => ({
      ...s,
      targets: (s.targets || []).map((t) => {
        if (t.wordIdx !== selectedWordIdx) return t;
        const next = { ...t, [field]: value || null };
        if (field === 'jenis' && value === 'harf') {
          next.kedudukan = null;
          next.status = null;
        }
        return next;
      }),
    }));
  };

  const handleResetBuiltin = () => {
    const fresh = normalizeArcadeSentences(DEFAULT_ARCADE_SENTENCES);
    setSentences(fresh);
    setSelectedId(fresh[0]?.id || null);
    setSelectedWordIdx(0);
    setHasUnsaved(true);
    showToast('info', '12 kalimat bawaan Gerbang I\'rab dimuat ulang. Klik Simpan ke Cloud untuk menerapkan.');
  };

  const handleSaveCloud = async () => {
    setSaving(true);
    try {
      const saved = await saveArcadeSentencesToSupabase(sentences);
      setSentences(saved);
      setHasUnsaved(false);
      showToast('success', `${saved.length} kalimat Arcade berhasil disimpan ke Supabase.`);
    } catch (err) {
      showToast('error', err.message || 'Gagal menyimpan soal Arcade ke Supabase.');
    } finally {
      setSaving(false);
    }
  };

  // --- Impor dari Bab Kitab ---
  const handleOpenImportModal = async () => {
    setImportOpen(true);
    if (books.length === 0) {
      setBooksLoading(true);
      try {
        const list = await fetchBooksFromSupabase();
        setBooks(Array.isArray(list) ? list : []);
      } catch {
        setBooks([]);
      } finally {
        setBooksLoading(false);
      }
    }
  };

  const handleSelectBook = async (slug) => {
    setSelectedBookSlug(slug);
    setSelectedChapterSlug('');
    setChapters([]);
    if (!slug) return;
    setChaptersLoading(true);
    try {
      const list = await fetchChaptersFromSupabase(slug);
      setChapters(Array.isArray(list) ? list : []);
    } catch {
      setChapters([]);
    } finally {
      setChaptersLoading(false);
    }
  };

  const importedPreviewSentences = useMemo(() => {
    if (!selectedChapterSlug) return [];
    const chapter = chapters.find(
      (c) => (c.slug || c.chapterSlug || c.id) === selectedChapterSlug
    );
    if (!chapter) return [];

    const pool = buildGerbangPoolFromLesson(chapter, {
      bookSlug: selectedBookSlug,
      chapterSlug: selectedChapterSlug,
      windowRadius: 3,
    });

    const grouped = new Map();
    for (const item of pool) {
      const key = (item.words || []).join(' ');
      if (!key) continue;
      if (!grouped.has(key)) {
        grouped.set(key, {
          id: `imp-${selectedBookSlug}-${selectedChapterSlug}-${grouped.size + 1}-${Date.now().toString(36)}`,
          source: 'imported',
          isActive: true,
          words: item.words,
          targets: [],
        });
      }
      const entry = grouped.get(key);
      if (!entry.targets.some((t) => t.wordIdx === item.targetIdx)) {
        entry.targets.push({
          wordIdx: item.targetIdx,
          jenis: item.jenisGroup,
          kedudukan: item.kedudukanId || null,
          status: item.statusId || null,
          explanation: item.explanation || '',
          explanationAr: item.explanationAr || '',
        });
      }
    }

    return Array.from(grouped.values()).filter((s) => s.targets.length > 0);
  }, [chapters, selectedBookSlug, selectedChapterSlug]);

  const handleConfirmImport = () => {
    if (importedPreviewSentences.length === 0) return;
    setSentences((prev) => {
      const existingKeys = new Set(prev.map((s) => (s.words || []).join(' ')));
      const additions = importedPreviewSentences.filter(
        (s) => !existingKeys.has((s.words || []).join(' '))
      );
      if (additions.length === 0) {
        showToast('info', 'Semua kalimat dari bab ini sudah ada di bank soal.');
        return prev;
      }
      showToast('success', `${additions.length} kalimat baru berhasil diimpor dari bab kitab.`);
      setHasUnsaved(true);
      setSelectedId(additions[0].id);
      setSelectedWordIdx(additions[0].targets[0]?.wordIdx ?? 0);
      return [...additions, ...prev];
    });
    setImportOpen(false);
  };

  if (roleLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-3 border-primary/20 border-t-primary rounded-full animate-spin" />
        <p className="text-xs text-muted-foreground font-medium">
          Memuat Studio Soal Arcade 3D...
        </p>
      </div>
    );
  }

  if (!(isSuperAdmin || isAdminStudio)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="bg-card text-card-foreground border border-amber-500/30 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-foreground">Wewenang Khusus Diperlukan</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Pengelolaan soal halaman Arcade mandiri hanya dapat diakses oleh{' '}
              <strong className="text-foreground">Super Admin</strong> dan{' '}
              <strong className="text-foreground">Admin Studio</strong>.
            </p>
            <p className="text-[11px] text-muted-foreground/80 italic">
              Peran akun Anda: <strong className="text-foreground">{role || 'Editor Biasa / Santri'}</strong>.
            </p>
          </div>
          <Link
            to="/studio"
            className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Dashboard Studio</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/studio"
              className="p-2 rounded-xl border border-border bg-background hover:bg-muted transition text-muted-foreground hover:text-foreground"
              title="Kembali ke Dashboard Studio"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-primary" />
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight">
                  Studio Soal Arcade 3D
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                  {activeCount}/{sentences.length} Aktif
                </span>
                {hasUnsaved && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    Belum Disimpan
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Kelola bank soal halaman gratis <span className="font-mono">/arcade</span> (Gerbang I'rab)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenImportModal}
              className="px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <BookOpen className="w-3.5 h-3.5 text-primary" />
              <span>Impor dari Kitab</span>
            </button>
            <button
              type="button"
              onClick={handleResetBuiltin}
              className="px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <RotateCcw className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Reset Bawaan</span>
            </button>
            <button
              type="button"
              onClick={handleSaveCloud}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shadow-sm disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{saving ? 'Menyimpan...' : 'Simpan ke Cloud'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3">
          <div
            className={`rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border ${
              toast.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : toast.type === 'error'
                ? 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300'
                : 'bg-sky-500/10 border-sky-500/30 text-sky-700 dark:text-sky-300'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto w-full flex-1 p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Sentence List */}
        <section className="lg:col-span-5 bg-card border border-border rounded-2xl p-4 flex flex-col gap-3 h-fit lg:max-h-[calc(100vh-140px)]">
          <div className="flex items-center justify-between gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kalimat Arab / penjelasan..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <button
              type="button"
              onClick={handleAddSentence}
              className="px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1 cursor-pointer hover:bg-primary/90 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {[
              { id: 'all', label: `Semua (${sentences.length})` },
              { id: 'active', label: `Aktif (${activeCount})` },
              { id: 'inactive', label: `Nonaktif (${sentences.length - activeCount})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                  statusFilter === f.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/60 text-muted-foreground hover:text-foreground'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 overflow-y-auto pr-1 max-h-[55vh] lg:max-h-[calc(100vh-280px)]">
            {filteredSentences.length === 0 ? (
              <div className="text-center py-10 text-xs text-muted-foreground">
                Tidak ada kalimat yang sesuai filter.
              </div>
            ) : (
              filteredSentences.map((s) => {
                const isSelected = s.id === selectedId;
                const badge = SOURCE_BADGE[s.source] || SOURCE_BADGE.manual;
                return (
                  <div
                    key={s.id}
                    onClick={() => {
                      setSelectedId(s.id);
                      setSelectedWordIdx(0);
                    }}
                    className={`p-3 rounded-xl border cursor-pointer transition space-y-2 ${
                      isSelected
                        ? 'border-primary bg-primary/5 shadow-xs'
                        : 'border-border bg-background hover:border-primary/40'
                    } ${s.isActive === false ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.cls}`}>
                          {badge.label}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-semibold">
                          {(s.targets || []).length} target kata
                        </span>
                      </div>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() =>
                            updateSentence(s.id, (prev) => ({
                              ...prev,
                              isActive: prev.isActive === false,
                            }))
                          }
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer border ${
                            s.isActive !== false
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                              : 'bg-muted text-muted-foreground border-border'
                          }`}
                        >
                          {s.isActive !== false ? 'Aktif' : 'Nonaktif'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSentence(s.id)}
                          className="p-1 rounded-md text-muted-foreground hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                          title="Hapus kalimat"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p
                      dir="rtl"
                      className="font-arabic text-lg leading-relaxed text-foreground text-right"
                    >
                      {(s.words || []).join(' ')}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Sentence & Target Editor */}
        <section className="lg:col-span-7 bg-card border border-border rounded-2xl p-4 sm:p-5 space-y-5 h-fit">
          {!selectedSentence ? (
            <div className="py-16 text-center text-xs text-muted-foreground">
              Pilih kalimat di sebelah kiri atau klik <strong>Tambah</strong> untuk membuat soal baru.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h2 className="text-sm font-bold text-foreground">Editor Kalimat &amp; Kata Target</h2>
                  <p className="text-[11px] text-muted-foreground">
                    Ketik kalimat Arab berharakat, lalu klik kata di bawah untuk mengatur target soal L1–L3.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewGundul((v) => !v)}
                  className="px-3 py-1.5 rounded-xl border border-border bg-background hover:bg-muted text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {previewGundul ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{previewGundul ? 'Pratinjau: Gundul' : 'Pratinjau: Berharakat'}</span>
                </button>
              </div>

              {/* Arabic Sentence Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  Teks Kalimat Arab (pisahkan tiap kata dengan spasi)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={(selectedSentence.words || []).join(' ')}
                  onChange={(e) => handleSentenceTextChange(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background font-arabic text-xl text-right focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="مثال: ذَهَبَ زَيْدٌ إِلَى الْمَسْجِدِ"
                />
              </div>

              {/* Interactive Word Chips */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-foreground block">
                  Pilih Kata untuk Diuji ({(selectedSentence.targets || []).length} kata bertanda hijau):
                </span>
                <div
                  dir="rtl"
                  className="flex flex-wrap gap-2 p-3.5 rounded-2xl border border-border bg-muted/20"
                >
                  {(selectedSentence.words || []).map((word, idx) => {
                    const hasTarget = (selectedSentence.targets || []).some((t) => t.wordIdx === idx);
                    const isFocused = selectedWordIdx === idx;
                    const displayWord = previewGundul ? removeHarakat(word) : word;
                    return (
                      <button
                        key={`${idx}-${word}`}
                        type="button"
                        onClick={() => setSelectedWordIdx(idx)}
                        className={`px-3.5 py-2 rounded-xl font-arabic text-xl transition cursor-pointer border-2 ${
                          isFocused
                            ? 'border-primary ring-2 ring-primary/25 bg-card'
                            : 'border-transparent bg-card hover:border-border'
                        } ${
                          hasTarget
                            ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10'
                            : 'text-foreground'
                        }`}
                      >
                        {displayWord}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Target Word Inspector */}
              {selectedSentence.words?.[selectedWordIdx] && (
                <div className="p-4 rounded-2xl border border-border bg-background space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-muted-foreground">Kata #{selectedWordIdx + 1}:</span>
                      <span dir="rtl" className="font-arabic text-2xl font-bold text-primary">
                        {selectedSentence.words[selectedWordIdx]}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleTargetWord(selectedWordIdx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition border ${
                        selectedTarget
                          ? 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/20'
                          : 'bg-primary text-primary-foreground border-primary hover:bg-primary/90'
                      }`}
                    >
                      {selectedTarget ? 'Hapus dari Target Soal' : '+ Jadikan Target Soal'}
                    </button>
                  </div>

                  {selectedTarget ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      <div>
                        <label className="text-[11px] font-bold text-foreground block mb-1">
                          Jenis Kata (Level 1)
                        </label>
                        <select
                          value={selectedTarget.jenis || 'isim'}
                          onChange={(e) => handleUpdateTargetField('jenis', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-border bg-card text-xs"
                        >
                          {JENIS_CHOICES.map((j) => (
                            <option key={j.id} value={j.id}>
                              {j.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-foreground block mb-1">
                          Kedudukan (Level 2)
                        </label>
                        <select
                          value={selectedTarget.kedudukan || ''}
                          disabled={selectedTarget.jenis === 'harf'}
                          onChange={(e) => handleUpdateTargetField('kedudukan', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-border bg-card text-xs disabled:opacity-50"
                        >
                          <option value="">— Tidak ada / Mabni —</option>
                          {KEDUDUKAN_LIST.map((k) => (
                            <option key={k.id} value={k.id}>
                              {k.namaId}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-foreground block mb-1">
                          Status I'rab (Level 3)
                        </label>
                        <select
                          value={selectedTarget.status || ''}
                          disabled={selectedTarget.jenis === 'harf'}
                          onChange={(e) => handleUpdateTargetField('status', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-border bg-card text-xs disabled:opacity-50"
                        >
                          {STATUS_CHOICES.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="text-[11px] font-bold text-foreground block mb-1">
                          Penjelasan Umpan Balik (Indonesia)
                        </label>
                        <textarea
                          rows={2}
                          value={selectedTarget.explanation || ''}
                          onChange={(e) => handleUpdateTargetField('explanation', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-border bg-card text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                          placeholder="Contoh: زَيْدٌ adalah pelaku pekerjaan, berkedudukan sebagai fa'il (marfu')."
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="text-[11px] font-bold text-foreground block mb-1">
                          Penjelasan I'rab Arab (Opsional)
                        </label>
                        <input
                          type="text"
                          dir="rtl"
                          value={selectedTarget.explanationAr || ''}
                          onChange={(e) => handleUpdateTargetField('explanationAr', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-border bg-card font-arabic text-base text-right focus:outline-none focus:ring-2 focus:ring-primary/30"
                          placeholder="مثال: فَاعِلٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Kata ini belum menjadi target soal. Klik <strong>+ Jadikan Target Soal</strong> untuk memasukkannya ke permainan.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {/* Modal Impor dari Bab Kitab */}
      {importOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card text-card-foreground border border-border rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <h3 className="text-base font-bold">Impor Soal dari Bab Kitab</h3>
              </div>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground">
              Pilih kitab &amp; bab yang sudah memiliki data Wizard I'rab (<span className="font-mono">erab_data</span>) untuk ditarik otomatis ke bank soal <span className="font-mono">/arcade</span>.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold block mb-1">Pilih Kitab</label>
                <select
                  value={selectedBookSlug}
                  onChange={(e) => handleSelectBook(e.target.value)}
                  disabled={booksLoading}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs"
                >
                  <option value="">
                    {booksLoading ? 'Memuat daftar kitab...' : '— Pilih Kitab —'}
                  </option>
                  {books.map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {b.title} ({b.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold block mb-1">Pilih Bab</label>
                <select
                  value={selectedChapterSlug}
                  onChange={(e) => setSelectedChapterSlug(e.target.value)}
                  disabled={!selectedBookSlug || chaptersLoading}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs disabled:opacity-50"
                >
                  <option value="">
                    {chaptersLoading ? 'Memuat daftar bab...' : '— Pilih Bab —'}
                  </option>
                  {chapters.map((ch) => {
                    const slug = ch.slug || ch.chapterSlug || ch.id;
                    return (
                      <option key={slug} value={slug}>
                        {ch.title || ch.chapterTitle || slug}
                      </option>
                    );
                  })}
                </select>
              </div>

              {selectedChapterSlug && (
                <div className="p-3 rounded-xl border border-border bg-muted/30 text-xs">
                  {importedPreviewSentences.length > 0 ? (
                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                      Ditemukan <strong>{importedPreviewSentences.length}</strong> potongan kalimat siap impor dari bab ini.
                    </span>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400">
                      Bab ini belum memiliki data Wizard I'rab yang dapat diekstrak.
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="px-4 py-2 rounded-xl border border-border text-xs font-bold hover:bg-muted cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={importedPreviewSentences.length === 0}
                onClick={handleConfirmImport}
                className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
              >
                Impor {importedPreviewSentences.length > 0 ? `(${importedPreviewSentences.length})` : ''}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudioArcadePage;
