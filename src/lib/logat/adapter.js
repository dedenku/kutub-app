const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export const toArabicDigits = (num) =>
  String(num).split('').map((d) => ARABIC_DIGITS[d] || d).join('');

/**
 * Konversi baris dari database (snake_case) atau JSON master ke bentuk kanonik camelCase untuk UI.
 */
export const fromDb = (r = {}, idx = 0) => {
  const no = Number(r.no ?? idx + 1);
  const pos = r.position ?? 'fawqaha';
  const defaultPosLabel = pos === 'tahtaha' ? 'Bawah (تحتها)' : pos === 'hidzaaha' ? 'Samping (حذاءها)' : 'Atas (فوقها)';
  const defaultMakanArab = pos === 'tahtaha' ? 'تَحْتَهَا' : pos === 'hidzaaha' ? 'حِذَاءَهَا' : 'فَوْقَهَا';

  return {
    id: r.id || `rumuz-${idx + 1}`,
    no,
    noArabic: r.noArabic ?? r.no_arabic ?? toArabicDigits(no),
    symbol: r.symbol ?? '',
    position: pos,
    positionLabel: r.positionLabel ?? r.position_label ?? defaultPosLabel,
    makanArab: r.makanArab ?? r.makan_arab ?? defaultMakanArab,
    alMusyarIlaih: r.alMusyarIlaih ?? r.al_musyar_ilaih ?? r.kedudukan ?? '',
    alMusyarIlaihLatin: r.alMusyarIlaihLatin ?? r.al_musyar_ilaih_latin ?? r.kedudukanLatin ?? r.name ?? '',
    kedudukanLatin: r.kedudukanLatin ?? r.alMusyarIlaihLatin ?? r.al_musyar_ilaih_latin ?? r.name ?? '',
    alIrab: r.alIrab ?? r.al_irab ?? '',
    kategori: r.kategori ?? 'Lainnya',
    kategoriId: r.kategoriId ?? r.kategori_id ?? 'lainnya',
    kedudukanId: r.kedudukanId ?? r.kedudukan_id ?? null,
    kedudukan_id: r.kedudukanId ?? r.kedudukan_id ?? null,
    maknaPegonIndo: r.maknaPegonIndo ?? r.makna_pegon_indo ?? r.maknaIndo ?? '',
    maknaIndoLatin: r.maknaIndoLatin ?? r.makna_indo_latin ?? '',
    maknaPegonSunda: r.maknaPegonSunda ?? r.makna_pegon_sunda ?? r.maknaSundaPegon ?? '',
    maknaSundaLatin: r.maknaSundaLatin ?? r.makna_sunda_latin ?? '',
    maknaPegonJawa: r.maknaPegonJawa ?? r.makna_pegon_jawa ?? '',
    maknaJawaLatin: r.maknaJawaLatin ?? r.makna_jawa_latin ?? '',
    contoh: r.contoh ?? '',
    contohWords: Array.isArray(r.contohWords) ? r.contohWords : (Array.isArray(r.contoh_words) ? r.contoh_words : []),
    keterangan: r.keterangan ?? '',
    isInPalette: r.isInPalette ?? r.is_in_palette ?? true,
    showInTable: r.showInTable ?? r.show_in_table ?? true,
    paletteColor: r.paletteColor ?? r.palette_color ?? '',
    paletteLabel: r.paletteLabel ?? r.palette_label ?? '',
    orderIndex: r.orderIndex ?? r.order_index ?? idx,
  };
};

/**
 * Konversi objek kanonik camelCase dari UI ke payload snake_case untuk Supabase.
 * Hanya membaca properti kanonik agar nilai lama snake_case tidak menimpa hasil edit.
 */
export const toDb = (i = {}, idx = 0) => {
  const no = Number(i.no ?? idx + 1);
  const pos = i.position ?? 'fawqaha';
  const defaultPosLabel = pos === 'tahtaha' ? 'Bawah (تحتها)' : pos === 'hidzaaha' ? 'Samping (حذاءها)' : 'Atas (فوقها)';
  const defaultMakanArab = pos === 'tahtaha' ? 'تَحْتَهَا' : pos === 'hidzaaha' ? 'حِذَاءَهَا' : 'فَوْقَهَا';

  return {
    id: i.id || `rumuz-${idx + 1}`,
    no,
    no_arabic: i.noArabic ?? toArabicDigits(no),
    symbol: i.symbol ?? '',
    position: pos,
    position_label: i.positionLabel ?? defaultPosLabel,
    makan_arab: i.makanArab ?? defaultMakanArab,
    al_musyar_ilaih: i.alMusyarIlaih ?? '',
    al_musyar_ilaih_latin: i.alMusyarIlaihLatin ?? i.kedudukanLatin ?? '',
    al_irab: i.alIrab ?? '',
    kategori: i.kategori ?? 'Lainnya',
    kategori_id: i.kategoriId ?? 'lainnya',
    kedudukan_id: i.kedudukanId ?? i.kedudukan_id ?? null,
    makna_pegon_indo: i.maknaPegonIndo ?? '',
    makna_indo_latin: i.maknaIndoLatin ?? '',
    makna_pegon_sunda: i.maknaPegonSunda ?? '',
    makna_sunda_latin: i.maknaSundaLatin ?? '',
    makna_pegon_jawa: i.maknaPegonJawa ?? '',
    makna_jawa_latin: i.maknaJawaLatin ?? '',
    contoh: i.contoh ?? '',
    contoh_words: Array.isArray(i.contohWords) ? i.contohWords : [],
    keterangan: i.keterangan ?? '',
    is_in_palette: i.isInPalette !== undefined ? Boolean(i.isInPalette) : true,
    show_in_table: i.showInTable !== undefined ? Boolean(i.showInTable) : true,
    palette_color: i.paletteColor ?? '',
    palette_label: i.paletteLabel ?? '',
    order_index: i.orderIndex ?? idx,
  };
};
