# Saran Perbaikan & Peningkatan Cakupan I'rab Mesin Kutub

Acuan: *الزينة والحلية في حل ألفاظ سفينة النجاة من الإعراب* (R. Ahmad Nur Kholis, LDAI Malang, 2018)
Berkas yang ditinjau: `ErabComposerModal.jsx`, `ErabWizardForm.jsx`, `JumlahComposerSection.jsx`, `ProfileManagerModal.jsx`, `WujuhTabsHeader.jsx`, `engine.js`, `grammaticalData.js`, `jumlahRules.js`, `relationships.js`, `wujuhPresets.js`, `defaultProfiles.js`, `profileManager.js`, `segmenter.js`, `validator.js`, `logatMapping.js`

---

## 0. Catatan penting tentang kualitas bahan acuan

Berkas PDF yang masuk berupa teks hasil ekstraksi yang **rusak**. Huruf Arab terpotong per-glyph, harakat terpisah, dan urutan token terbalik tidak konsisten (sebagian kalimat terbalik per-token, sebagian per-karakter). Karena itu:

- Saya **tidak** menyajikan statistik frekuensi yang presisi dari PDF. Hitungan otomatis akan menyesatkan.
- Pola i'rab yang saya kutip dari PDF hanyalah yang bisa saya rekonstruksi dengan yakin dari potongan teksnya. Ditandai **[PDF]**.
- Temuan bug pada kode saya verifikasi dengan **menjalankan kodenya**. Ditandai **[Teruji]**.
- Temuan hasil membaca kode tanpa dijalankan ditandai **[Baca kode]**.
- Sebagian temuan wizard dibuktikan dengan menjalankan `engine.js` dan `grammaticalData.js` asli dengan masukan yang sama seperti yang dibangun komponen. Ditandai **[Teruji]**.
- Usulan cakupan tambahan yang berasal dari pengetahuan nahwu umum, dan belum dikonfirmasi halaman PDF-nya, ditandai **[Nahwu umum]**. Sebelum dijadikan data, cocokkan dengan halaman PDF asli.

**Saran awal:** ekspor ulang PDF ke teks yang benar (mis. via OCR Arab atau dari sumber .docx/.shamela) agar bisa dibuat *golden test set* (lihat bagian 6).

---

## 1. Ringkasan eksekutif

| Prioritas | Tema | Dampak |
|---|---|---|
| **P0** | 4 bug yang merusak hasil pada teks berharakat (segmenter, validator, profil tersimpan, sebab bina' mudhari') | Hasil i'rab salah atau menyesatkan pada kasus yang sangat umum |
| **P1** | Model "kategori bentuk" hanya satu pilihan, padahal kata nyata sering punya beberapa sifat sekaligus | Banyak kata Safinah tak bisa dii'rab dengan benar |
| **P1** | Daftar kedudukan, sub-huruf, dan jumlah belum mencakup pola yang dipakai kitab acuan | Cakupan i'rab kurang |
| **P0** | Wizard (`ErabWizardForm`): ID kedudukan tabi' salah bentuk, opsi bina' tanpa sukun, tabi' basi menimpa kedudukan (bagian 7.8) | Pilihan pengguna menghasilkan i'rab keliru atau tak bisa dipilih sama sekali |
| **P1** | Wizard lain (`ErabComposerModal`, `JumlahComposerSection`, `ProfileManagerModal`, `WujuhTabsHeader`) (bagian 7.1–7.7, 7.9–7.11) | Taksonomi kata bersegmen salah, klausul tak bersarang, profil tertulis tiap ketikan, label wajah hilang |
| **P2** | Format keluaran belum menyamai gaya kitab acuan (nama huruf, dhamir terperinci, ta'alluq ke fi'il mahdzuf) | Keluaran kurang sesuai gaya yang diharapkan |
| **P3** | Infrastruktur uji dan data | Mencegah regresi |

---

## 2. Bug dan kelemahan yang perlu diperbaiki (P0)

### 2.1 `segmenter.js`: pemecahan klitik salah pada kata berharakat **[Teruji]**

Komentar kode menyebut "menghindari false positive seperti بَيْت، وَلَد، فَهِمَ". Itu hanya berlaku untuk teks **gundul**. Pada teks berharakat (kondisi Safinah), hasilnya:

| Kata | Hasil saat ini | Seharusnya |
|---|---|---|
| `اللَّهُ` | `اللَّ` + `هُ` | tidak dipecah (lafzhul jalalah, sangat sering di Safinah) |
| `وَلَدٌ` | `وَـ` + `لَدٌ` | tidak dipecah |
| `سَمِعَ` | `سَـ` + `مِعَ` | tidak dipecah |
| `كَتَبَ` | `كَـ` + `تَبَ` | tidak dipecah |
| `بِنْتٌ` | `بِـ` + `نْتٌ` | tidak dipecah |
| `سَلَامٌ` | `سَـ` + `لَامٌ` | tidak dipecah |
| `الْقَاضِي` | `الْقَاضِ` + `ي` | tidak dipecah (manqush, bukan ya' mutakallim) |

**Penyebab:** cabang `hasVowels` pada prefiks hanya mencocokkan huruf + harakat pertama. Cabang suffix menganggap sembarang akhiran `ه / ك / ي / نا` adalah dhamir.

**Saran perbaikan:**
1. Jadikan pemecahan otomatis sebagai **usulan berkepercayaan** (confidence score), bukan hasil final. UI meminta konfirmasi.
2. Untuk prefiks `بِ/لِ/كَ/وَ/فَ/سَ`, wajibkan bukti struktural: huruf berikutnya adalah `ال` (atau `ل` ber-idgham: `لِلَّهِ`), **atau** kata sisa ada di kamus (leksikon) / analisis morfologi.
3. Untuk `سَ`, wajibkan sisa kata berpola fi'il mudhari' (diawali `ي/ت/ن/أ`) agar `سَمِعَ` dan `سَلَامٌ` tidak terpecah.
4. Untuk suffix `ـهُ`, `ـكَ`, `ـي`, `ـنَا`, tolak jika kata adalah lafzhul jalalah (`اللَّه`), kata dengan akar yang memang berakhir huruf itu (`مَلِك`, `وَجْه`), atau isim manqush. Pakai daftar pengecualian dan/atau leksikon.
5. Turunkan **status i'rab batang kata dari harakat akhirnya**, jangan selalu `mubtada/rafa`. Saat ini batang `كِتَابَهُ` tetap diberi `mubtada` + `rafa` walau harakatnya nashab. `logat/index.js` sudah punya `detectCaseFromWordText`, sebaiknya dipakai di sini.
6. Cakupan suffix yang belum ada: `ـهِ` (setelah kasrah: `بِهِ`), `ـهُمَا`, `ـهُنَّ`, `ـكُمَا`, `ـكُنَّ`, `ـنِي` (nun wiqayah + ya'), `ـوا` (wawu jama'ah), `ـنَ` (nun niswah), `ـتْ` (ta' ta'nits sakinah), `ـا` (alif itsnain), `ـي` (ya' mukhathabah).

### 2.2 `validator.js`: `detectMorphologicalHints` menghasilkan false positive **[Teruji]**

| Kata | Terdeteksi | Masalah |
|---|---|---|
| `الْإِنْسَانِ` | mutsanna | ini isim mufrad (alif-nun asli); bukan mutsanna |
| `هَذَا` | maqshur | isim isyarah mabni |
| `لَنَا` | maqshur | dhamir/harf |
| `أَصْوَاتٌ` | jamak muannats salim | jamak taksir (`صَوْتٌ` → `أَصْوَاتٌ`) |
| `يَكْتُبُونَ` | jamak mudzakkar salim | fi'il (af'alul khamsah) |
| `قَاضٍ` | tidak terdeteksi | manqush tanpa `ال` tidak dikenali |

**Dampak di UI:** `ErabWizardForm` menampilkan hasil ini sebagai banner "Terdeteksi Ciri Morfologi" dengan tombol **"Terapkan Bentuk"** (hanya untuk `isim_murab`). Jadi false positive di atas langsung menjadi saran satu klik yang menyesatkan.

**Saran perbaikan:**
- Jadikan hasil `detectMorphologicalHints` sebagai **daftar kandidat berperingkat**, bukan satu jawaban. Contoh: `["jamak_taksir", "jamak_muannats_salim"]` untuk `ـات`.
- Beri filter berdasarkan `jenis` yang dipilih. Jika pengguna memilih fi'il, jangan sarankan kategori isim (dan sebaliknya).
- Mutsanna: `ـانِ/ـيْنِ` hanya jika huruf sebelum alif adalah fathah **dan** akar kata bukan berakhir `ان` asli. Gunakan leksikon pengecualian (`إِنْسَان، قُرْآن، رَمَضَان، عُثْمَان...`).
- Manqush: hilangkan syarat harus berawalan `ال`. Kenali pola `قَاضٍ`/`الْقَاضِي`.
- Untuk `ـات`, tampilkan dua kandidat (muannats salim / taksir) dan tandai bahwa penentu akhirnya adalah mufrad-nya.

### 2.3 `validator.js`: cakupan `validateGrammar` terlalu sempit **[Baca kode]**

Hanya 6 pasangan kedudukan↔status yang diperiksa. Tambahkan:
- Kedudukan manshub lain (hal, tamyiz, maf'ul muthlaq, zharf, mustatsna, isim inna, khabar kana) harus berstatus nashab; isim kana, khabar inna, na'ibul fa'il harus rafa'.
- `kategori` harus cocok dengan `jenis`. Contoh: kategori `shahih_akhir` pada isim, atau `mufrad` pada fi'il, saat ini jatuh ke fallback tanpa peringatan. Pada `engine.js` kategori default `mufrad` untuk fi'il mudhari' kebetulan menghasilkan dhammah, bukan karena memang benar.
- `status = jazm` pada `isim_murab` tidak valid; `status = jar` pada fi'il tidak valid.
- Isim mutsanna / jamak mudzakkar yang berstatus mudhaf: nun harus gugur (belum dicek).
- `asmaul_khamsah`: peringatan `kata.includes('ِي')` terlalu longgar karena memicu pada kasrah+ya apa pun. Perketat agar hanya memicu bila ya' di akhir kata.

### 2.4 `profileManager.js`: profil sistem tersimpan tidak ikut pembaruan kode **[Baca kode]**

- `withDefaults` melakukan `{...base, ...p, templates: {...base.templates, ...p.templates}}`. Karena profil sistem ikut tersimpan ke `localStorage` lengkap dengan seluruh template-nya, **perbaikan template di `defaultProfiles.js` tidak pernah sampai ke pengguna lama**. Hanya key yang hilang yang terisi.
- Profil bawaan **baru** yang ditambahkan di kode tidak pernah muncul karena daftar tersimpan menggantikan `DEFAULT_PROFILES` seluruhnya.
- `resetProfilesToDefault()` juga menghapus profil kustom milik pengguna.

**Saran:**
- Jangan simpan profil sistem ke storage. Simpan **hanya** profil kustom + `activeId` + (opsional) override per-key. Gabungkan `DEFAULT_PROFILES` (selalu dari kode) + profil kustom saat dibaca.
- Tambahkan `schemaVersion` dan migrasi.
- `resetProfilesToDefault` sebaiknya hanya mereset profil sistem atau meminta konfirmasi sebelum menghapus yang kustom.
- `fillTemplate` mengganti token yang tak dikenal dengan string kosong tanpa peringatan. Tambahkan validator template (daftar token sah per kunci template) agar salah ketik di profil kustom ketahuan.

### 2.5 `engine.js`: sebab bina' fi'il mudhari' mabni tidak konsisten **[Baca kode]**

`sababBinaMudhari` default `نُونِ النِّسْوَةِ` dipakai untuk semua `fiil_mudhari_mabni`, termasuk yang `bina = fath` (yang seharusnya karena **nun taukid mubasyirah**). Tombol di `ErabWizardForm` (kasus E) memang mengisi `bina` dan `sababBinaMudhari` bersamaan, jadi jalur wizard aman. Risikonya ada di jalur lain yang hanya mengisi `bina`: terapan simbol logat, segmenter, data lama. Hasilnya: "مَبْنِيٌّ عَلَى الْفَتْحِ لِاتِّصَالِهِ بِـ(نُونِ النِّسْوَةِ)", yang keliru.

**Saran:** turunkan sebab dari `bina`: `fath` → نون التوكيد المباشرة; `sukun` → نون النسوة. Dengan pilihan override, plus peringatan di validator jika tidak cocok.

### 2.6 `engine.js`: fi'il madhi dan amr tanpa sebab bina' **[Baca kode]**

`fiil_madhi` dan `fiil_amr` hanya menyebut "مبني على …" tanpa alasan bina' non-default. Token `fathah_taqdir` selalu kosong (kode mati). Tambahkan `sababBinaMadhi` / `sababBinaAmr`:

| Bina | Sebab (madhi) |
|---|---|
| `sukun` | لاتصاله بضمير رفع متحرك (تُ، نا، نَ) |
| `dhamm` | لاتصاله بواو الجماعة |
| `fath_muqaddar` | منع من ظهورها التعذر (رَمَى، دَعَا) |
| (amr) `hadzf_nun` | لأنه من الأفعال الخمسة |
| (amr) `hadzf_harf` | لأنه معتل الآخر |

### 2.7 `logatMapping.js`: peta dibangun sekali saat modul diimpor **[Baca kode]**

`ERAB_TO_LOGAT_MAP` dibuat oleh IIFE saat import dari `getActiveLogatIndex()`. Jika data rumus logat dimuat asinkron (komentar menyebut Supabase), peta bisa **basi/kosong**. Ubah menjadi fungsi `getErabToLogatMap()` yang memoize dan di-invalidate saat indeks logat berganti.

---

## 3. Peningkatan cakupan i'rab (P1)

### 3.1 Ubah model "kategori bentuk" menjadi atribut berlapis **[Baca kode + Nahwu umum]**

Saat ini `kategori` hanya satu nilai dan `TANDA_IRAB_MATRIX` berkunci `${kategori}_${status}`. Padahal kata nyata sering punya beberapa sifat sekaligus. Kombinasi berikut **tidak bisa** diwakili:

| Kasus | Contoh |
|---|---|
| Jamak taksir + mamnu' minash sharf | `مَسَاجِدُ` (jar dengan fathah, kecuali ber-`ال` atau mudhaf) |
| Mutsanna / jamak mudzakkar salim + mudhaf | `مُعَلِّمُو الْمَدْرَسَةِ`, `كِتَابَا زَيْدٍ` (nun gugur karena idhafah) |
| Mutsanna / jamak mudzakkar + ya' mutakallim | `مُعَلِّمِيَّ` |
| Maqshur + mutsanna | `فَتَيَانِ` |
| Manqush + tanwin | `قَاضٍ` (ya' dibuang: rafa'/jar) |
| Ghairu munsharif + `ال` / mudhaf | `بِالْمَسَاجِدِ`, `بِمَسَاجِدِنَا` (jar = kasrah asli) |

**Saran:** pecah menjadi:
```js
{
  bentuk:   'mufrad' | 'mutsanna' | 'jamak_mudzakkar_salim' | 'jamak_muannats_salim' | 'jamak_taksir' | 'asmaul_khamsah',
  akhiran:  'shahih' | 'maqshur' | 'manqush' | 'mamduud',
  mamnu:    false | true,            // ghairu munsharif
  mudhaf:   false | 'isim' | 'ya_mutakallim',
  beralif_lam: boolean,
  tanwin:   boolean
}
```
lalu hitung tanda dengan fungsi (aturan), bukan tabel kunci tunggal. Contoh aturan: `mamnu && (mudhaf || beralif_lam)` → jar memakai kasrah asli. `ya_mutakallim` → semua tanda menjadi muqaddarah dengan sebab *isytighalul mahall*. Tabel lama dipertahankan sebagai *fallback* untuk kompatibilitas.

### 3.2 Aturan tanda i'rab yang belum ada **[Nahwu umum]**

- **Fi'il mudhari' mu'tal akhir wawu/ya' dengan af'alul khamsah** (`يَدْعُونَ، تَرْمِينَ`): *tsubut nun*, dengan wawu/ya' bagian akhir fi'il. Perlu bentuk `afalul_khamsah` + `akhiran` untuk mencegah label keliru.
- **Fi'il mudhari' mudha'af saat jazm** (`لَمْ يَمُدَّ` / `لَمْ يَمُدِّ` / `لَمْ يَمْدُدْ`): tiga logat (fathah / kasrah / tanpa idgham).
- **Fi'il mudhari' mu'tal jazm yang mabni karena nun niswah** (`لَمْ يَدْعُونَ`): bedakan dari af'alul khamsah.
- **Isim manqush tanwin** (`قَاضٍ`): rafa'/jar dengan *hadzf ya'*; nashab `قَاضِيًا` fathah zhahirah.
- **Isim mamduud, isim ber-ta' marbuthah, 'alam muannats ghairu munsharif** sebagai flag `mamnu` dengan sebab (`'alamiyyah + ta'nits`, `shighat muntahal jumu'`, `wazan fa'laan`, dst.). Kini hanya satu label "ghairu munsharif".
- **Mudhaf ilaih yang berupa dhamir pada Asma'ul Khamsah** (`أَبُوكَ`, `أَخِيهِ`): lengkapi shighat "وَهُوَ مُضَافٌ، وَالْكَافُ ضَمِيرٌ ... فِي مَحَلِّ جَرٍّ مُضَافٌ إِلَيْهِ".
- **Asma'ul Khamsah yang tidak mudhaf / mudhaf ke ya' mutakallim**: validator sudah memperingatkan, tetapi engine tidak mengubah tanda otomatis (jatuh ke tanda huruf). Hubungkan.

### 3.3 `KEDUDUKAN_LIST`: kedudukan yang perlu ditambah **[Nahwu umum, cocokkan dengan PDF]**

Kedudukan yang kini ada belum cukup. Usulan penambahan, dikelompokkan:

**Marfu'at**
- `mubtada_muakhkhar`, `khabar_muqaddam` (mis. `فِي الدَّارِ رَجُلٌ`)
- `ismu_kada` (اسم كاد وأخواتها), `ismu_ma_hijaziyyah`, `ismu_la_hijaziyyah`
- `khabar_inna_muakhkhar` bila khabar jar-majrur didahulukan
- `fail_mashdar` / `fail_isim_fail` (fa'il dari isim fa'il/sifat)
- `mubtada_dhamir_fashl` / `dhamir_fashl` (tidak ber-mahall)
- `khabar_la_nafiyah_lil_jins`

**Manshubat**
- `ismu_la_nafiyah_lil_jins` (mabni atau manshub; mufrad mabni *fath* fi mahall nashab)
- `khabar_kada` (khabar kada & akhwatuha)
- `maful_bih_tsani` / `maful_bih_tsalits` (zhanna wa akhwatuha, a'tha wa akhwatuha) dan **penamaan ulang** mubtada'/khabar menjadi maf'ul awal/tsani pada ظنّ
- `mustatsna_ghair_siwa` (ghair/siwa: manshub sebagai mustatsna, lalu mudhaf ilaih majrur) dan `mustatsna_bi_ada_khala_hasya`
- `mustatsna_munqathi'`, `mustatsna_mufarragh` (dii'rab menurut amil: fa'il/maf'ul bih/majrur…)
- `maful_muthlaq_naib` (naib 'anil mashdar: عَدَد، نَوْع، آلَة)
- `maful_bih_ikhtishash`, `ighra'`, `tahdzir`
- `munada` dibedakan: `munada_mufrad_alam` (mabni dhamm fi mahall nashab), `munada_nakirah_maqshudah`, `munada_mudhaf`, `munada_syibhu_mudhaf`, `munada_nakirah_ghair_maqshudah`
- `hal_muakkidah`, `hal_mutaradifah/mutadakhilah` (opsional)

**Tabi'**
- Tiap tabi' dua dimensi: **lafzhan** vs **mahallan** (`وَلَا قَاعِدٍ` → majrur lafzhan, manshub mahallan; sangat umum pada khabar laisa/ma). `tabi.ada` kini tidak mencatat dimensi ini.
- Subjenis: `badal_kull`, `badal_ba'dh`, `badal_isytimal`, `badal_ghalath`; `taukid_lafzhi` vs `taukid_ma'nawi`; `athaf_bayan`; `naat_haqiqi` vs `naat_sababi`; `naat_maqthu'`.

**Majrurat**
- `majrur_bi_harf_zaid` (huruf jar tambahan), `majrur_bi_syibhi_zaid`. Kini hanya ada di preset wujuh, bukan di kedudukan.
- `majrur_bil_mujawarah` (khafdh bil jiwar), opsional.

**Fi'il mudhari'**
- `mudhari_manshub_bi_an_mudhmarah` (setelah lam juhud, fa' sababiyyah, wawu ma'iyyah, hatta, aw bermakna illa/ila, lam ta'lil)
- `mudhari_majzum_fi_jawab_thalab`, `mudhari_majzum_fi_jawab_syarth`
- Untuk `mudhari_majzum`: catat **jenis amil jazm** (satu fi'il / dua fi'il, jawab syarth).

### 3.4 `SUB_HARF`: jenis huruf yang belum ada **[Nahwu umum]**

Tambah ke `SUB_HARF`: 
`harf_kaffah` (مَا الْكَافَّة: إِنَّمَا، رُبَّمَا)، `harf_mashdari` (مَا / أَنْ المصدرية), `harf_syarth` (إِنْ، لَوْ، لَوْلَا، لَمَّا، إِذْمَا), `harf_zaaid` (مِنْ، الباء، ما الزائدة), `harf_nafy_jinsi` (لَا النَّافِيَة لِلْجِنْس), `harf_fujaiyyah` (إِذَا الفُجَائِيَّة), `harf_tanbih` (هَا، أَلَا), `harf_qasam` (وَ، بِ، تَ), `harf_ta'lil`, `harf_ibtida` (لَام الابْتِدَاء، لَام الْقَسَم), `harf_tafsir` (أَيْ، أَنْ), `harf_taukid_nun`, `harf_ta'nits` (تَاء التَّأْنِيث السَّاكِنَة), `harf_nida` (sudah ada), `harf_mashdari_tauqit` (مَا الْمَصْدَرِيَّة الظَّرْفِيَّة), `harf_ittishal/ ziyadah`.

**Catatan penting:** engine selalu mencetak "لَا مَحَلَّ لَهُ مِنَ الْإِعْرَابِ" untuk semua huruf. Untuk huruf yang beramal (huruf jar, nawashib, jawazim, `إنّ وأخواتها`, `لا النافية للجنس`, `ما` Hijaziyyah), kitab nahwu lazim menambahkan keterangan amal, mis. "حرف نصب" atau "تعمل عمل ليس". Tambahkan token `{amal_ar}` opsional.

### 3.5 `SUB_ISIM_MABNI` dan dhamir: perinci sesuai gaya kitab **[PDF + Nahwu umum]**

Dalam PDF terlihat pola penyebutan dhamir yang lebih rinci, misalnya **"ضمير الجمع المذكر المخاطبين"** pada kata `كم` **[PDF]**, dan dhamir mustatir dengan keterangan *jawazan* + *taqdiruhu "huwa"* **[PDF]** (engine sudah mendukung bagian mustatir untuk fi'il).

Usulan field tambahan untuk `isim_mabni` bersubjenis dhamir:
```js
dhamir: {
  syakhsh: 'mutakallim_wahdah' | 'mutakallim_maal_ghair' | 'mukhathab' | 'ghaib',
  jins:    'mudzakkar' | 'muannats',
  adad:    'mufrad' | 'mutsanna' | 'jamak',
  letak:   'muttashil' | 'munfashil' | 'mustatir' | 'bariz'
}
```
Keluaran: "ضَمِيرُ الْجَمْعِ الْمُذَكَّرِ الْمُخَاطَبِينَ مَبْنِيٌّ عَلَى الضَّمِّ فِي مَحَلِّ جَرٍّ مُضَافٌ إِلَيْهِ".

Tambahan: 
- `SUB_ISIM_MABNI` belum punya `dhamir_mustatir`, `dhamir_syaan`, `dhamir_fashl`.
- Isim mabni lain: isim syarth zharf (`إِذَا، مَتَى، أَيْنَمَا`), kinayah (`كَمْ، كَذَا`), isim mabni 'alam (`حَذَامِ`), isim mubham ber-`ma`.
- Dhamir munfashil: bedakan rafa' (`هُوَ`) dan nashab (`إِيَّاهُ`).
- `ism_maushul` dan `ism_isyarah`: tambahkan pilihan dualisasi (mutsanna `اللَّذَانِ/هَذَانِ` yang justru *mu'rab*).

### 3.5b Isim maushul/isyarah mutsanna: engine memaksa mabni **[Nahwu umum]**

`اللَّذَانِ`, `اللَّتَانِ`, `هَذَانِ`, `هَاتَانِ` adalah mutsanna yang *mu'rab* dengan alif/ya'. Mesin hanya menawarkan isim mabni untuk subjenis ini. Tambahkan jalur "isim mu'rab dengan label maushul/isyarah".

### 3.6 `jumlahRules.js`: jenis jumlah dan mahall yang kurang **[Nahwu umum]**

**Laha mahall, tambahkan:**
- `khabar_kada` (kadā/'asā yaf'alu)
- `khabar_la_nafiyah_lil_jins`, `khabar_ma_la_hijaziyyah`
- `maful_bih_tsani` (jumlah setelah ظنّ/أعطى)
- `majrur_bil_harf` (mis. `سَاعَدَتْنِي بِمَا أَعْطَيْتَنِي`: jumlah shilah ma masdariyyah dalam mahall)
- `mudhaf_ilaih` setelah `إِذْ`, `حَيْثُ`, `يَوْمَ` (sudah ada, tapi tambahkan `إِذَا` dan `لَمَّا`)
- `jawab_syarth_ghair_jazim_muqtarin_bi_fa` jika berfa' dan mabni mahall.
- `maful_bih_hal_...` dan `jumlah_mu'awwal_mashdar` (lihat 3.7).

**La mahalla laha, tambahkan:**
- `jumlah_fiil_syarth` (jumlah fi'il syarth itu sendiri, jazim atau tidak)
- `shilah_harf_mashdari` (setelah `أَنْ`, `مَا`, `لَوْ` mashdariyyah)
- `jawab_nida`, `jumlah_talil`, `jumlah_tafsiriyyah` (nama sudah `mufassirah`, tetapi tambahkan pembeda `أَيْ`/`أَنْ`)
- `jawab_idza_fujaiyyah`, `jawab_lau`, `jawab_laula` (kini diringkas "ghair jazim")
- `jumlah_istiqrar` / `jumlah_mukammilah`: opsional
- `ibtida'iyyah` dan `isti'nafiyyah` dipisah (kini satu entri); `isti'nafiyyah` biasanya diawali `فَ/وَ` isti'naf.

**Tambah elemen ketelitian:**
- Untuk `shilah_maushul`, minta isian **'aid** (dhamir pengembali): "الْعَائِدُ: ضَمِيرٌ مُسْتَتِرٌ" atau "الْهَاءُ". I'rab shilah yang baik selalu menyebut 'aid.
- Untuk `hal`: minta isian **shahibul hal** dan *rabith* (wawu hal / dhamir).
- Untuk `naat`: target (sudah ada `targetText`), tambahkan keterangan "setelah isim nakirah".
- `statusKey: 'tabi'` pada `tabiah_laha_mahall` bukan kunci valid di `STATUS_IRAB`. Aman untuk saat ini, tetapi sebaiknya diberi penanganan eksplisit.

### 3.7 Mashdar mu'awwal **[Nahwu umum]**

Pola `أَنْ + fi'il` / `أَنَّ + isim` / `مَا + fi'il` yang dita'wil mashdar sangat sering dalam teks fiqih (`أَنْ تَصُومُوا خَيْرٌ لَكُمْ`, `وَأَنْ تُصَلِّيَ`). Tidak ada struktur yang mewakilinya. Tambahkan jenis klausul `mashdar_muawwal` dengan peran (fa'il, na'ibul fa'il, maf'ul bih, mubtada', khabar, majrur bi harf, mudhaf ilaih), keluaran:

> وَالْمَصْدَرُ الْمُؤَوَّلُ مِنْ «أَنْ تَصُومُوا» فِي مَحَلِّ رَفْعٍ مُبْتَدَأٌ، وَالتَّقْدِيرُ: صِيَامُكُمْ.

### 3.8 `relationships.js` (ta'alluq): tipe yang kurang **[PDF + Nahwu umum]**

PDF memuat banyak ta'alluq. Frasa **"مُتَعَلِّقٌ بِفِعْلٍ مَحْذُوفٍ تَقْدِيرُهُ: أَبْتَدِئُ"** pada i'rab basmalah **[PDF]** menunjukkan ta'alluq ke **fi'il mahdzuf dengan taqdir yang ditulis eksplisit**. Mesin kini hanya punya:
- `mutaalliq_bil_fiil` dengan target teks, tetapi tidak berlabel *mahdzuf* + taqdir.
- `mustaqarr_*` dengan taqdir `مُسْتَقِرٌّ` yang di-hardcode.

**Tambahan:**
| id | Template |
|---|---|
| `mutaalliq_bi_fiil_mahdzuf` | وَشِبْهُ الْجُمْلَةِ مُتَعَلِّقٌ بِفِعْلٍ مَحْذُوفٍ تَقْدِيرُهُ «{taqdir}» |
| `mutaalliq_bi_mashdar` | مُتَعَلِّقٌ بِالْمَصْدَرِ «{target}» |
| `mutaalliq_bi_isim_jamid_muawwal` | مُتَعَلِّقٌ بِاسْمٍ جَامِدٍ مُؤَوَّلٍ بِمُشْتَقٍّ |
| `mutaalliq_bi_khabar_mahdzuf` | khabar syibhul jumlah, taqdir `كَائِنٌ / مَوْجُودٌ / مُسْتَقِرٌّ` bisa dipilih |
| `mutaalliq_bi_mubtada_mahdzuf` | untuk jar-majrur pada muqaddam |

Jadikan `taqdir` field input, dengan saran otomatis (`أَبْتَدِئُ`, `أَسْتَعِينُ`, `أَقْرَأُ`, `كَائِنٌ`…) berdasarkan konteks.

**Tambah juga:** `mustatir` hanya didukung untuk fi'il. Perluas ke **isim musytaq** (isim fa'il, isim maf'ul, sifat musyabbahah, shighat mubalaghah) dan `mubalaghah`, sebab keduanya juga memiliki dhamir mustatir fa'il/na'ibul fa'il.

### 3.9 `wujuhPresets.js`: tambah preset (Jawaz al-Wajhain) **[Nahwu umum]**

Empat preset kini sudah sah, tetapi teks fiqih memiliki lebih banyak. Usulan:

1. `ma_maushulah_mashdariyyah_nakirah` (مَا)
2. `man_syarthiyyah_maushulah` (مَنْ)
3. `ghair_istitsna_sifat` (غَيْر: istitsna atau sifat)
4. `an_mukhaffafah_mashdariyyah` (أَنْ)
5. `la_nafiyah_lil_jins_aw_laisa`
6. `kana_tammah_naqishah`
7. `idza_syarthiyyah_fujaiyyah`
8. `ihtimal_athaf_ma_ahtimal_isti'naf` (wawu: athaf vs isti'naf vs hal)
9. `ma_kaffah_vs_zaaid`
10. `inna_wa_ma_kaffah`

Tambahkan juga:
- Field `madzhab` / `sumber` per wajh (bashri, kufi, jumhur) dan `tarjih`.
- `engine.js::formatMultiWujuhArab` memakai bullet `•`; sesuaikan format ke gaya kitab (urutan "الْأَوَّلُ … الثَّانِي …" memakai kolon dan titik koma, bukan bullet) bila profil diminta.

---

## 4. Penyesuaian format keluaran terhadap gaya kitab (P2)

### 4.1 Awali dengan nama huruf / kata yang dii'rab **[PDF]**

Pola kitab: **kata + titik dua + i'rab**, dan **huruf disebut namanya**: "الْبَاءُ: حَرْفُ جَرٍّ مَبْنِيٌّ عَلَى الْكَسْرِ"; "الْوَاوُ: حَرْفُ عَطْفٍ"; "الْكَافُ: ضَمِيرٌ…". Output engine untuk huruf tidak memuat nama hurufnya.

**Saran:** tambah token `{kata}` dan `{nama_huruf_ar}` ke seluruh template, plus opsi profil `awali_dengan_kata`. `resolveSegmentedWord` sudah membuat `«segText»:`, jadi lakukan hal yang sama untuk kata tunggal bila profil meminta.

### 4.2 Frasa penutup klausul **[PDF]**

Setelah i'rab fi'il + fa'il + maf'ul, kitab menutup dengan **"وَالْجُمْلَةُ مِنَ الْفِعْلِ وَالْفَاعِلِ … مَقْطُوعَةٌ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ"** **[PDF]**. Ini artinya kitab mengenal istilah **jumlah maqthu'ah** (putus) sebagai label ibtida'iyyah. Tambahkan `maqthu'ah` sebagai sinonim di `JUMLAH_LA_MAHALLA_LAHA` dan sebagai opsi `namaAr` di profil.

### 4.3 Profil gaya tambahan

Selain 3 profil (`lengkap`, `ringkas`, `talil`), tambahkan:
- **`kitab_ringkas_nuqath`**: ala kitab acuan (kata: i'rab, huruf disebut namanya, ditutup klausul).
- **`tarkib_pendek`**: hanya kedudukan + status (untuk kalimat panjang).
- Profil `talil` saat ini memakai `لِأَنَّهُ {kategori_ar}` hanya untuk isim asli. Perluas ke penyebutan *'illat* untuk madhi (sebab bina'), amr, dan mudhari' mabni, sesuai 2.5 dan 2.6.

### 4.4 Duplikasi tabel status mahall **[Baca kode]**

Pada fi'il mudhari' mabni, `status_shighat_ar` di-hardcode `'نَصْبٍ' / 'جَزْمٍ' / 'رَفْعٍ'`, pindahkan ke `STATUS_IRAB` (`mahallAr`) agar tidak ada dua tabel.

---

## 5. Rencana kerja bertahap

### Tahap 1 (1–2 minggu): perbaikan P0
1. Perbaiki `segmenter.js` (2.1) + tes untuk daftar kata di tabel 2.1.
2. Perbaiki `validator.js` (2.2, 2.3) + tes.
3. Perbaiki `profileManager.js` (2.4): pemisahan profil sistem vs kustom + migrasi.
4. Perbaiki sebab bina' mudhari' (2.5), tambahkan sebab bina' madhi/amr (2.6).
5. Bungkus `ERAB_TO_LOGAT_MAP` menjadi fungsi (2.7).

### Tahap 2 (2–4 minggu): model data
1. Atribut bentuk berlapis (3.1) + fungsi penghitung tanda.
2. Tambah kedudukan baru (3.3) dengan data minimal: id, namaAr, namaId, `defaultStatus`, kategori. Tabel tanda tidak berubah.
3. Perluas `SUB_HARF` dan `SUB_ISIM_MABNI` (3.4, 3.5).
4. Tabi' lafzhan/mahallan (3.3).

### Tahap 3 (2–3 minggu): klausul dan hubungan
1. `jumlahRules.js` (3.6) + mashdar mu'awwal (3.7).
2. `relationships.js` (3.8) dengan taqdir input.
3. Preset wujuh baru (3.9).

### Tahap 3b (paralel): wizard
0. **Segera (P0 wizard):** perbaiki ID kedudukan tabi' lewat `resolveKedudukanFromGroup`, opsi bina' per jenis (termasuk sukun), matikan `tabi` bila kedudukan non-tabi' (7.8 a–c). Ketiganya sederhana dan sudah teruji.
1. Perbaiki taksonomi/logat kata bersegmen, default "belum dipilih" (7.1).
1b. Perbaiki deteksi label generik dan `cleanArabicText` pada multi-wujuh (7.11 butir 1–2).
1c. Ubah `ProfileManagerModal` agar tidak menulis per ketikan dan tidak membekukan profil sistem (7.10 butir 1–2).
1d. Skema isian per kedudukan dan klausul bersarang di `JumlahComposerSection` (7.9 butir 1, 4).
2. Perbaiki pemecahan manual dan label wajah (7.1f, 7.2).
3. Aksesibilitas dan penutupan dialog (7.6).

### Tahap 4: format dan uji
1. Token `{kata}`, `{nama_huruf_ar}`, profil baru (4.1–4.3).
2. Golden test (bagian 6).

---

## 6. Strategi uji berbasis kitab acuan

1. **Bersihkan sumber.** Dapatkan teks PDF yang sah (OCR Arab atau berkas sumber). Ekstraksi saat ini tidak layak dipakai sebagai kebenaran.
2. **Ambil sampel berjenjang.** Pilih 30–50 kalimat dari kitab, mewakili: basmalah, hamdalah, rukun Islam/iman, bab wudhu, shalat, zakat, puasa. Untuk tiap kata/klausul, catat i'rab kitab sebagai *expected output*.
3. **Pisahkan dua jenis uji.**
   - *Uji mesin:* `pilihan` → `arabText` (apakah tanda, urutan frasa, dan istilah persis sama dengan kitab).
   - *Uji saran:* `kata` → `suggestSegmentation` / `detectMorphologicalHints` (apakah usulan otomatis tidak salah pada teks berharakat).
4. **Normalisasi perbandingan.** Bandingkan setelah menghapus harakat dan merapikan spasi/tanda baca, lalu bandingkan lagi dengan harakat untuk bagian yang krusial (tanda i'rab).
5. **Tandai perbedaan gaya vs kesalahan.** Perbedaan gaya (mis. "كسرة ظاهرة" vs "الكسرة الظاهرة") dicatat per profil, bukan dianggap bug.
6. **Jalankan di CI.** Tambahkan ke tes otomatis sehingga perubahan `TANDA_IRAB_MATRIX` atau template tidak merusak keluaran yang sudah benar.

---

## 7. Wizard penyusun i'rab (komposer, form, jumlah, profil, wujuh)

**Cakupan tinjauan:** lima komponen. `ErabComposerModal.jsx` (kerangka, state wajah/segmen, penyimpanan, pratinjau) di 7.1–7.7, lalu `ErabWizardForm.jsx` (7.8), `JumlahComposerSection.jsx` (7.9), `ProfileManagerModal.jsx` (7.10), dan `WujuhTabsHeader.jsx` (7.11). Daftar pilihan di `ErabWizardForm` memang difilter menurut `bolehJenis` (kedudukan) dan `untuk` (kategori bentuk), tetapi dengan bug yang dirinci di 7.8.

### 7.1 Bug dan risiko (prioritas tinggi)

**a. Taksonomi dan simbol logat salah untuk kata bersegmen (`handleApply`, baris 201–206) [Baca kode]**
`extractGrammarTaxonomy({ wujuh, activeWajhIndex, pilihan, ...pilihan })` memakai `pilihan` milik wajah, padahal pada wajah bersegmen pilihan sebenarnya ada di `segments[i].pilihan`. Untuk kata bersegmen, `pilihan` kosong atau basi, sehingga `grammar_type / irab_status / irab_role` kosong atau keliru. Hal yang sama berlaku untuk `suggestedLogat` (baris 73–75), yang dihitung dari `currentWajh.pilihan`. **Saran:** tentukan satu *segmen utama* per wajah (mis. yang membawa kedudukan sintaksis kata itu, atau dipilih pengguna) dan hitung taksonomi serta simbol logat dari segmen tersebut.

**b. Data tersimpan ganda dan rawan tidak sinkron (baris 209–217) [Baca kode]**
`dataToSave` menyimpan `wujuh`, `segments`, `taxonomy`, **dan** menaburkan `...pilihan` ke level teratas. Untuk kata bersegmen, `...pilihan` membawa data wajah yang tidak relevan. **Saran:** simpan bentuk kanonik saja (`schemaVersion`, `wujuh[]`, `activeWajhIndex`, `taxonomy`) dan pertahankan pembacaan format lama (flat) hanya di sisi *load*, dengan migrasi sekali jalan. Tambahkan juga `profileId` dan `engineVersion`, supaya teks bisa dibuat ulang saat profil/mesin berubah.

**c. Default `mubtada/rafa/mufrad` menghasilkan i'rab yang tampak benar tetapi salah [Baca kode]**
Jika kata tak punya `erab_data` maupun simbol logat, wizard langsung berisi `mubtada / rafa / mufrad`, dan tombol "Gunakan I'rab Ini" aktif. Pengguna yang tergesa bisa menyimpan i'rab keliru tanpa sadar. **Saran:** mulai dari keadaan *belum dipilih*, nonaktifkan tombol simpan sampai minimal jenis + kedudukan (atau bina') terisi, dan tampilkan kekurangan di dekat tombol.

**c2. `kategori: 'mufrad'` dipaksa walau `jenis` dari logat berupa fi'il (baris 121–126) [Baca kode]**
Saat `suggestion.jenisId = fiil_mudhari_murab`, kategori tetap `mufrad`. Kunci matriks `mufrad_rafa` kebetulan memberi dhammah, tetapi untuk `jazm`/`af'alul khamsah` hasilnya salah. **Saran:** isi kategori awal dari `detectMorphologicalHints(rawArab)` (sudah ada di `validator.js`, tetapi **tidak diimpor** di modal ini), dan pakai kategori default yang sesuai jenis (`shahih_akhir` untuk fi'il). Ini bergantung pada perbaikan false positive di bagian 2.2.

**d. State di-reset bila objek `word` berganti identitas (baris 80–150) [Baca kode]**
`useEffect` bergantung pada `[isOpen, word]`. Jika induk membuat ulang objek `word` pada setiap render (mis. dari `map` atau selector), seluruh isian pengguna terhapus saat itu juga. `suggestion` yang dipakai di dalam efek juga tidak masuk dependensi. **Saran:** bergantung pada `word?.id` (atau kunci stabil) dan `isOpen`; isi `suggestion` dengan `useMemo`.

**e. Banner "Terdeteksi Klitik" memuat false positive segmenter (baris 564–583) [Teruji lewat segmenter]**
Karena `suggestSegmentation` salah memecah `اللَّهُ`, `وَلَدٌ`, `كَتَبَ`, dsb. (bagian 2.1), banner akan muncul pada banyak kata biasa dan tombol "Pecah Otomatis" mengarahkan pengguna ke pemecahan salah. **Saran:** tampilkan banner hanya bila skor keyakinan tinggi; beri tombol "Abaikan untuk kata ini"; sebutkan alasan pemecahan ("prefiks ba' sebelum ال").

**f. Pemecahan manual di tengah kata (`handleStartManualSegmentation`, baris 310–331) [Teruji]**
Kata dipotong di `floor(length/2)` tanpa memperhatikan batas huruf. Hasil hitung: `ضَرَبْتُ` → `ضَرَ` + `بْتُ` (seharusnya `ضَرَبْ` + `تُ`); `كِتَابُهُ` → `كِتَ` + `ابُهُ` (seharusnya `كِتَابُ` + `هُ`). Segmen kedua juga selalu diberi dhamir fa'il. **Saran:** potong berdasarkan *klitik terdekat dari daftar* bila ada; bila tidak, tampilkan editor posisi potong (klik di antara huruf, dengan harakat melekat pada hurufnya); jangan beri `pilihan` default dhamir tanpa konfirmasi.

**g. Salin ke clipboard tanpa penanganan galat (baris 228–232) [Baca kode]**
`navigator.clipboard.writeText` mengembalikan promise yang bisa ditolak (konteks tidak aman, izin ditolak), tanpa `catch`. `setTimeout` juga tidak dibersihkan saat unmount. **Saran:** `try/await/catch` dengan fallback `document.execCommand('copy')` atau pesan galat; bersihkan timer.

### 7.2 Manajemen wajah (wujuh)

- **Label tersimpan tidak konsisten (baris 244, 272–281).** `handleAddWajh` memberi label ordinal hanya untuk wajah ke-2 dan `الْوَجْهُ ${n}` (angka) untuk berikutnya, dan label lama menempel setelah `handleSetPrimaryWajh`/`handleRemoveWajh`. Dampak di tab UI dan ekspor sudah dikurangi oleh deteksi "label generik" di `WujuhTabsHeader` dan `formatMultiWujuhArab`, tetapi deteksi itu sendiri bermasalah (lihat 7.11). **Saran:** jangan simpan label ordinal; hitung dari indeks, dan simpan hanya label kustom di field terpisah.
- **Indeks aktif saat hapus (baris 255–260).** `setActiveWajhIndex(Math.max(0, removeIdx - 1))` memindahkan fokus meski yang dihapus bukan wajah aktif. Pertahankan wajah aktif bila yang dihapus berada setelahnya, atau geser indeksnya bila di sebelumnya.
- **Terapkan preset menimpa semua tanpa konfirmasi (baris 283–291).** Preset juga diterapkan pada kata apa pun, padahal tiap preset punya `kataTarget`/`contohKalimat`. **Saran:** minta konfirmasi bila sudah ada >1 wajah atau ada isian; tampilkan preset yang *cocok* dengan kata dan struktur (mis. kata setelah `إلا`) di urutan atas, sisanya di bagian "Lainnya"; salin `tabi.targetText` dari preset hanya jika target itu ada di `availableTargetWords`.
- **Catatan per wajah** hanya berupa teks bebas. Tambahkan pilihan sumber/madzhab (Bashri/Kufi/jumhur) dan penanda "rajih" (lihat 3.9).

### 7.3 Segmentasi

- Pemecah otomatis hanya menghasilkan **2 segmen**; kata seperti `وَبِكِتَابِهِ` (و + بِـ + كِتَابِ + هِ) tidak bisa dipecah otomatis. Dukung pemecahan berulang (prefiks bertingkat + suffix) hingga 3–4 segmen.
- Tidak ada validasi bahwa gabungan teks segmen **sama dengan** kata asli (tanpa tatwil `ـ`). Tambahkan peringatan bila beda, sebab pengguna bebas mengedit `text` segmen.
- Target tabi'/ta'alluq di `combinedTargetWords` dikenali **dari teks**, dan duplikat dibuang (baris 165). Dua kata sama dalam satu ayat (mis. dua `اللَّهِ`) tidak bisa dibedakan. **Saran:** pakai `tokenId`/indeks token, seperti `startTokenIdx/endTokenIdx` yang sudah ada di data jumlah.
- Segmen pertama diberi `{...pilihan}` wajah (baris 316), padahal wajah mungkin berisi pilihan untuk kata utuh. Mulai dari pilihan kosong bila bukan hasil usulan.

### 7.4 Validasi dan umpan balik

- `validateGrammar` dan `detectMorphologicalHints` **dipakai di `ErabWizardForm`** (peringatan tampil di atas form), bukan di modal. *(Koreksi atas versi sebelumnya yang menyebut validator tak terhubung.)* Namun peringatan hanya terlihat di kolom kiri, dan wajah/segmen lain tidak diperiksa. **Saran:** tampilkan ringkasan peringatan seluruh wajah dan segmen di panel pratinjau, dan minta konfirmasi saat simpan jika ada `warning`.
- Pratinjau hanya menampilkan `indoText` untuk wajah aktif; pada mode gabungan, tampilkan keterangan untuk semua wajah.
- Tambahkan indikator kelengkapan: "kurang: kedudukan, bentuk, tanda…".
- Pratinjau tidak bisa diedit manual. Beri tombol "Sunting manual" yang menandai teks sebagai *dikustomisasi* (tidak ditimpa saat dihitung ulang, dengan peringatan bila pilihan diubah sesudahnya).

### 7.5 Alur kerja dan kegunaan

- **Satu kata saja.** Modal ini hanya untuk tingkat kata. i'rab klausul (`resolveJumlahIrab`) tidak terjangkau. Beri jalan pintas "Lanjut ke i'rab jumlah" dari kata yang merupakan awal/akhir sebuah klausul, atau tampilkan status "kata ini bagian dari jumlah X".
- **Tidak ada *undo/redo*, draf otomatis, atau konfirmasi saat batal.** Menutup dengan "Batal" setelah banyak isian menghapus semuanya. Tambahkan penanda *dirty* dan konfirmasi, serta riwayat perubahan sederhana.
- **Mode cepat.** Untuk kata-kata umum (حرف جر, واو عطف, isim isyarah, dhamir), sediakan *quick pick* satu klik yang mengisi pilihan lengkap. Ini penting karena Safinah penuh dengan pola yang berulang.
- **Salin dari kata serupa.** "Pakai i'rab kata ini di tempat lain" (mis. `الْمُصَلِّي` yang muncul berkali-kali) dengan penyesuaian status.
- **Profil gaya** (baris 472–479) mengubah preferensi **global** (`setActiveProfileId`) saat dipilih di modal. Bila ini tak disengaja, beri tahu pengguna atau jadikan pilihan lokal untuk sesi modal.

### 7.6 Aksesibilitas dan kebersihan kode

- Dialog belum punya **jebakan fokus** (focus trap), penutupan dengan **Esc**, klik latar untuk menutup, dan pengembalian fokus ke pemicu saat ditutup.
- Tombol tutup (ikon `X`, baris 498–504) dan tombol hapus segmen tidak punya `aria-label`; `<select>` profil tidak punya label teks terkait.
- Impor tak terpakai: `ExternalLink`, `HelpCircle`, `ChevronDown`, `ChevronUp`.
- Kelas `active:scale-98` (baris 794) hanya valid pada Tailwind v4; pada v3 perlu `active:scale-[0.98]`. Periksa versi yang dipakai.
- `wujuhResults` dihitung ulang pada setiap render untuk semua wajah. Aman untuk jumlah wajah kecil, tetapi bungkus dengan `useMemo` bila daftar wajah/segmen bertambah.
- Hook `useEffect` berisi 5 cabang yang hampir identik; ekstrak ke fungsi `buildInitialWujuh(word, suggestion)`.

### 7.7 Peningkatan wizard (usulan fitur)

1. **Alur bertahap per jenis kata:** jenis → (sub-jenis/bentuk) → kedudukan → tambahan (mudhaf, mustatir, tabi', ta'alluq). Pilihan dibatasi otomatis oleh `bolehJenis` dan `untuk` yang sudah ada di data.
2. **Kedudukan berkelompok:** pakai `KEDUDUKAN_GROUPS` untuk tabi' (satu pilihan "Na'at" lalu status mengikuti matbu'), dan `resolveKedudukanFromGroup` (sudah ada, tetapi pemanfaatannya di UI belum tampak).
3. **Tampilkan alasan di setiap pilihan** ("Mutsanna → alif sebagai ganti dhammah"), memakai data `alasanId` pada `TANDA_IRAB_MATRIX`.
4. **Pratinjau perbandingan profil:** tampilkan hasil untuk 2–3 profil gaya berdampingan sebelum memilih.
5. **Dukungan atribut bentuk berlapis** (bagian 3.1) dan **dhamir terperinci** (3.5) pada form.
6. **Pintasan papan ketik:** `Ctrl/Cmd+Enter` untuk simpan, `Esc` untuk tutup, tombol angka untuk pindah wajah/segmen.

---

### 7.8 `ErabWizardForm.jsx`: bug dan kelemahan

**a. ID kedudukan tabi' yang dibangun tidak ada di data (baris 116–123) [Teruji]**
Saat status diubah pada kedudukan tabi', kode menyusun `tabi_${status}_${subType}`, yaitu `tabi_rafa_naat`, `tabi_nashab_naat`, `tabi_jar_naat`. Id sebenarnya di `KEDUDUKAN_LIST` adalah `tabi_marfu_naat`, `tabi_manshub_naat`, `tabi_majrur_naat`. Ketiganya saya cek: **tidak ada yang cocok**. Akibatnya, `engine.js` jatuh ke `KEDUDUKAN_LIST[0]`. Contoh hasil uji: masukan `kedudukan: 'tabi_nashab_naat'` untuk `رَجُلًا` menghasilkan **"مُبْتَدَأٌ مَنْصُوبٌ وَعَلَامَةُ نَصْبِهِ…"** (disebut mubtada'), dan `<select>` kedudukan tidak punya opsi yang cocok. **Saran:** pakai `resolveKedudukanFromGroup(groupId, status)` yang sudah ada di `grammaticalData.js`, jangan membangun id dari string.

**b. Opsi bina' tidak memuat sukun (baris 453, 741) [Teruji]**
`HARAKAT_BINA.slice(0, 4)` hanya memberi `fath, fath_muqaddar, dhamm, kasr`. **`sukun` (indeks 4) tidak tersedia** untuk isim mabni dan huruf, padahal sukun adalah bina' paling umum (`مِنْ، عَنْ، قَدْ، لَمْ، هَلْ`, dhamir `هُمْ، نَا`). Lebih parah, default huruf adalah `bina: 'sukun'` (baris 78), sehingga `<select>` berisi nilai yang tidak punya opsi dan **menampilkan "Fathah" sementara state-nya sukun**. Pengguna melihat satu nilai, mesin memakai nilai lain. Opsi `fath_muqaddar` juga tidak masuk akal untuk huruf. **Saran:** definisikan opsi bina' per jenis di data (`BINA_BY_JENIS`), bukan `slice`.

**c. Tabi' basi menimpa kedudukan baru (baris 99–114, 192) [Teruji]**
Memilih kedudukan tabi' mengaktifkan `tabi.ada = true`, tetapi memilih kedudukan lain **tidak mematikannya**. `engine.js` mengganti nama kedudukan setiap kali `tabi.ada && targetText` terpenuhi. Hasil uji: `kedudukan: 'mubtada'` + sisa `tabi` menghasilkan **"نَعْتٌ لِـ«زَيْدٌ» مَرْفُوعٌ…"**, padahal pengguna sudah memilih mubtada'. **Saran:** matikan `tabi` saat kedudukan non-tabi' dipilih, dan di engine hanya timpa nama kedudukan bila `kedudukan` memang berawalan `tabi_`.

**d. `tabi.tipe` dan `kedudukan` dua sumber kebenaran (baris 957, 992–997) [Baca kode]**
Dropdown "Jenis Tabi'" mengubah `tabi.tipe` tanpa mengubah `kedudukan`. Chip "Pilih cepat matbu'" menyalin `status` dari kata target tanpa menyesuaikan `kedudukan`. Hasilnya `kedudukan: tabi_marfu_naat` bersama `status: nashab`. **Saran:** satu sumber saja, yaitu `kedudukan` (lewat `KEDUDUKAN_GROUPS`), dan turunkan `tabi.tipe` darinya.

**e. Kata target default diambil dari kata pertama (baris 111, 164, 939, 1042) [Baca kode]**
`availableTargetWords[0]?.text` dipakai diam-diam sebagai matbu'/target ta'alluq. Kata pertama dalam kalimat jarang benar. Pilih berdasarkan kecocokan (matbu' = kata sebelumnya yang cocok jenis dan status; target ta'alluq = fi'il/isim musytaq terdekat) atau biarkan kosong dan wajibkan pilihan.

**f. Status mahall tidak bisa dipilih untuk fi'il mudhari' mabni (baris 636–676) [Baca kode]**
Kasus E hanya menawarkan sebab bina'. Tidak ada kontrol status, padahal `resolveIrab` memakai `status` untuk "فِي مَحَلِّ رَفْعٍ/نَصْبٍ/جَزْمٍ". Default `rafa` dari `DEFAULTS_BY_JENIS` tidak bisa diubah, sehingga `لَمْ يَكْتُبْنَ` (mahall jazm) tak bisa dibuat. Tambahkan tombol status, plus amil seperti di kasus D.

**g. Terapkan saran logat tidak menyetel sisa pilihan (baris 146–169) [Baca kode]**
`handleApplySuggestion` hanya menimpa `jenis/kedudukan/status`. Jika jenis berpindah ke `isim_mabni` atau `harf`, `subJenis` dan `bina` tidak disetel. Mesin memakai default (`dhamir_muttashil`, `fath`) yang tidak terlihat konsisten di form. **Saran:** mulai dari `DEFAULTS_BY_JENIS[jenis]`, lalu timpakan hasil saran.

**h. Ganti jenis menghapus semua isian (baris 86–93) [Baca kode]**
`handleJenisChange` mengganti seluruh `pilihan` dengan default. `isMudhaf`, `mustatir`, `amilMudhari`, dan kedudukan terpilih hilang tanpa peringatan. Pertahankan bidang yang berlaku lintas jenis atau beri konfirmasi.

**i. Ta'alluq bisa terpasang dobel (baris 186–189) [Baca kode]**
`canHaveTaalluq` benar untuk huruf jar **dan** untuk isim majrur-nya. Pada kata bersegmen (`بِالْقَلَمِ` → `بِـ` + `الْقَلَمِ`) kedua segmen menawarkan ta'alluq, dan `engine.js` menambahkan kalimat ta'alluq per segmen. Hasilnya bisa ganda. Tentukan satu pemilik, sebaiknya segmen majrur atau satuan "jar-majrur".

**j. Preset target ta'alluq tidak sesuai kitab (baris 1104) [PDF + Baca kode]**
Chip `مَحْذُوفٍ` dan `الْفِعْلِ` menghasilkan "مُتَعَلِّقٌ بِالْفِعْلِ «مَحْذُوفٍ»", bukan pola kitab "مُتَعَلِّقٌ بِفِعْلٍ مَحْذُوفٍ تَقْدِيرُهُ: أَبْتَدِئُ" **[PDF]**. Ini menguatkan usulan 3.8 (tipe `mutaalliq_bi_fiil_mahdzuf` dengan isian taqdir).

**k. Daftar amil terbatas dan salah kelompok (baris 603–606) [Nahwu umum]**
- Nashab: `لَامُ التَّعْلِيلِ` dan `حَتَّى` bukan penashab langsung (nashab-nya oleh `أَنْ` mudhmarah). Tambahkan `لَامُ الْجُحُودِ`, `فَاءُ السَّبَبِيَّةِ`, `وَاوُ الْمَعِيَّةِ`, `أَوْ`, dengan keterangan "بِأَنْ مُضْمَرَةٍ".
- Jazm: belum ada **adat syarat jazim** (`مَنْ، مَا، مَهْمَا، مَتَى، أَيْنَمَا…`), dan belum ada pemisahan fi'il syarat / jawab syarat.
- Pindahkan daftar ini ke data (`grammaticalData.js`), bukan ditulis di JSX.
- Field `sababMudhari` (token `{sabab_mudhari}` di template) **tidak punya kontrol di UI**.

**l. Dhamir fa'il bariz tidak punya jalur (kasus fi'il, baris 779–916) [Baca kode]**
Hanya dhamir **mustatir** yang tersedia. Untuk `يَكْتُبُونَ / كَتَبُوا / اكْتُبِي`, fa'il adalah dhamir **bariz** (waw/alif/ya'/nun/ta') yang harus lewat segmentasi. Tambahkan petunjuk di wizard ("fa'il bariz? pecah segmen") dan peringatan di validator bila `mustatir.ada` dipadukan dengan `afalul_khamsah` atau `fiil_mudhari_mabni` bernun niswah.

**m. Kelemahan struktur kode dan aksesibilitas [Baca kode]**
- Komponen 1.130 baris dengan blok serupa berulang (tombol status 3 kali, tombol bina' 2 kali, gaya `<select>` belasan kali). Pecah per jenis kata (`IsimMurabForm`, `FiilMudhariForm`, …) dan ambil opsi dari data.
- `DEFAULTS_BY_JENIS` dibuat ulang tiap render; pindahkan ke modul.
- `<label>` tidak terkait dengan kontrolnya (tanpa `htmlFor`/`id`); tombol pilihan tidak punya `aria-pressed`; keadaan terpilih hanya dibedakan warna.
- Kelas `py-0.2` (baris 217) bukan kelas Tailwind yang valid dan tidak berpengaruh.
- Tombol bergaya "chip" memakai `key={index}`; pakai teks atau id.

### 7.9 `JumlahComposerSection.jsx` [Baca kode]

Komponen ini berdiri sendiri (menerima `tokens` kalimat dan `jumlahList`), tidak terhubung ke modal kata.

1. **Tidak bisa bersarang.** `jumlahList` datar, tanpa `parentId`. Klausul di dalam klausul (shilah di dalam khabar jumlah, hal di dalam jumlah syarat) tak bisa dinyatakan, padahal i'rab jumlah lazimnya berjenjang. Tambah `parentId` dan tampilkan sebagai pohon; validasi rentang token agar tidak berpotongan.
2. **Rentang token memakai indeks.** `startTokenIdx/endTokenIdx` jadi basi bila token ditambah/dihapus. Pakai id token. `useState` awal juga menghitung `endTokenIdx` dari `tokens` saat mount; bila `tokens` datang belakangan, nilainya tidak ikut.
3. **Interaksi rentang kurang luwes.** Klik di dalam rentang selalu mengecilkan ke satu token; tidak ada cara menyusutkan salah satu ujung. Dukung klik-geser atau Shift+klik.
4. **Isian tambahan hanya untuk na'at.** `targetText` hanya muncul untuk `kedudukanId.startsWith('naat')`. Kedudukan lain butuh isian khusus: hal (**shahibul hal** + rabith), shilah (**'aid**), jawab syarat (**adat syarat**), ma'thufah (**matbu'**). Buat skema per kedudukan: `fields: ['target' | 'aid' | 'adat' | 'shahibul_hal']`, dan sisipkan ke template.
5. **Dua representasi untuk syibhul jumlah.** Syibhul jumlah bisa dii'rab di tingkat kata (`TAALLUQ_TYPES`, `mustaqarr_khabar`, dst.) dan di sini (`tipeStruktur: 'syibh_jumlah'`). Keduanya bisa saling bertentangan. Pilih satu sumber (simpul klausul dengan ta'alluq).
6. **Tidak ada usulan otomatis.** Token sudah membawa i'rab tingkat kata. Dari situ jenis struktur bisa disarankan (fi'il di awal → fi'liyyah, isim → ismiyyah, jar/zharf → syibh), dan kedudukan dari kata sebelumnya (setelah isim maushul → shilah; setelah `قَالَ` → maqul al-qaul; setelah isim nakirah → na'at).
7. **Hanya hapus, tidak bisa edit/urut.** Item tersimpan tak dapat diubah. Tambah edit, duplikat, dan urutkan sesuai posisi token.
8. **Dua sumber untuk hasil.** Item menyimpan `hasilAr/hasilId` (snapshot) sementara daftar menampilkan hasil hitung ulang dengan profil aktif. Setelah ganti profil, data tersimpan dan tampilan berbeda. Simpan masukan saja plus `profileId`, hitung ulang saat tampil.
9. **Validasi minim.** Klausul tersimpan walau `customText` kosong; tidak ada deteksi duplikat; pratinjau tidak menampilkan `indoText`.
10. **Kebersihan.** Impor tak terpakai: `Copy`, `ChevronRight`, `Layers`. Objek draf awal ditulis dua kali; ekstrak ke `makeInitialDraft(tokens)`.

### 7.10 `ProfileManagerModal.jsx`

1. **Tulis ke `localStorage` pada setiap ketikan (baris 413–418) [Baca kode].** `onChange` memanggil `handleSaveTemplateChange` → `updateErabProfile` → `saveErabProfiles` lalu `getErabProfiles()` dan `setProfiles`. Untuk teks Arab dengan IME ini boros dan bisa mengganggu komposisi huruf. Gunakan draf lokal dengan tombol "Simpan" atau debounce.
2. **Membekukan profil sistem ke storage [Baca kode].** `addErabProfile` (dipanggil saat "Buat Baru" dan "Duplikat") menyimpan **seluruh** daftar profil, termasuk profil sistem, ke `localStorage`. Ini memicu bug 2.4: sejak pertama kali pengguna membuat profil kustom, template sistemnya tidak lagi ikut pembaruan kode. Perbaikan 2.4 (hanya simpan profil kustom) harus mencakup alur ini.
3. **Hapus profil mengaktifkan profil lain (baris 106–117) [Baca kode].** Setelah hapus, kode selalu memilih `refreshed[0]` dan memanggil `handleSelectActive`, jadi menghapus profil yang **tidak aktif** pun mengubah profil aktif. `deleteErabProfile` sudah menangani kasus profil aktif. Hanya ubah seleksi di panel; beri tahu komponen induk bila daftar berubah (kini hanya lewat `onProfileChange`).
4. **Panduan variabel tidak lengkap dan tidak divalidasi (baris 169–179).** Hanya 9 token terdaftar, padahal engine menyediakan lebih: `{kedudukan_id}`, `{status_id}`, `{kategori_ar}`, `{sebab_muqaddarah_ar}`, `{pengganti_frasa}`, `{sabab_mudhari}`, `{sabab_bina_mudhari}`, `{status_shighat_ar}`, `{status_murni_ar}`, `{amil_ar}`, `{fathah_taqdir}`, `{kata}`. Tampilkan token sah **per kunci template**, tandai token tak dikenal saat mengetik (selaras dengan saran validasi di 2.4).
5. **Tidak ada pratinjau template.** Tambahkan pratinjau hidup per kunci memakai masukan contoh lewat `resolveIrab`, plus tombol "pulihkan template ini ke bawaan" per kunci.
6. **Metadata tidak bisa diedit.** Nama dan deskripsi profil kustom tidak dapat diubah setelah dibuat; nama tidak diperiksa keunikannya.
7. **Tidak ada ekspor/impor.** Profil hanya di `localStorage` satu peramban. Tambahkan ekspor/impor JSON dan, bila ada akun, sinkronisasi (lihat versi skema di 2.4).
8. **Aksesibilitas.** Kartu profil adalah `div` dengan `onClick` (tidak dapat diakses papan ketik); tombol ikon tanpa `aria-label` (tutup, bantuan); tidak ada Esc/focus trap. Karena modal ini tumpang di dalam modal komposer dengan `z-50` yang sama, urutan tumpuknya hanya bergantung pada urutan DOM.
9. **Impor tak terpakai:** `BookOpen`, `saveErabProfiles`.

### 7.11 `WujuhTabsHeader.jsx`

1. **Label preset yang bermakna hilang [Teruji].** Deteksi "label generik" memakai `/^الْوَجْهُ\s/`. Label preset seperti `الْوَجْهُ الْأَوَّلُ (الْبَدَلِيَّةُ)` **cocok** dengan pola itu, jadi tab menampilkan "Wajah Utama" saja. `formatMultiWujuhArab` memakai pola yang sama. Hasil uji: wajah pertama keluar sebagai "الْوَجْهُ الْأَوَّلُ (عَلَى لُغَةِ تَمِيمٍ)" (dari catatan), sedangkan **"(الْبَدَلِيَّةُ)" hilang**, dan label kedua `(الِاسْتِثْنَاءُ)` ikut hilang. Pola juga sensitif terhadap urutan harakat. **Saran:** anggap label generik hanya bila cocok persis dengan ordinal baku (setelah menghapus harakat), atau simpan field `labelKustom` terpisah.
2. **`cleanArabicText` meratakan baris baru [Teruji].** `formatMultiWujuhArab` menyusun daftar dengan `\n`, lalu membungkusnya dengan `cleanArabicText` yang mengganti `\s+` menjadi satu spasi. Hasil uji: **semua wajah menyatu di satu baris** ("… وَجْهَانِ: • الْوَجْهُ الْأَوَّلُ … • الْوَجْهُ الثَّانِي …"), dan `whitespace-pre-line` di pratinjau tidak berguna. **Saran:** ratakan spasi per baris, bukan lintas baris (`replace(/[ \t]+/g, ' ')`).
3. **Daftar preset tanpa pencarian/penyaringan.** Semua preset ditampilkan sekaligus. Dengan penambahan preset (3.9), tambahkan pencarian, dan urutkan yang cocok dengan kata terpilih lebih dulu.
4. **Catatan khilaf hanya satu kolom teks bebas** dan terpotong di tab (`max-w-[90px]`). Ganti dengan isian terstruktur: madzhab (Bashri/Kufi/jumhur), sumber, dan penanda rajih/marjuh.
5. **Urutan hanya bisa diubah ke posisi utama.** Tidak ada geser antar-wajah selain "Jadikan Wajah Utama". Dukung geser atau tombol naik/turun.
6. **Hapus tanpa konfirmasi** dan tanpa indikator peringatan nahwu per wajah (mis. titik kuning di tab bila wajah itu punya peringatan).
7. **Aksesibilitas.** Deretan tab tidak memakai `role="tablist"/"tab"`, `aria-selected`, atau navigasi panah; tombol ikon hanya `title`. Impor tak terpakai: `BookOpen`, `HelpCircle`.

## 8. Lampiran: ringkasan temuan per berkas

| Berkas | Temuan utama |
|---|---|
| `engine.js` | Sebab bina' mudhari' default keliru (2.5); madhi/amr tanpa sebab (2.6); `fathah_taqdir` kode mati; mustatir hanya untuk fi'il (3.8); ta'alluq mahdzuf tanpa taqdir (3.8); tidak ada nama huruf (4.1) |
| `grammaticalData.js` | `kategori` tunggal (3.1); kedudukan kurang (3.3); `SUB_HARF` dan `SUB_ISIM_MABNI` kurang (3.4, 3.5); belum ada aturan mamnu' + `ال`/mudhaf |
| `jumlahRules.js` | Jenis klausul kurang (3.6); tiada mashdar mu'awwal (3.7); tidak ada isian 'aid / shahibul hal |
| `relationships.js` | Tipe ta'alluq kurang, taqdir di-hardcode (3.8) |
| `wujuhPresets.js` | Hanya 4 preset (3.9); belum ada sumber/madzhab per wajh |
| `defaultProfiles.js` | Perlu profil gaya kitab (4.3); `talil` tidak konsisten antar jenis kata |
| `profileManager.js` | Profil sistem tersimpan tidak ikut pembaruan; reset menghapus kustom; token tak dikenal diam-diam kosong (2.4) |
| `segmenter.js` | Pemecahan keliru massal pada teks berharakat (2.1) |
| `validator.js` | False positive deteksi morfologi (2.2); validasi sempit (2.3) |
| `logatMapping.js` | Peta statis dibuat saat import (2.7) |
| `ErabComposerModal.jsx` | Taksonomi/logat salah untuk kata bersegmen; default `mubtada` tanpa konfirmasi; pemecahan manual di tengah kata; preset menimpa tanpa konfirmasi; aksesibilitas (7.1–7.7) |
| `ErabWizardForm.jsx` | ID tabi' salah bentuk (teruji); opsi bina' tanpa sukun (teruji); tabi' basi menimpa kedudukan (teruji); status mahall mudhari' mabni tak bisa dipilih; kata target default asal; ta'alluq ganda; amil tak lengkap (7.8) |
| `JumlahComposerSection.jsx` | Klausul tak bersarang; indeks token rapuh; isian khusus per kedudukan belum ada; dua representasi syibhul jumlah; tak bisa edit (7.9) |
| `ProfileManagerModal.jsx` | Tulis storage tiap ketikan; membekukan profil sistem; hapus mengaktifkan profil lain; panduan token tak lengkap; tanpa pratinjau/ekspor (7.10) |
| `WujuhTabsHeader.jsx` | Label preset hilang (teruji); baris wajah gabungan diratakan (teruji); catatan khilaf tak terstruktur (7.11) |

---

*Dokumen ini disusun dengan membaca seluruh berkas kode dan komponen UI yang diterima, serta menjalankan uji langsung pada `segmenter.js`, `validator.js`, `engine.js`, dan `grammaticalData.js`. Rujukan ke PDF bersifat sampel yang bisa direkonstruksi dari teks ekstraksi yang rusak; verifikasi nomor halaman sebelum dijadikan data.*