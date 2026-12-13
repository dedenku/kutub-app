import React, { useState, useEffect } from 'react';
import { 
  X, Copy, Download, Check, Sparkles, BookOpen, Layers, 
  Plus, ShieldCheck, Clock, FileCode, CheckCircle2, Crown, Palette, Eye
} from 'lucide-react';
import { copyToClipboard, downloadJSON } from '../../utils/studioUtils';
import BookCover from '../book/BookCover';
import { COVER_COLOR_PRESETS, COVER_STYLE_OPTIONS } from '../../utils/bookCoverThemes';
import { getErabProfiles } from '../../lib/erab/profileManager';

const FAN_CATEGORIES = [
  { id: 'fiqh', label: 'Fikih (Fiqh)' },
  { id: 'nahwu', label: 'Tata Bahasa Arab (Nahwu & Sharaf)' },
  { id: 'aqidah', label: 'Aqidah / Tauhid' },
  { id: 'akhlaq', label: 'Akhlak & Tasawuf' },
  { id: 'hadits', label: 'Hadits' },
  { id: 'tafsir', label: 'Tafsir & Ulumul Quran' },
  { id: 'sirah', label: 'Tarikh / Sirah Nabawiyah' },
  { id: 'lainnya', label: 'Fan Lainnya' }
];

const DEFAULT_MANIFEST = {
  id: '',
  slug: '',
  title: '',
  titleArabic: '',
  author: '',
  authorArabic: '',
  fan: 'Fikih Syafi\'i',
  fanCategory: 'fiqh',
  description: '',
  order: 99,
  isFree: true,
  isRentalOnly: false,
  freeChaptersWithoutLogin: 1,
  tier: 'free',
  price: 0,
  freeChaptersCount: 0,
  isComingSoon: false,
  releaseInfo: '',
  coverTheme: 'green',
  accentColor: '#10b981',
  coverUrl: '',
  pricing: {
    lifetime: { price: 89000, originalPrice: 149000 },
    oneMonth: { price: 25000, originalPrice: 40000, durationDays: 30 },
    oneWeek: { price: 10000, originalPrice: 15000, durationDays: 7 },
    oneDay: { price: 3000, originalPrice: 5000, durationDays: 1 }
  },
  features: {
    irab: true,
    latin_translation: true,
    pegon_id: true,
    pegon_su: true,
    pegon_jv: true,
    tasykil: true,
    quiz: true,
    coverStyle: 'mihrab',
    dictionaries: {
      wasith: true,
      muhith: true,
      shihah: true,
      lisan: true
    }
  }
};

const ManifestEditorModal = ({ isOpen, onClose, availableBooks = [], initialBookSlug = null, onSaveManifest }) => {
  const [selectedSlug, setSelectedSlug] = useState('new');
  const [formData, setFormData] = useState(DEFAULT_MANIFEST);
  const [toastMessage, setToastMessage] = useState('');
  const [isCoverPreviewOpen, setIsCoverPreviewOpen] = useState(false);

  // When opening or book list changes
  useEffect(() => {
    if (isOpen) {
      if (initialBookSlug && availableBooks.some(b => b.slug === initialBookSlug)) {
        setSelectedSlug(initialBookSlug);
        loadBookData(initialBookSlug);
      } else if (availableBooks.length > 0) {
        setSelectedSlug(availableBooks[0].slug);
        loadBookData(availableBooks[0].slug);
      } else {
        setSelectedSlug('new');
        setFormData(DEFAULT_MANIFEST);
      }
    }
  }, [isOpen, initialBookSlug, availableBooks]);

  const loadBookData = (slug) => {
    const found = availableBooks.find(b => b.slug === slug);
    if (found) {
      setFormData({
        id: found.id || found.slug || 'kitab',
        slug: found.slug || 'kitab',
        title: found.title || '',
        titleArabic: found.titleArabic || '',
        author: found.author || '',
        authorArabic: found.authorArabic || '',
        fan: found.fan || 'Fikih Syafi\'i',
        fanCategory: found.fanCategory || 'fiqh',
        description: found.description || '',
        order: Number(found.order) || 1,
        isFree: found.isFree !== false,
        isRentalOnly: Boolean(found.isRentalOnly || found.rentalOnly),
        freeChaptersWithoutLogin: found.freeChaptersWithoutLogin !== undefined ? found.freeChaptersWithoutLogin : 1,
        tier: found.tier || (found.isFree === false ? 'pro' : 'free'),
        price: Number(found.price) || 0,
        freeChaptersCount: Number(found.freeChaptersCount) || 0,
        isComingSoon: Boolean(found.isComingSoon),
        releaseInfo: found.releaseInfo || '',
        coverTheme: found.coverTheme || 'green',
        accentColor: found.accentColor || '#10b981',
        coverUrl: found.coverUrl || '',
        pricing: found.pricing || found.pricing_data || {
          lifetime: { price: Number(found.price) || 89000, originalPrice: 149000 },
          oneMonth: { price: 25000, originalPrice: 40000, durationDays: 30 },
          oneWeek: { price: 10000, originalPrice: 15000, durationDays: 7 },
          oneDay: { price: 3000, originalPrice: 5000, durationDays: 1 }
        },
        features: {
          irab: (found.features?.irab ?? found.pricing?.features?.irab ?? found.pricing_data?.features?.irab) !== false,
          latin_translation: (found.features?.latin_translation ?? found.pricing?.features?.latin_translation ?? found.pricing_data?.features?.latin_translation) !== false,
          pegon_id: (found.features?.pegon_id ?? found.pricing?.features?.pegon_id ?? found.pricing_data?.features?.pegon_id) !== false,
          pegon_su: (found.features?.pegon_su ?? found.pricing?.features?.pegon_su ?? found.pricing_data?.features?.pegon_su) !== false,
          pegon_jv: (found.features?.pegon_jv ?? found.pricing?.features?.pegon_jv ?? found.pricing_data?.features?.pegon_jv) !== false,
          tasykil: (found.features?.tasykil ?? found.pricing?.features?.tasykil ?? found.pricing_data?.features?.tasykil) !== false,
          quiz: (found.features?.quiz ?? found.pricing?.features?.quiz ?? found.pricing_data?.features?.quiz) !== false,
          coverStyle: found.features?.coverStyle || found.pricing?.features?.coverStyle || found.pricing_data?.features?.coverStyle || 'mihrab',
          dictionaries: {
            wasith: (found.features?.dictionaries?.wasith ?? found.pricing?.features?.dictionaries?.wasith) !== false,
            muhith: (found.features?.dictionaries?.muhith ?? found.pricing?.features?.dictionaries?.muhith) !== false,
            shihah: (found.features?.dictionaries?.shihah ?? found.pricing?.features?.dictionaries?.shihah) !== false,
            lisan: (found.features?.dictionaries?.lisan ?? found.pricing?.features?.dictionaries?.lisan) !== false
          }
        }
      });
    } else {
      setFormData(DEFAULT_MANIFEST);
    }
  };

  const handleSelectBook = (slug) => {
    setSelectedSlug(slug);
    if (slug === 'new') {
      setFormData({
        ...DEFAULT_MANIFEST,
        order: availableBooks.length + 1
      });
    } else {
      loadBookData(slug);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };

      // Auto-generate slug and id from title when creating new book
      if (field === 'title' && selectedSlug === 'new') {
        const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        updated.slug = slug;
        updated.id = slug;
      }

      // Sync tier with isFree
      if (field === 'isFree') {
        updated.tier = value ? 'free' : 'pro';
        if (value) {
          updated.price = 0;
          updated.freeChaptersCount = 0;
        } else if (!updated.price) {
          updated.price = 49000;
          updated.freeChaptersCount = 5;
        }
      }

      return updated;
    });
  };

    const handlePricingChange = (tierKey, field, val) => {
    setFormData(prev => {
      const currentPricing = prev.pricing || {};
      const tierObj = currentPricing[tierKey] || {};
      const numVal = parseInt(val, 10) || 0;

      const updatedPricing = {
        ...currentPricing,
        [tierKey]: {
          ...tierObj,
          [field]: numVal
        }
      };

      const updated = {
        ...prev,
        pricing: updatedPricing
      };

      if (tierKey === 'lifetime' && field === 'price') {
        updated.price = numVal;
      }

      return updated;
    });
  };

  const handleFeatureToggle = (featureKey) => {
    setFormData(prev => ({
      ...prev,
      features: {
        ...(prev.features || {}),
        [featureKey]: !prev.features?.[featureKey]
      }
    }));
  };

  const handleDictionaryToggle = (dictCode) => {
    setFormData(prev => {
      const currentDicts = prev.features?.dictionaries || { wasith: true, muhith: true, shihah: true, lisan: true };
      return {
        ...prev,
        features: {
          ...(prev.features || {}),
          dictionaries: {
            ...currentDicts,
            [dictCode]: !currentDicts[dictCode]
          }
        }
      };
    });
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2500);
  };

  const handleCopyJSON = () => {
    const jsonString = JSON.stringify(formData, null, 2);
    copyToClipboard(jsonString);
    showToast('JSON Manifest berhasil disalin!');
  };

  const handleDownloadJSON = () => {
    downloadJSON(formData, 'manifest.json');
    showToast('File manifest.json berhasil diunduh!');
  };

  const handleSave = () => {
    if (onSaveManifest) {
      onSaveManifest(formData.slug, formData);
    }
    showToast('Manifest diterapkan ke Studio!');
    setTimeout(() => {
      onClose();
    }, 600);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 select-none animate-in fade-in duration-200">
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-card text-card-foreground border border-border rounded-3xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Header Modal */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shadow-xs">
              <Layers size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">Editor Manifest Buku</h2>
              <p className="text-xs text-muted-foreground">Kelola identitas kitab, klasifikasi fan, status akses, & status segera hadir (*coming soon*)</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
              onClick={onClose}
              className="w-9 h-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Book Selector Tabs */}
        <div className="px-6 py-2.5 border-b border-border bg-card/60 flex items-center gap-2 overflow-x-auto scrollbar-none">
          {availableBooks.map(book => (
            <button
              key={book.slug}
              onClick={() => handleSelectBook(book.slug)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 border ${
                selectedSlug === book.slug
                  ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                  : 'bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground'
              }`}
            >
              <span>{book.title || book.slug}</span>
              {book.isComingSoon && <span className="text-[10px] opacity-80">(Soon)</span>}
            </button>
          ))}

          <button
            onClick={() => handleSelectBook('new')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 border ${
              selectedSlug === 'new'
                ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                : 'bg-primary/5 text-primary border-primary/30 hover:bg-primary/10'
            }`}
          >
            <Plus size={14} />
            <span>+ Daftarkan Kitab Baru</span>
          </button>
        </div>

        {/* Content Body: Two Column (Left: Form Inputs, Right: Live Card Preview) */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Form (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Section 1: Identitas Kitab */}
            <div className="p-4 rounded-2xl bg-muted/20 border border-border space-y-4">
              <div className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen size={14} />
                <span>Identitas & Judul Kitab</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">Judul Kitab (Indonesia / Latin)</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => handleChange('title', e.target.value)}
                    placeholder="Contoh: Matan Al-Ghayah wat Taqrib"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden font-medium"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">Judul Asli Arab (Opsional)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={formData.titleArabic}
                    onChange={(e) => handleChange('titleArabic', e.target.value)}
                    placeholder="مَتْنُ الْغَايَةِ وَالتَّقْرِيبِ"
                    className="w-full px-3 py-2 text-sm rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden font-arabic"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">Slug Folder Kitab</label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => {
                      const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
                      handleChange('slug', val);
                      handleChange('id', val);
                    }}
                    placeholder="matan-taqrib"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">Kategori Fan / Disiplin Ilmu</label>
                  <input
                    type="text"
                    value={formData.fan}
                    onChange={(e) => handleChange('fan', e.target.value)}
                    placeholder="Fikih Syafi'i, Nahwu, Hadits..."
                    className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">Nama Muallif / Pengarang</label>
                  <input
                    type="text"
                    value={formData.author}
                    onChange={(e) => handleChange('author', e.target.value)}
                    placeholder="Al-Qadhi Abu Syuja'"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">Nama Muallif (Arab)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={formData.authorArabic}
                    onChange={(e) => handleChange('authorArabic', e.target.value)}
                    placeholder="القاضي أبو شجاع"
                    className="w-full px-3 py-2 text-sm rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden font-arabic"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">Deskripsi Singkat</label>
                  <textarea
                    rows={2}
                    value={formData.description}
                    onChange={(e) => handleChange('description', e.target.value)}
                    placeholder="Penjelasan ringkas tentang isi dan tujuan kitab ini..."
                    className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Klasifikasi & Urutan */}
            <div className="p-4 rounded-2xl bg-muted/20 border border-border space-y-4">
              <div className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                <Palette size={14} />
                <span>Klasifikasi & Urutan Tampil</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">Kategori Fan</label>
                  <select
                    value={formData.fanCategory}
                    onChange={(e) => handleChange('fanCategory', e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden"
                  >
                    {FAN_CATEGORIES.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">Urutan Tampil (Order)</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.order}
                    onChange={(e) => handleChange('order', parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden"
                  />
                </div>

                <div className="sm:col-span-2 space-y-4 pt-2 border-t border-border/60">
                  <div className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                    <Palette size={14} />
                    <span>Desain, Warna & Ornamen Sampul</span>
                  </div>

                  {/* Variasi Ornamen Sampul */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-muted-foreground">Variasi Ornamen Sampul</label>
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
                            className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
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
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-muted-foreground">Daftar Warna Cover (Tema Aplikasi)</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {COVER_COLOR_PRESETS.map((preset) => {
                        const isSelected = formData.coverTheme === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setFormData((prev) => ({
                                ...prev,
                                coverTheme: preset.id,
                                accentColor: preset.hex,
                              }));
                            }}
                            className={`p-2 rounded-xl border text-left flex items-center gap-2 transition cursor-pointer ${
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
                      <label className="block text-xs font-semibold text-muted-foreground">Warna Cover Manual (Hex)</label>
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
                          setFormData((prev) => ({
                            ...prev,
                            coverTheme: 'custom',
                            accentColor: val,
                          }));
                        }}
                        className="w-10 h-9 rounded-xl border border-border cursor-pointer p-0.5 bg-background shrink-0"
                      />
                      <input
                        type="text"
                        value={formData.accentColor || '#10b981'}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData((prev) => ({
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

                  {/* URL Gambar Cover Kustom */}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-muted-foreground">URL Gambar Cover Kustom (Opsional)</label>
                    <input
                      type="url"
                      value={formData.coverUrl || ''}
                      onChange={(e) => handleChange('coverUrl', e.target.value)}
                      placeholder="https://domain.com/covers/nama-kitab.jpg"
                      className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Status Akses & Segera Hadir */}
            <div className="p-4 rounded-2xl bg-muted/20 border border-border space-y-4">
              <div className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck size={14} />
                <span>Status Akses & Perilaku Rilis</span>
              </div>

              {/* Toggle 1: Coming Soon */}
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock size={16} className="text-amber-600 dark:text-amber-400" />
                    <div>
                      <h4 className="text-xs font-bold text-foreground">Status Segera Hadir (*Coming Soon*)</h4>
                      <p className="text-[11px] text-muted-foreground">Tampilkan hanya di beranda dengan penanda khusus tanpa membuka materi pembaca</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isComingSoon}
                      onChange={(e) => handleChange('isComingSoon', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                  </label>
                </div>

                {formData.isComingSoon && (
                  <div className="pt-2 border-t border-amber-500/20">
                    <label className="block text-xs font-semibold text-amber-700 dark:text-amber-300 mb-1">
                      Keterangan Perkiraan Rilis (Opsional)
                    </label>
                    <input
                      type="text"
                      value={formData.releaseInfo}
                      onChange={(e) => handleChange('releaseInfo', e.target.value)}
                      placeholder="Contoh: Tahap Digitalisasi / Q3 2026..."
                      className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-amber-500/30 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-hidden"
                    />
                  </div>
                )}
              </div>

              {/* Freemium & Pricing Configuration */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                
                {/* Tanggal Rilis Kitab (Opsional) */}
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Tanggal Rilis Kitab (Opsional)
                  </label>
                  <input
                    type="date"
                    value={formData.releaseDate || ''}
                    onChange={(e) => handleChange('releaseDate', e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden font-medium"
                  />
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Kitab diurutkan dari tanggal rilis terbaru di halaman Pembaruan Kitab.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">Skema Akses</label>
                  <select
                    value={formData.isFree ? 'free' : 'pro'}
                    onChange={(e) => handleChange('isFree', e.target.value === 'free')}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden font-medium"
                  >
                    <option value="free">Gratis Penuh (Free)</option>
                    <option value="pro">Sorogan Pro (Freemium)</option>
                  </select>
                </div>

                {!formData.isFree && (
                  <>
                    <div className="sm:col-span-2 pt-1 pb-1">
                      <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-border/80 bg-muted/30 cursor-pointer select-none hover:bg-muted/50 transition-colors">
                        <input
                          type="checkbox"
                          checked={Boolean(formData.isRentalOnly)}
                          onChange={(e) => handleChange('isRentalOnly', e.target.checked)}
                          className="w-4 h-4 mt-0.5 rounded-sm border-border text-primary focus:ring-primary"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-foreground">Hanya Bisa Disewa (Tidak Dijual / Rental Only)</span>
                            <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.2 rounded-full bg-purple-500/20 text-purple-700 dark:text-purple-300">Khusus Sewa</span>
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">
                            Jika diaktifkan, opsi pembelian permanen (Lifetime) otomatis disembunyikan. Pengguna hanya dapat mengakses via paket sewa.
                          </p>
                        </div>
                      </label>
                    </div>

                    {/* Tarif Beli Selamanya & Sewa (Daftar Harga Dinamis) */}
                    <div className="sm:col-span-2 p-3.5 rounded-2xl bg-muted/20 border border-border space-y-3">
                      <div className="flex items-center justify-between border-b border-border/60 pb-2">
                        <span className="text-xs font-bold text-foreground">💰 Paket Harga Sewa & Beli Kitab</span>
                        <span className="text-[10px] text-muted-foreground">Tersimpan di Cloud Supabase</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* 1. Beli Selamanya */}
                        {!formData.isRentalOnly && (
                          <div className="p-2.5 rounded-xl bg-background border border-border/80 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-foreground">Akses Selamanya (Lifetime)</span>
                              <span className="text-[10px] text-primary font-bold">Beli 1x</span>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <span className="text-[10px] text-muted-foreground block">Harga Jual (Rp)</span>
                                <input
                                  type="number"
                                  step="1000"
                                  value={formData.pricing?.lifetime?.price ?? formData.price ?? 89000}
                                  onChange={(e) => handlePricingChange('lifetime', 'price', e.target.value)}
                                  className="w-full px-2 py-1 text-xs rounded-lg bg-background border border-border font-bold text-foreground"
                                />
                              </div>
                              <div>
                                <span className="text-[10px] text-muted-foreground block">Harga Coret (Rp)</span>
                                <input
                                  type="number"
                                  step="1000"
                                  value={formData.pricing?.lifetime?.originalPrice ?? 149000}
                                  onChange={(e) => handlePricingChange('lifetime', 'originalPrice', e.target.value)}
                                  className="w-full px-2 py-1 text-xs rounded-lg bg-background border border-border text-muted-foreground"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 2. Sewa 1 Bulan */}
                        <div className="p-2.5 rounded-xl bg-background border border-border/80 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-foreground">Sewa 1 Bulan (30 Hari)</span>
                            <span className="text-[10px] text-emerald-600 font-bold">Paling Hemat</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Harga Sewa (Rp)</span>
                              <input
                                type="number"
                                step="1000"
                                value={formData.pricing?.oneMonth?.price ?? 25000}
                                onChange={(e) => handlePricingChange('oneMonth', 'price', e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded-lg bg-background border border-border font-bold text-foreground"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Harga Coret (Rp)</span>
                              <input
                                type="number"
                                step="1000"
                                value={formData.pricing?.oneMonth?.originalPrice ?? 40000}
                                onChange={(e) => handlePricingChange('oneMonth', 'originalPrice', e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded-lg bg-background border border-border text-muted-foreground"
                              />
                            </div>
                          </div>
                        </div>

                        {/* 3. Sewa 1 Minggu */}
                        <div className="p-2.5 rounded-xl bg-background border border-border/80 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-foreground">Sewa 1 Minggu (7 Hari)</span>
                            <span className="text-[10px] text-blue-600 font-bold">Populer</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Harga Sewa (Rp)</span>
                              <input
                                type="number"
                                step="1000"
                                value={formData.pricing?.oneWeek?.price ?? 10000}
                                onChange={(e) => handlePricingChange('oneWeek', 'price', e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded-lg bg-background border border-border font-bold text-foreground"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Harga Coret (Rp)</span>
                              <input
                                type="number"
                                step="1000"
                                value={formData.pricing?.oneWeek?.originalPrice ?? 15000}
                                onChange={(e) => handlePricingChange('oneWeek', 'originalPrice', e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded-lg bg-background border border-border text-muted-foreground"
                              />
                            </div>
                          </div>
                        </div>

                        {/* 4. Sewa 1 Hari */}
                        <div className="p-2.5 rounded-xl bg-background border border-border/80 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-foreground">Sewa 1 Hari (24 Jam)</span>
                            <span className="text-[10px] text-amber-600 font-bold">Murajaah</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Harga Sewa (Rp)</span>
                              <input
                                type="number"
                                step="500"
                                value={formData.pricing?.oneDay?.price ?? 3000}
                                onChange={(e) => handlePricingChange('oneDay', 'price', e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded-lg bg-background border border-border font-bold text-foreground"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Harga Coret (Rp)</span>
                              <input
                                type="number"
                                step="500"
                                value={formData.pricing?.oneDay?.originalPrice ?? 5000}
                                onChange={(e) => handlePricingChange('oneDay', 'originalPrice', e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded-lg bg-background border border-border text-muted-foreground"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>


                  </>
                )}
              </div>
            </div>

            {/* Section 4: Kelengkapan Fitur Kitab */}
            <div className="bg-card rounded-2xl p-5 border border-border shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                    4
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Kelengkapan Fitur Kitab</h3>
                    <p className="text-[11px] text-muted-foreground">Aktifkan atau nonaktifkan fitur interaktif khusus untuk edisi kitab ini</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* 1. I'rab & Kamus */}
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border/80 bg-background hover:bg-muted/40 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={formData.features?.irab ?? true}
                    onChange={() => handleFeatureToggle('irab')}
                    className="w-4 h-4 mt-0.5 rounded-sm border-border text-primary focus:ring-primary"
                  />
                  <div className="flex-1">
                    <span className="text-xs font-bold text-foreground block">I'rab & Kamus Nahwu</span>
                    <span className="text-[10px] text-muted-foreground block mt-0.5">
                      Analisis gramatikal & kamus saat kata Arab diklik pembaca.
                    </span>
                  </div>
                </label>

                {/* 2. Terjemah Latin */}
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border/80 bg-background hover:bg-muted/40 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={formData.features?.latin_translation ?? true}
                    onChange={() => handleFeatureToggle('latin_translation')}
                    className="w-4 h-4 mt-0.5 rounded-sm border-border text-primary focus:ring-primary"
                  />
                  <div className="flex-1">
                    <span className="text-xs font-bold text-foreground block">Terjemah Latin Indonesia</span>
                    <span className="text-[10px] text-muted-foreground block mt-0.5">
                      Terjemah kata perkata latin & terjemahan naratif utuh.
                    </span>
                  </div>
                </label>

                {/* 3. Pegon Indonesia */}
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border/80 bg-background hover:bg-muted/40 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={formData.features?.pegon_id ?? true}
                    onChange={() => handleFeatureToggle('pegon_id')}
                    className="w-4 h-4 mt-0.5 rounded-sm border-border text-primary focus:ring-primary"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-foreground">Pegon Indonesia</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded-sm bg-blue-500/10 text-blue-600 font-semibold">ID</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground block mt-0.5">
                      Makna gandul aksara Pegon Bahasa Indonesia.
                    </span>
                  </div>
                </label>

                {/* 4. Pegon Sunda */}
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border/80 bg-background hover:bg-muted/40 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={formData.features?.pegon_su ?? true}
                    onChange={() => handleFeatureToggle('pegon_su')}
                    className="w-4 h-4 mt-0.5 rounded-sm border-border text-primary focus:ring-primary"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-foreground">Pegon Sunda</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded-sm bg-emerald-500/10 text-emerald-600 font-semibold">SU</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground block mt-0.5">
                      Makna gandul aksara Pegon Basa Sunda.
                    </span>
                  </div>
                </label>

                {/* 5. Pegon Jawa */}
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border/80 bg-background hover:bg-muted/40 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={formData.features?.pegon_jv ?? true}
                    onChange={() => handleFeatureToggle('pegon_jv')}
                    className="w-4 h-4 mt-0.5 rounded-sm border-border text-primary focus:ring-primary"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-foreground">Pegon Jawa</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded-sm bg-amber-500/10 text-amber-600 font-semibold">JV</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground block mt-0.5">
                      Makna gandul aksara Pegon Basa Jawi (Utawi-Iku).
                    </span>
                  </div>
                </label>

                {/* 6. Mode Tasykil */}
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border/80 bg-background hover:bg-muted/40 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={formData.features?.tasykil ?? true}
                    onChange={() => handleFeatureToggle('tasykil')}
                    className="w-4 h-4 mt-0.5 rounded-sm border-border text-primary focus:ring-primary"
                  />
                  <div className="flex-1">
                    <span className="text-xs font-bold text-foreground block">Mode Latihan Tasykil</span>
                    <span className="text-[10px] text-muted-foreground block mt-0.5">
                      Latihan harakat mandiri tanpa syakal untuk santri.
                    </span>
                  </div>
                </label>

                {/* 7. Mode Kuis */}
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border/80 bg-background hover:bg-muted/40 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={formData.features?.quiz ?? true}
                    onChange={() => handleFeatureToggle('quiz')}
                    className="w-4 h-4 mt-0.5 rounded-sm border-border text-primary focus:ring-primary"
                  />
                  <div className="flex-1">
                    <span className="text-xs font-bold text-foreground block">Mode Kuis Bab</span>
                    <span className="text-[10px] text-muted-foreground block mt-0.5">
                      Kuis evaluasi pemahaman santri di setiap akhir bab.
                    </span>
                  </div>
                </label>
              </div>

              {/* Pengaturan Sumber Tampilan & Gaya I'rab (Kontrol Studio) */}
              {(formData.features?.irab ?? true) && (() => {
                const activeMode = formData.features?.irabDisplayMode || 'wizard';
                const erabProfiles = getErabProfiles();
                const activeProfileId = formData.features?.irabProfileId || 'lengkap';

                return (
                  <div className="p-3.5 rounded-xl border border-border/80 bg-background space-y-3">
                    <div className="space-y-2">
                      <div>
                        <span className="text-xs font-bold text-foreground block">Sumber Tampilan I'rab Pembaca</span>
                        <span className="text-[10px] text-muted-foreground block mt-0.5">
                          Pilih redaksi i'rab yang ditampilkan ke santri jika kata memiliki teks manual (Kolom E) dan data terstruktur (Wizard).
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
                              className={`text-left p-2.5 rounded-lg border transition-colors ${
                                isSelected
                                  ? 'border-primary bg-primary/10 text-foreground'
                                  : 'border-border/70 bg-muted/20 text-muted-foreground hover:bg-muted/40'
                              }`}
                            >
                              <div className="text-[11px] font-bold text-foreground">{opt.label}</div>
                              <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">{opt.desc}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-border/60 space-y-2">
                      <div>
                        <span className="text-xs font-bold text-foreground block">Gaya Redaksi I'rab (Wizard) Kitab Ini</span>
                        <span className="text-[10px] text-muted-foreground block mt-0.5">
                          Pilih profil gaya bahasa i'rab khusus untuk kitab ini agar dapat berbeda antar kitab.
                        </span>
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
                              className={`text-left p-2.5 rounded-lg border transition-colors ${
                                isSelected
                                  ? 'border-primary bg-primary/10 text-foreground'
                                  : 'border-border/70 bg-muted/20 text-muted-foreground hover:bg-muted/40'
                              }`}
                            >
                              <div className="text-[11px] font-bold text-foreground truncate">{prof.name}</div>
                              <div className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2 leading-snug">
                                {prof.description || 'Profil gaya redaksi i\'rab.'}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Seksi Leksikon Kamus Arab-Arab Aktif */}
              <div className="pt-4 border-t border-border/60 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <BookOpen size={13} className="text-primary" />
                    <span>Pilihan Kamus Arab-Arab Aktif untuk Edisi Ini</span>
                  </span>
                  <span className="text-[10px] text-muted-foreground">Kamus Leksikon Offline</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { id: 'wasith', name: 'المعجم الوسيط', title: "Al-Wasith", era: 'Modern' },
                    { id: 'muhith', name: 'القاموس المحيط', title: "Al-Muhith", era: 'Klasik' },
                    { id: 'shihah', name: 'الصحاح للجوهري', title: "Ash-Shihah", era: 'Klasik' },
                    { id: 'lisan', name: 'لسان العرب', title: "Lisanul Arab", era: 'Klasik' }
                  ].map(dict => {
                    const isChecked = formData.features?.dictionaries?.[dict.id] !== false;
                    return (
                      <label
                        key={dict.id}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                          isChecked
                            ? 'bg-primary/5 border-primary/40 text-foreground'
                            : 'bg-background border-border/70 text-muted-foreground hover:bg-muted/30'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleDictionaryToggle(dict.id)}
                          className="w-4 h-4 mt-0.5 rounded-sm border-border text-primary focus:ring-primary"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-amiri font-bold text-sm text-foreground">{dict.name}</span>
                            <span className="text-[9px] px-1 rounded-sm bg-muted text-muted-foreground">{dict.era}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground block truncate">{dict.title}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Live Card Preview (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
              <span>Pratinjau Kartu di Beranda</span>
              <span className="text-[10px] text-primary font-medium">Real-Time Tema Aktif</span>
            </div>

            {/* Simulated Home Book Card */}
            <div className="bg-card rounded-2xl border border-border hover:border-primary/50 shadow-md overflow-hidden flex flex-col justify-between transition-all">
              <div className="p-5 space-y-4">
                <div className="flex items-start gap-4">
                  <BookCover
                    book={{
                      title: formData.title || 'Judul Kitab',
                      titleArabic: formData.titleArabic || '',
                      author: formData.author || 'Nama Pengarang',
                      authorArabic: formData.authorArabic || '',
                      fan: formData.fan || 'Fan Kitab',
                      coverTheme: formData.coverTheme,
                      accentColor: formData.accentColor,
                      coverUrl: formData.coverUrl,
                      coverStyle: formData.features?.coverStyle || 'mihrab',
                      isComingSoon: formData.isComingSoon,
                      isFree: formData.isFree,
                      isRentalOnly: formData.isRentalOnly,
                    }}
                    size="sm"
                    onClick={() => setIsCoverPreviewOpen(true)}
                    className="shrink-0"
                  />

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {formData.isComingSoon ? (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> SEGERA HADIR
                        </span>
                      ) : formData.isFree === false ? (
                        formData.isRentalOnly ? (
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-500/30 flex items-center gap-1">
                            <Crown className="w-3 h-3" /> KHUSUS SEWA
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                            <Crown className="w-3 h-3" /> PRO
                          </span>
                        )
                      ) : (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                          GRATIS
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-foreground leading-snug line-clamp-2">
                      {formData.title || 'Judul Kitab'}
                    </h3>
                    <p className="text-xs text-muted-foreground truncate">
                      {formData.author || 'Nama Pengarang'}
                    </p>
                    <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed pt-0.5">
                      {formData.description || 'Deskripsi kitab akan muncul di sini...'}
                    </p>
                  </div>
                </div>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setIsCoverPreviewOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/50 hover:bg-muted border border-border text-[11px] font-bold text-foreground transition cursor-pointer"
                  >
                    <Eye size={13} className="text-primary" />
                    <span>Preview Sampul Penuh</span>
                  </button>
                </div>

                {/* Progress / Status placeholder */}
                {formData.isComingSoon ? (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                      ⏳ {formData.releaseInfo ? formData.releaseInfo : 'Sedang dalam proses digitalisasi'}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-1.5 pt-2 border-t border-border/60">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                        0 / 12 Bab Selesai
                      </span>
                      <span className="font-semibold text-primary">0%</span>
                    </div>
                    <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full w-0" />
                    </div>
                  </div>
                )}
              </div>

              {/* Card Footer Action */}
              <div className="p-4 bg-muted/30 border-t border-border">
                {formData.isComingSoon ? (
                  <div className="w-full px-4 py-2.5 rounded-xl bg-muted text-muted-foreground font-bold text-xs flex items-center justify-center gap-1.5 border border-border opacity-80 cursor-not-allowed">
                    <span>⏳ Segera Hadir</span>
                  </div>
                ) : (
                  <div className="w-full px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center gap-2 shadow-sm">
                    <BookOpen className="w-4 h-4" />
                    <span>Buka Kitab</span>
                  </div>
                )}
              </div>
            </div>

            {/* Path Location Note */}
            <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60 text-xs text-muted-foreground space-y-1 font-mono">
              <div className="flex items-center gap-1.5 font-bold text-foreground font-sans">
                <Layers size={14} className="text-primary" />
                <span>Penyimpanan Cloud:</span>
              </div>
              <p className="text-[11px] text-muted-foreground break-all">
                Supabase Database: public.books (slug: {formData.slug || 'slug-kitab'})
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-border bg-muted/30 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            {toastMessage && (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold animate-pulse">
                ✓ {toastMessage}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyJSON}
              className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Copy size={14} />
              <span>Salin JSON</span>
            </button>

            <button
              onClick={handleDownloadJSON}
              className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Download size={14} />
              <span>Unduh manifest.json</span>
            </button>

            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Check size={14} />
              <span>Simpan ke Database Cloud</span>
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

            <BookCover
              book={{
                title: formData.title || 'Judul Kitab',
                titleArabic: formData.titleArabic || '',
                author: formData.author || 'Nama Pengarang',
                authorArabic: formData.authorArabic || '',
                fan: formData.fan || 'Fan Kitab',
                coverTheme: formData.coverTheme,
                accentColor: formData.accentColor,
                coverUrl: formData.coverUrl,
                coverStyle: formData.features?.coverStyle || 'mihrab',
                isComingSoon: formData.isComingSoon,
                isFree: formData.isFree,
                isRentalOnly: formData.isRentalOnly,
              }}
              size="xl"
              showStatusBadge
            />

            <div className="text-center space-y-1">
              <div className="text-sm font-bold text-foreground">{formData.title || 'Judul Kitab'}</div>
              <div className="text-xs text-muted-foreground">{formData.author || 'Nama Pengarang'}</div>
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

export default ManifestEditorModal;
