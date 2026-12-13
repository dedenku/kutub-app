import React, { useState, useEffect } from 'react';
import { 
  X, Save, Loader2, BookOpen, Sliders, Tag, Palette, DollarSign, 
  CheckCircle2, AlertTriangle, Info, Sparkles, Eye, ShieldAlert,
  HelpCircle, ChevronRight, BookMarked
} from 'lucide-react';
import { updateBookMetadataInSupabase, normalizeBookFeatures, DEFAULT_BOOK_DICTIONARIES } from '../../../utils/supabaseBookService';
import BookCover from '../../book/BookCover';
import { COVER_COLOR_PRESETS, COVER_STYLE_OPTIONS } from '../../../utils/bookCoverThemes';
import { getErabProfiles } from '../../../lib/erab/profileManager';

const FAN_OPTIONS = [
  { id: "Fikih Syafi'i", label: "Fikih (Fiqh)", category: 'fiqh' },
  { id: "Tata Bahasa Arab (Nahwu & Sharaf)", label: "Nahwu & Sharaf", category: 'nahwu' },
  { id: "Aqidah / Tauhid", label: "Aqidah & Tauhid", category: 'aqidah' },
  { id: "Akhlak & Tasawuf", label: "Akhlak & Tasawuf", category: 'akhlaq' },
  { id: "Hadits & Mustholah", label: "Hadits Nabawi", category: 'hadits' },
  { id: "Tafsir & Ulumul Quran", label: "Tafsir Al-Qur'an", category: 'tafsir' },
  { id: "Tarikh / Sirah Nabawiyah", label: "Tarikh & Sirah", category: 'sirah' },
  { id: "Ushul Fiqih & Qawaid Fiqhiyyah", label: "Ushul Fiqih", category: 'ushul' },
  { id: "Turats", label: "Turats Umum", category: 'lainnya' }
];

const DICTIONARY_META_ITEMS = [
  {
    code: 'wasith',
    name: 'المعجم الوسيط',
    transliteration: 'Al-Mu\'jam Al-Wasith',
    compiler: 'Majma\' Lughah Kairo',
    era: 'Modern',
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
  },
  {
    code: 'muhith',
    name: 'القاموس المحيط',
    transliteration: 'Al-Qamus Al-Muhith',
    compiler: 'Al-Fairuzabadi',
    era: 'Klasik',
    badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
  },
  {
    code: 'shihah',
    name: 'الصحاح للجوهري',
    transliteration: 'Ash-Shihah Tajul Lughah',
    compiler: 'Al-Jauhari',
    era: 'Klasik',
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
  },
  {
    code: 'lisan',
    name: 'لسان العرب',
    transliteration: 'Lisanul Arab',
    compiler: 'Ibnu Manzhur',
    era: 'Klasik Komprehensif',
    badgeClass: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20'
  }
];

export const BookMetadataEditorModal = ({
  isOpen,
  book,
  globalConfig,
  onClose,
  onSaveSuccess
}) => {
  const [activeTab, setActiveTab] = useState('info'); // 'info' | 'features' | 'pricing' | 'appearance'
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isCoverPreviewOpen, setIsCoverPreviewOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    titleArabic: '',
    author: '',
    authorArabic: '',
    fan: "Fikih Syafi'i",
    fanCategory: 'fiqh',
    description: '',
    displayOrder: 1,
    isFree: false,
    isRentalOnly: false,
    isComingSoon: false,
    releaseInfo: '',
    visibility: 'public',
    coverUrl: '',
    coverTheme: 'green',
    accentColor: '#10b981',
    lifetimePrice: 50000,
    lifetimeOriginalPrice: 0,
    oneMonthPrice: 19000,
    oneMonthOriginalPrice: 0,
    oneWeekPrice: 9000,
    oneWeekOriginalPrice: 0,
    oneDayPrice: 3000,
    oneDayOriginalPrice: 0,
    features: normalizeBookFeatures(null)
  });

  // Sinkronisasi data awal saat modal dibuka atau buku berganti
  useEffect(() => {
    if (!book) return;

    const pricing = book.pricing || {};
    const normFeatures = normalizeBookFeatures(book.features || pricing.features);

    setFormData({
      title: book.title || '',
      titleArabic: book.titleArabic || '',
      author: book.author || '',
      authorArabic: book.authorArabic || '',
      fan: book.fan || "Fikih Syafi'i",
      fanCategory: book.fanCategory || 'fiqh',
      description: book.description || '',
      displayOrder: book.displayOrder ?? book.order ?? 1,
      isFree: Boolean(book.isFree),
      isRentalOnly: Boolean(book.isRentalOnly),
      isComingSoon: Boolean(book.isComingSoon),
      releaseInfo: book.releaseInfo || '',
      visibility: book.visibility || (book.isVisible === false ? 'hidden' : 'public'),
      coverUrl: book.coverUrl || '',
      coverTheme: book.coverTheme || 'green',
      accentColor: book.accentColor || '#10b981',
      lifetimePrice: pricing.lifetime?.price ?? book.price ?? 50000,
      lifetimeOriginalPrice: pricing.lifetime?.originalPrice ?? 0,
      oneMonthPrice: pricing.oneMonth?.price ?? 19000,
      oneMonthOriginalPrice: pricing.oneMonth?.originalPrice ?? 0,
      oneWeekPrice: pricing.oneWeek?.price ?? 9000,
      oneWeekOriginalPrice: pricing.oneWeek?.originalPrice ?? 0,
      oneDayPrice: pricing.oneDay?.price ?? 3000,
      oneDayOriginalPrice: pricing.oneDay?.originalPrice ?? 0,
      features: normFeatures
    });

    setActiveTab('info');
    setErrorMsg('');
  }, [book, isOpen]);

  if (!isOpen || !book) return null;

  const handleFieldChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFeatureToggle = (featureName) => {
    setFormData(prev => ({
      ...prev,
      features: {
        ...prev.features,
        [featureName]: !prev.features[featureName]
      }
    }));
  };

  const handleDictionaryToggle = (dictCode) => {
    setFormData(prev => {
      const currentDicts = prev.features?.dictionaries || { ...DEFAULT_BOOK_DICTIONARIES };
      const nextVal = currentDicts[dictCode] !== false ? false : true;

      return {
        ...prev,
        features: {
          ...prev.features,
          dictionaries: {
            ...currentDicts,
            [dictCode]: nextVal
          }
        }
      };
    });
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!formData.title.trim()) {
      setErrorMsg('Judul kitab wajib diisi!');
      setActiveTab('info');
      return;
    }

    setSaving(true);
    setErrorMsg('');

    try {
      const pricingPayload = {
        isRentalOnly: Boolean(formData.isRentalOnly),
        lifetime: {
          price: Number(formData.lifetimePrice || 0),
          originalPrice: Number(formData.lifetimeOriginalPrice || 0)
        },
        oneMonth: {
          price: Number(formData.oneMonthPrice || 0),
          originalPrice: Number(formData.oneMonthOriginalPrice || 0)
        },
        oneWeek: {
          price: Number(formData.oneWeekPrice || 0),
          originalPrice: Number(formData.oneWeekOriginalPrice || 0)
        },
        oneDay: {
          price: Number(formData.oneDayPrice || 0),
          originalPrice: Number(formData.oneDayOriginalPrice || 0)
        },
        features: formData.features
      };

      const updatesPayload = {
        title: formData.title.trim(),
        titleArabic: formData.titleArabic.trim(),
        author: formData.author.trim(),
        authorArabic: formData.authorArabic.trim(),
        fan: formData.fan,
        fanCategory: formData.fanCategory,
        description: formData.description.trim(),
        displayOrder: parseInt(formData.displayOrder || 1, 10),
        isFree: Boolean(formData.isFree),
        isRentalOnly: Boolean(formData.isRentalOnly),
        isComingSoon: Boolean(formData.isComingSoon),
        releaseInfo: formData.releaseInfo.trim(),
        visibility: formData.visibility,
        isVisible: formData.visibility !== 'hidden',
        coverUrl: formData.coverUrl.trim() || null,
        coverTheme: formData.coverTheme,
        accentColor: formData.accentColor,
        price: Number(formData.lifetimePrice || 0),
        pricing: pricingPayload,
        features: formData.features
      };

      await updateBookMetadataInSupabase(book.slug, updatesPayload);

      if (onSaveSuccess) {
        onSaveSuccess({
          ...book,
          ...updatesPayload
        });
      }
      onClose();
    } catch (err) {
      console.error('Error updating book metadata:', err);
      setErrorMsg(err.message || 'Gagal menyimpan metadata kitab ke Supabase.');
    } finally {
      setSaving(false);
    }
  };

  const calculateDiscount = (price, originalPrice) => {
    const p = Number(price);
    const op = Number(originalPrice);
    if (!op || op <= p) return null;
    const discount = Math.round(((op - p) / op) * 100);
    return discount > 0 ? `Hemat ${discount}%` : null;
  };

  const previewBookObj = {
    title: formData.title || 'Judul Kitab',
    titleArabic: formData.titleArabic || '',
    author: formData.author || 'Nama Pengarang',
    authorArabic: formData.authorArabic || '',
    fan: formData.fan || 'Kitab Kuning',
    coverTheme: formData.coverTheme,
    accentColor: formData.accentColor,
    coverUrl: formData.coverUrl,
    coverStyle: formData.features?.coverStyle || 'mihrab',
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex justify-center items-start sm:items-center p-2.5 sm:p-5 animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl bg-card border border-border rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Sticky Header */}
        <div className="p-4 sm:p-5 border-b border-border bg-card shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-black shrink-0">
              <BookOpen size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-foreground truncate">
                  Editor Metadata Kitab
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-semibold">
                  {book.slug}
                </span>
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {formData.title || book.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCoverPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary border border-primary/25 text-xs font-bold transition cursor-pointer"
              title="Pratinjau sampul kitab ukuran penuh"
            >
              <Eye size={14} />
              <span className="hidden sm:inline">Preview Sampul</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer shrink-0"
              title="Tutup Modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-4 sm:px-6 pt-3 pb-1 border-b border-border bg-muted/20 overflow-x-auto scrollbar-none shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              activeTab === 'info'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <BookOpen size={14} />
            <span>Informasi Dasar</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('features')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              activeTab === 'features'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Sliders size={14} />
            <span>Fitur & Kamus</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pricing')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              activeTab === 'pricing'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Tag size={14} />
            <span>Harga & Akses</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('appearance')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              activeTab === 'appearance'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Palette size={14} />
            <span>Tampilan & Cover</span>
          </button>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
            <AlertTriangle size={15} className="shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
        )}

        {/* Scrollable Body Content */}
        <div className="overflow-y-auto p-4 sm:p-6 flex-1 text-xs space-y-5">
          {/* ========================================================================= */}
          {/* TAB 1: INFORMASI DASAR                                                    */}
          {/* ========================================================================= */}
          {activeTab === 'info' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-foreground block">
                    Judul Kitab (Latin Transliterasi) <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => handleFieldChange('title', e.target.value)}
                    placeholder="Contoh: Matan Safinatun Naja"
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl font-bold text-foreground focus:ring-2 focus:ring-primary/20"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-foreground block">
                    Judul Kitab (Aksara Arab)
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={formData.titleArabic}
                    onChange={(e) => handleFieldChange('titleArabic', e.target.value)}
                    placeholder="سفينة النجاة"
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl font-amiri text-base font-bold text-foreground focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-foreground block">
                    Nama Pengarang / Mu'allif (Latin)
                  </label>
                  <input
                    type="text"
                    value={formData.author}
                    onChange={(e) => handleFieldChange('author', e.target.value)}
                    placeholder="Contoh: Salim bin Sumair al-Hadhrami"
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-foreground block">
                    Nama Pengarang (Aksara Arab)
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={formData.authorArabic}
                    onChange={(e) => handleFieldChange('authorArabic', e.target.value)}
                    placeholder="سالم بن سمير الحضرمي"
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl font-amiri text-base font-bold text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="font-bold text-foreground block">
                    Fan / Bidang Keilmuan
                  </label>
                  <select
                    value={formData.fan}
                    onChange={(e) => {
                      const selected = FAN_OPTIONS.find(f => f.id === e.target.value);
                      setFormData(prev => ({
                        ...prev,
                        fan: e.target.value,
                        fanCategory: selected ? selected.category : 'lainnya'
                      }));
                    }}
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold cursor-pointer"
                  >
                    {FAN_OPTIONS.map(f => (
                      <option key={f.id} value={f.id}>{f.label} ({f.id})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-foreground block">
                    Urutan Tampil (Order)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.displayOrder}
                    onChange={(e) => handleFieldChange('displayOrder', e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl font-bold text-foreground"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-foreground block">
                  Deskripsi Ringkas Kitab
                </label>
                <textarea
                  rows="3"
                  value={formData.description}
                  onChange={(e) => handleFieldChange('description', e.target.value)}
                  placeholder="Penjelasan ringkas mengenai materi pembahasan kitab, target pembaca, dan sejarah singkat..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground text-xs leading-relaxed"
                />
              </div>

              {/* Status Rilis / Coming Soon */}
              <div className="p-3.5 rounded-2xl bg-muted/30 border border-border space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isComingSoon}
                    onChange={(e) => handleFieldChange('isComingSoon', e.target.checked)}
                    className="w-4 h-4 rounded text-primary"
                  />
                  <div>
                    <span className="font-bold text-foreground block">Tandai Sebagai "Segera Rilis" (Coming Soon)</span>
                    <span className="text-[11px] text-muted-foreground">
                      Tampilkan di katalog dengan pita prapublikasi dan blokir akses baca materi bab
                    </span>
                  </div>
                </label>

                {formData.isComingSoon && (
                  <div className="pt-2 border-t border-border/60">
                    <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                      Keterangan Rilis / Estimasi Terbit
                    </label>
                    <input
                      type="text"
                      value={formData.releaseInfo}
                      onChange={(e) => handleFieldChange('releaseInfo', e.target.value)}
                      placeholder="Contoh: Insya Allah rilis Ramadhan 1448 H / Tahap Tashih"
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-xs font-medium"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 2: FITUR & KAMUS KITAB                                                */}
          {/* ========================================================================= */}
          {activeTab === 'features' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* Seksi A: Fitur Interaktif Utama */}
              <div className="space-y-3">
                <div className="border-b border-border/60 pb-2">
                  <h4 className="font-bold text-foreground flex items-center gap-2 text-xs">
                    <span className="p-1 rounded-lg bg-primary/10 text-primary">⚡</span>
                    <span>Fitur Inti Pembelajaran Santri</span>
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Aktifkan atau nonaktifkan modul sorogan interaktif khusus pada edisi kitab ini.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex items-start gap-3 p-3 rounded-2xl border border-border bg-background hover:bg-muted/30 cursor-pointer transition">
                    <input
                      type="checkbox"
                      checked={formData.features.irab !== false}
                      onChange={() => handleFeatureToggle('irab')}
                      className="w-4 h-4 rounded mt-0.5 text-primary"
                    />
                    <div>
                      <span className="font-bold text-foreground block">I'rab & Tarkib Nahwu</span>
                      <span className="text-[11px] text-muted-foreground leading-relaxed">
                        Analisis gramatikal kedudukan kata saat lafazh Arab diklik oleh santri.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 rounded-2xl border border-border bg-background hover:bg-muted/30 cursor-pointer transition">
                    <input
                      type="checkbox"
                      checked={formData.features.latin_translation !== false}
                      onChange={() => handleFeatureToggle('latin_translation')}
                      className="w-4 h-4 rounded mt-0.5 text-primary"
                    />
                    <div>
                      <span className="font-bold text-foreground block">Terjemahan Latin Indonesia</span>
                      <span className="text-[11px] text-muted-foreground leading-relaxed">
                        Terjemah kata perkata Latin dan mode baca terjemahan utuh kontekstual.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 rounded-2xl border border-border bg-background hover:bg-muted/30 cursor-pointer transition">
                    <input
                      type="checkbox"
                      checked={formData.features.tasykil !== false}
                      onChange={() => handleFeatureToggle('tasykil')}
                      className="w-4 h-4 rounded mt-0.5 text-primary"
                    />
                    <div>
                      <span className="font-bold text-foreground block">Latihan Tasykil (Harakat)</span>
                      <span className="text-[11px] text-muted-foreground leading-relaxed">
                        Mode interaktif tebak harakat akhir kata ala tradisi sorogan pesantren.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 rounded-2xl border border-border bg-background hover:bg-muted/30 cursor-pointer transition">
                    <input
                      type="checkbox"
                      checked={formData.features.quiz !== false}
                      onChange={() => handleFeatureToggle('quiz')}
                      className="w-4 h-4 rounded mt-0.5 text-primary"
                    />
                    <div>
                      <span className="font-bold text-foreground block">Kuis Evaluasi Pemahaman</span>
                      <span className="text-[11px] text-muted-foreground leading-relaxed">
                        Modul pertanyaan kuis di akhir bab untuk menguji muthola'ah santri.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Seksi A2: Sumber Tampilan & Gaya I'rab Pembaca */}
              {formData.features.irab !== false && (() => {
                const activeMode = formData.features?.irabDisplayMode || 'wizard';
                const erabProfiles = getErabProfiles();
                const activeProfileId = formData.features?.irabProfileId || 'lengkap';
                const selectedProfile = erabProfiles.find((p) => p.id === activeProfileId) || erabProfiles[0];

                return (
                  <div className="p-3.5 rounded-2xl border border-border bg-background space-y-3.5">
                    <div className="space-y-2">
                      <div>
                        <span className="text-xs font-bold text-foreground block">Sumber Tampilan I'rab Pembaca</span>
                        <span className="text-[11px] text-muted-foreground block mt-0.5">
                          Tentukan redaksi i'rab yang dilihat santri jika kata memiliki catatan manual (Kolom E) dan data terstruktur (Wizard).
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {[
                          { id: 'wizard', label: 'Wizard (Default)', desc: 'Gunakan hasil Wizard jika tersedia, fallback ke manual' },
                          { id: 'manual', label: 'Manual (Kolom E)', desc: 'Utamakan teks manual, fallback ke Wizard jika kosong' },
                          { id: 'both', label: 'Tampilkan Keduanya', desc: 'Tampilkan hasil Wizard beserta teks manual di bawahnya' },
                        ].map((opt) => {
                          const isSelected = activeMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setFormData((prev) => ({
                                ...prev,
                                features: { ...prev.features, irabDisplayMode: opt.id },
                              }))}
                              className={`text-left p-2.5 rounded-xl border transition-colors ${
                                isSelected
                                  ? 'border-primary bg-primary/10 text-foreground'
                                  : 'border-border/70 bg-muted/20 text-muted-foreground hover:bg-muted/40'
                              }`}
                            >
                              <div className="text-xs font-bold text-foreground">{opt.label}</div>
                              <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">{opt.desc}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border/60 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-foreground block">Gaya Redaksi I'rab (Wizard) Khusus Kitab Ini</span>
                          <span className="text-[11px] text-muted-foreground block mt-0.5">
                            Setiap kitab dapat memakai gaya redaksi i'rab berbeda (Madrasah, Pesantren Ringkas, Mufashshal, atau Kustom).
                          </span>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {erabProfiles.map((prof) => {
                          const isSelected = activeProfileId === prof.id;
                          return (
                            <button
                              key={prof.id}
                              type="button"
                              onClick={() => setFormData((prev) => ({
                                ...prev,
                                features: {
                                  ...prev.features,
                                  irabProfileId: prof.id,
                                  irabProfileData: prof.isSystem ? null : prof,
                                },
                              }))}
                              className={`text-left p-2.5 rounded-xl border transition-colors ${
                                isSelected
                                  ? 'border-primary bg-primary/10 text-foreground'
                                  : 'border-border/70 bg-muted/20 text-muted-foreground hover:bg-muted/40'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-bold text-foreground truncate">{prof.name}</span>
                                {!prof.isSystem && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 font-semibold shrink-0">
                                    Kustom
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2 leading-snug">
                                {prof.description || 'Profil gaya redaksi i\'rab.'}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      {selectedProfile?.description && (
                        <p className="text-[10px] text-muted-foreground bg-muted/40 px-2.5 py-1.5 rounded-lg border border-border/50">
                          <span className="font-semibold text-foreground">{selectedProfile.name}:</span> {selectedProfile.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Seksi B: Dukungan Makna Gandul Pegon */}
              <div className="space-y-3">
                <div className="border-b border-border/60 pb-2">
                  <h4 className="font-bold text-foreground flex items-center gap-2 text-xs">
                    <span className="p-1 rounded-lg bg-emerald-500/10 text-emerald-600">✍️</span>
                    <span>Dukungan Makna Gandul Pegon (Multibahasa Daerah)</span>
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Pilih bahasa pengantar makna gandul yang diizinkan untuk kitab ini.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="flex items-start gap-2.5 p-3 rounded-2xl border border-border bg-background hover:bg-muted/30 cursor-pointer transition">
                    <input
                      type="checkbox"
                      checked={formData.features.pegon_id !== false}
                      onChange={() => handleFeatureToggle('pegon_id')}
                      className="w-4 h-4 rounded mt-0.5 text-primary"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-foreground">Pegon Indonesia</span>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-sm bg-blue-500/10 text-blue-600 font-bold">ID</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground block mt-0.5">
                        Makna gandul Bahasa Indonesia
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-2xl border border-border bg-background hover:bg-muted/30 cursor-pointer transition">
                    <input
                      type="checkbox"
                      checked={formData.features.pegon_jv !== false}
                      onChange={() => handleFeatureToggle('pegon_jv')}
                      className="w-4 h-4 rounded mt-0.5 text-primary"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-foreground">Pegon Jawa</span>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-sm bg-amber-500/10 text-amber-600 font-bold">JV</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground block mt-0.5">
                        Makna gandul Basa Jawi Wetan/Tengah
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-2xl border border-border bg-background hover:bg-muted/30 cursor-pointer transition">
                    <input
                      type="checkbox"
                      checked={formData.features.pegon_su !== false}
                      onChange={() => handleFeatureToggle('pegon_su')}
                      className="w-4 h-4 rounded mt-0.5 text-primary"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-foreground">Pegon Sunda</span>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-sm bg-emerald-500/10 text-emerald-600 font-bold">SU</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground block mt-0.5">
                        Makna gandul Basa Sunda
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Seksi C: Pilihan Kamus Arab-Arab Aktif */}
              <div className="space-y-3">
                <div className="border-b border-border/60 pb-2">
                  <h4 className="font-bold text-foreground flex items-center gap-2 text-xs">
                    <BookMarked size={16} className="text-primary" />
                    <span>Leksikon Kamus Arab-Arab yang Aktif untuk Kitab Ini</span>
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Tentukan leksikon yang dapat dibuka santri saat menelaah kosa kata naskah kitab ini.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {DICTIONARY_META_ITEMS.map(dict => {
                    const isGlobalEnabled = globalConfig?.dictionaries?.[dict.code]?.enabled !== false;
                    const isBookEnabled = formData.features.dictionaries?.[dict.code] !== false;

                    return (
                      <div
                        key={dict.code}
                        className={`p-3.5 rounded-2xl border transition ${
                          !isGlobalEnabled
                            ? 'bg-muted/30 border-border/60 opacity-75'
                            : isBookEnabled
                              ? 'bg-primary/5 border-primary/50 text-foreground'
                              : 'bg-background border-border text-muted-foreground'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
                            <input
                              type="checkbox"
                              checked={isBookEnabled}
                              onChange={() => handleDictionaryToggle(dict.code)}
                              className="w-4 h-4 rounded mt-0.5 text-primary"
                            />
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-amiri font-bold text-base text-foreground">
                                  {dict.name}
                                </span>
                                <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full border ${dict.badgeClass}`}>
                                  {dict.era}
                                </span>
                              </div>
                              <p className="text-[11px] font-semibold text-primary truncate">
                                {dict.transliteration}
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                Penyusun: {dict.compiler}
                              </p>
                            </div>
                          </label>

                          {!isGlobalEnabled && (
                            <span
                              className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[9px] font-bold shrink-0"
                              title="Kamus ini sedang dinonaktifkan di Pengaturan Global Admin"
                            >
                              Nonaktif Global
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="text-[11px] text-muted-foreground italic flex items-center gap-1.5 pt-1">
                  <Info size={13} className="text-primary shrink-0" />
                  <span>
                    Kamus dengan label <strong className="text-foreground">Nonaktif Global</strong> tidak akan muncul di reader santri sampai diaktifkan kembali oleh Super Admin di menu Pengaturan Sistem.
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 3: HARGA & AKSES MONETISASI                                           */}
          {/* ========================================================================= */}
          {activeTab === 'pricing' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              {/* Pilihan Visibilitas Kitab */}
              <div className="space-y-2">
                <label className="font-bold text-foreground block">
                  Status Visibilitas Kitab di Aplikasi
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'public', title: '🌐 Publik', desc: 'Tampil di katalog dan dapat diakses semua santri' },
                    { id: 'hidden', title: '🔒 Tersembunyi (Draf)', desc: 'Hanya bisa dibuka admin via link redaksi' },
                    { id: 'unlisted', title: '🔗 Khusus Link', desc: 'Disembunyikan dari katalog, bisa dibuka via URL' }
                  ].map(v => (
                    <label
                      key={v.id}
                      className={`p-3 rounded-2xl border cursor-pointer transition ${
                        formData.visibility === v.id
                          ? 'bg-primary/5 border-primary text-foreground'
                          : 'bg-background border-border text-muted-foreground hover:border-primary/40'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="book_visibility_radio"
                          value={v.id}
                          checked={formData.visibility === v.id}
                          onChange={(e) => handleFieldChange('visibility', e.target.value)}
                        />
                        <span className="font-bold text-xs text-foreground">{v.title}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                        {v.desc}
                      </p>
                    </label>
                  ))}
                </div>
              </div>

              {/* Tipe Akses: Free vs Rental Only */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-muted/20 border border-border cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isFree}
                    onChange={(e) => handleFieldChange('isFree', e.target.checked)}
                    className="w-4 h-4 rounded text-primary"
                  />
                  <div>
                    <span className="font-bold text-foreground block">🌐 Kitab Gratis Penuh (Waqaf Digital)</span>
                    <span className="text-[11px] text-muted-foreground">Semua bab bebas dibaca tanpa syarat berlangganan</span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-muted/20 border border-border cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={formData.isFree}
                    checked={formData.isRentalOnly}
                    onChange={(e) => handleFieldChange('isRentalOnly', e.target.checked)}
                    className="w-4 h-4 rounded text-primary"
                  />
                  <div>
                    <span className="font-bold text-foreground block">🔒 Hanya Bisa Disewa (Rental Only)</span>
                    <span className="text-[11px] text-muted-foreground">Menutup opsi beli permanen (khusus paket sewa)</span>
                  </div>
                </label>
              </div>

              {/* Daftar Harga Dinamis (Jika Tidak Gratis) */}
              {!formData.isFree && (
                <div className="space-y-3 pt-2 border-t border-border">
                  <h4 className="font-bold text-foreground text-xs flex items-center gap-1.5">
                    <DollarSign size={14} className="text-primary" />
                    <span>Daftar Tarif Pembelian & Paket Sewa</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Beli Lifetime */}
                    {!formData.isRentalOnly && (
                      <div className="p-3 bg-muted/15 border border-border/80 rounded-2xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-foreground">Beli Permanen (Lifetime)</span>
                          {calculateDiscount(formData.lifetimePrice, formData.lifetimeOriginalPrice) && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600">
                              {calculateDiscount(formData.lifetimePrice, formData.lifetimeOriginalPrice)}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-[10px] text-muted-foreground block mb-0.5">Harga Jual (Rp)</span>
                            <input
                              type="number"
                              step="1000"
                              value={formData.lifetimePrice}
                              onChange={(e) => handleFieldChange('lifetimePrice', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl font-bold text-foreground"
                            />
                          </div>
                          <div>
                            <span className="text-[10px] text-muted-foreground block mb-0.5">Harga Coret (Rp)</span>
                            <input
                              type="number"
                              step="1000"
                              value={formData.lifetimeOriginalPrice}
                              onChange={(e) => handleFieldChange('lifetimeOriginalPrice', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-muted-foreground"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Sewa 1 Bulan */}
                    <div className="p-3 bg-muted/15 border border-border/80 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-foreground">Sewa 1 Bulan (30 Hari)</span>
                        {calculateDiscount(formData.oneMonthPrice, formData.oneMonthOriginalPrice) && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600">
                            {calculateDiscount(formData.oneMonthPrice, formData.oneMonthOriginalPrice)}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-[10px] text-muted-foreground block mb-0.5">Harga Sewa (Rp)</span>
                          <input
                            type="number"
                            step="1000"
                            value={formData.oneMonthPrice}
                            onChange={(e) => handleFieldChange('oneMonthPrice', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl font-bold text-foreground"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground block mb-0.5">Harga Coret (Rp)</span>
                          <input
                            type="number"
                            step="1000"
                            value={formData.oneMonthOriginalPrice}
                            onChange={(e) => handleFieldChange('oneMonthOriginalPrice', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-muted-foreground"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Sewa 1 Minggu */}
                    <div className="p-3 bg-muted/15 border border-border/80 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-foreground">Sewa 1 Minggu (7 Hari)</span>
                        {calculateDiscount(formData.oneWeekPrice, formData.oneWeekOriginalPrice) && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-blue-500/10 text-blue-600">
                            {calculateDiscount(formData.oneWeekPrice, formData.oneWeekOriginalPrice)}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-[10px] text-muted-foreground block mb-0.5">Harga Sewa (Rp)</span>
                          <input
                            type="number"
                            step="1000"
                            value={formData.oneWeekPrice}
                            onChange={(e) => handleFieldChange('oneWeekPrice', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl font-semibold text-foreground"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground block mb-0.5">Harga Coret (Rp)</span>
                          <input
                            type="number"
                            step="1000"
                            value={formData.oneWeekOriginalPrice}
                            onChange={(e) => handleFieldChange('oneWeekOriginalPrice', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-muted-foreground"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Sewa 1 Hari */}
                    <div className="p-3 bg-muted/15 border border-border/80 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-foreground">Sewa 1 Hari (24 Jam)</span>
                        {calculateDiscount(formData.oneDayPrice, formData.oneDayOriginalPrice) && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-blue-500/10 text-blue-600">
                            {calculateDiscount(formData.oneDayPrice, formData.oneDayOriginalPrice)}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-[10px] text-muted-foreground block mb-0.5">Harga Sewa (Rp)</span>
                          <input
                            type="number"
                            step="1000"
                            value={formData.oneDayPrice}
                            onChange={(e) => handleFieldChange('oneDayPrice', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl font-semibold text-foreground"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground block mb-0.5">Harga Coret (Rp)</span>
                          <input
                            type="number"
                            step="1000"
                            value={formData.oneDayOriginalPrice}
                            onChange={(e) => handleFieldChange('oneDayOriginalPrice', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-muted-foreground"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 4: TAMPILAN & COVER                                                   */}
          {/* ========================================================================= */}
          {activeTab === 'appearance' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                {/* Form Pengaturan Visual (7 Kolom) */}
                <div className="md:col-span-7 space-y-4">
                  {/* Variasi Desain Ornamen Sampul */}
                  <div className="space-y-2">
                    <label className="font-bold text-foreground block">
                      Variasi Ornamen Sampul
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {COVER_STYLE_OPTIONS.map((styleOpt) => {
                        const activeStyle = formData.features?.coverStyle || 'mihrab';
                        const isSelected = activeStyle === styleOpt.id;
                        return (
                          <button
                            key={styleOpt.id}
                            type="button"
                            onClick={() => {
                              setFormData((prev) => ({
                                ...prev,
                                features: {
                                  ...(prev.features || {}),
                                  coverStyle: styleOpt.id,
                                },
                              }));
                            }}
                            className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                              isSelected
                                ? 'bg-primary/10 border-primary ring-2 ring-primary/20'
                                : 'bg-background border-border hover:bg-muted/40'
                            }`}
                          >
                            <div className="text-[11px] font-bold text-foreground">{styleOpt.name}</div>
                            <div className="text-[10px] text-muted-foreground mt-0.5">{styleOpt.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Daftar Warna Sampul Sesuai Tema Aplikasi */}
                  <div className="space-y-2">
                    <label className="font-bold text-foreground block">
                      Daftar Warna Sampul (Tema Aplikasi)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {COVER_COLOR_PRESETS.map(preset => {
                        const isSelected = formData.coverTheme === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({
                                ...prev,
                                coverTheme: preset.id,
                                accentColor: preset.hex
                              }));
                            }}
                            className={`p-2 rounded-2xl border text-left flex items-center gap-2 transition cursor-pointer ${
                              isSelected
                                ? 'bg-primary/10 border-primary ring-2 ring-primary/20'
                                : 'bg-background border-border hover:bg-muted/40'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-full shrink-0 border border-white/20 shadow-2xs"
                              style={{ background: preset.gradient }}
                            />
                            <span className="text-[11px] font-bold text-foreground truncate">
                              {preset.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Warna Cover Manual (Hex) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-foreground block">
                        Warna Cover Manual (Hex)
                      </label>
                      {formData.coverTheme === 'custom' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                          Warna Manual Aktif
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={formData.accentColor || '#10b981'}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData(prev => ({
                            ...prev,
                            coverTheme: 'custom',
                            accentColor: val,
                          }));
                        }}
                        className="w-10 h-10 rounded-xl border border-border cursor-pointer p-0.5 bg-background"
                      />
                      <input
                        type="text"
                        value={formData.accentColor || '#10b981'}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData(prev => ({
                            ...prev,
                            coverTheme: 'custom',
                            accentColor: val,
                          }));
                        }}
                        placeholder="#10b981"
                        className="w-full px-3 py-2 bg-background border border-border rounded-xl font-mono text-xs uppercase font-bold text-foreground"
                      />
                    </div>
                  </div>

                  {/* Custom Cover Image URL */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-foreground block">
                      URL Gambar Cover Kustom (Opsional)
                    </label>
                    <input
                      type="url"
                      value={formData.coverUrl}
                      onChange={(e) => handleFieldChange('coverUrl', e.target.value)}
                      placeholder="https://domain.com/covers/nama-kitab.jpg"
                      className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-mono"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Kosongkan untuk menggunakan sampul ornamen kaligrafi dinamis bawaan Sorogan OS.
                    </p>
                  </div>
                </div>

                {/* Live Cover Card Preview (5 Kolom) */}
                <div className="md:col-span-5 bg-muted/20 border border-border rounded-3xl p-4 flex flex-col items-center space-y-3">
                  <div className="w-full flex items-center justify-between pb-2 border-b border-border/60">
                    <span className="font-bold text-[11px] text-foreground flex items-center gap-1.5">
                      <Eye size={13} className="text-primary" />
                      <span>Live Card Preview</span>
                    </span>
                    <span className="text-[10px] font-mono uppercase text-muted-foreground">
                      Katalog Santri
                    </span>
                  </div>

                  {/* Miniatur Sampul Interaktif & Info */}
                  <div className="w-full flex flex-col items-center gap-3">
                    <BookCover
                      book={previewBookObj}
                      size="md"
                      onClick={() => setIsCoverPreviewOpen(true)}
                    />
                    <button
                      type="button"
                      onClick={() => setIsCoverPreviewOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-background hover:bg-muted border border-border text-[11px] font-bold text-foreground transition cursor-pointer"
                    >
                      <Eye size={13} className="text-primary" />
                      <span>Preview Sampul Penuh</span>
                    </button>
                    <div className="w-48 rounded-2xl border border-border bg-card p-3 space-y-1.5 shadow-xs">
                      <h5 className="font-bold text-xs text-foreground line-clamp-2 leading-snug">
                        {formData.title || 'Judul Kitab'}
                      </h5>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {formData.author || 'Nama Pengarang'}
                      </p>

                      <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[10px]">
                        <span className="font-bold text-primary">
                          {formData.isFree ? 'Gratis' : `Rp ${Number(formData.lifetimePrice || 0).toLocaleString('id-ID')}`}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.2 rounded-sm bg-muted text-muted-foreground font-semibold">
                          {book.totalChapters || 0} Bab
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className="text-[10px] text-muted-foreground text-center">
                    Pratinjau tampilan kartu miniatur yang muncul di beranda & perpustakaan santri.
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-border bg-card shrink-0 flex items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground hidden sm:block">
            <span>Perubahan akan langsung disinkronkan ke basis data Supabase.</span>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-bold text-xs cursor-pointer transition disabled:opacity-50"
            >
              Batal
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 py-2.5 px-5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Save size={15} />
                  <span>Simpan Metadata Kitab</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Modal Preview Sampul Ukuran Penuh */}
      {isCoverPreviewOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIsCoverPreviewOpen(false)}
        >
          <div
            className="bg-card border border-border rounded-3xl shadow-2xl max-w-sm w-full p-6 flex flex-col items-center gap-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Eye size={16} className="text-primary" />
                <h4 className="text-sm font-bold text-foreground">Preview Sampul Kitab</h4>
              </div>
              <button
                type="button"
                onClick={() => setIsCoverPreviewOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
                aria-label="Tutup Preview"
              >
                <X size={16} />
              </button>
            </div>

            <BookCover book={previewBookObj} size="xl" />

            <div className="text-center space-y-1">
              <div className="text-sm font-bold text-foreground">{previewBookObj.title}</div>
              <div className="text-xs text-muted-foreground">{previewBookObj.author}</div>
              <p className="text-[11px] text-muted-foreground pt-1">
                Arahkan kursor / sentuh sampul untuk melihat efek 3D
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookMetadataEditorModal;
