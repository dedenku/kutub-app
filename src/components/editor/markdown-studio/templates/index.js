export const MARKDOWN_TEMPLATES = [
    {
        id: 'biografi',
        name: 'Biografi & Sanad Pengarang',
        icon: '📖',
        scope: ['syarah', 'general'],
        content: `# Biografi & Sanad Kitab

## Profil Pengarang
**Syaikh Al-Alim Al-Allamah Ahmad bin Husain bin Ahmad Al-Ashfahani** (wafat 593 H), yang lebih masyhur dengan sebutan **Al-Qadhi Abu Syuja'**.

> قَالَ الْقَاضِي أَبُو شُجَاعٍ رَحِمَهُ اللهُ تَعَالَى:
> "سَأَلَنِي بَعْضُ الْأَصْدِقَاءِ حَفِظَهُمُ اللهُ تَعَالَى أَنْ أَعْمَلَ مُخْتَصَرًا فِي الْفِقْهِ عَلَى مَذْهَبِ الْإِمَامِ الشَّافِعِيِّ"

### Latar Belakang Penulisan
Kitab ini disusun atas permohonan murid-murid dan sahabat beliau agar dibuatkan sebuah ringkasan fiqih madzhab Syafi'i yang sangat ringkas, mudah dihafal, dan sistematis dalam pembagian cabang hukumnya.

---

### Silsilah Sanad Keilmuan
1. **Abu Syuja' Ahmad bin Al-Husain**
2. *Para Masyayikh & Ulama Syafi'iyyah*
3. Hingga bersambung kepada **Al-Imam Muhammad bin Idris Asy-Syafi'i** (150 - 204 H)
`
    },
    {
        id: 'syarah',
        name: 'Syarah & Uraian Makna Fiqih',
        icon: '📝',
        scope: ['syarah', 'general'],
        content: `# Syarah & Penjelasan Bab

## Uraian Makna Global
Dalam pasal ini, mushannif menerangkan tentang fardhu-fardhu dan rukun pokok yang harus dipenuhi dalam ibadah bersuci (wudhu).

> فُرُوْضُ الْوُضُوْءِ سِتَّةُ أَشْيَاءَ: النِّيَّةُ عِنْدَ غَسْلِ الْوَجْهِ، وَغَسْلُ الْوَجْهِ...

### Faedah & Rincian Hukum
- **Niat (النِّيَّةُ)**: Bertempat di dalam hati (*mahalluha al-qalb*). Wajib berbarengan (*muqaranah*) dengan awal basuhan bagian wajah.
- **Membasuh Wajah**: Batas panjang dari tempat tumbuhnya rambut kepala hingga bawah dagu; batas lebar antara kedua anak telinga.

> 💡 **Catatan Kaidah Fiqih:**
> Niat membedakan antara rutinitas kebiasaan (*'adah*) dengan ibadah (*'ibadah*), serta membedakan derajat ibadah satu dengan lainnya.
`
    },
    {
        id: 'terjemah_fasal',
        name: 'Terjemah Naratif & Fasal',
        icon: '📖',
        scope: ['translation', 'general'],
        content: `## Terjemahan Fasal: Bersuci dan Macam-macam Air

Air yang dapat digunakan untuk bersuci ada **tujuh macam**:
1. Air hujan (langit)
2. Air laut
3. Air sungai
4. Air sumur
5. Air mata air
6. Air salju (es)
7. Air embun

---

### Pembagian Air Berdasarkan Hukumnya
Kemudian air-air tersebut terbagi menjadi **empat bagian**:
* **Suci dan Menyucikan**: Air mutlak yang tidak makruh digunakan.
* **Suci, Menyucikan, tetapi Makruh**: Yaitu air *musyammas* (air yang terkena terik matahari dalam bejana logam).
* **Suci tetapi Tidak Menyucikan**: Yaitu air *musta'mal* (telah dipakai bersuci) dan air yang tercampur benda suci lainnya.
* **Air Najis / Mutanajjis**: Air yang terkena najis dan kurang dari dua qullah, atau mencapai dua qullah namun berubah warna/rasa/baunya.
`
    },
    {
        id: 'terjemah_faidah',
        name: 'Terjemah + Faidah & Dalil',
        icon: '💡',
        scope: ['translation', 'syarah', 'general'],
        content: `## Terjemahan Bab: Rukun-rukun Shalat

Rukun shalat terdiri dari **18 (delapan belas) perkara**:
1. **Niat** di dalam hati berbarengan dengan takbiratul ihram.
2. **Berdiri bagi yang mampu** dalam shalat fardhu.
3. **Takbiratul Ihram** (*Allahu Akbar*).
4. **Membaca Surah Al-Fatihah** beserta basmalahnya.
5. **Ruku'** dengan tuma'ninah.
6. **I'tidal** dengan tuma'ninah.
7. **Sujud dua kali** dengan tuma'ninah pada tiap sujud.

> 💡 **Faidah Hukum & Kaidah:**
> *Tuma'ninah* adalah diamnya seluruh anggota badan setelah bergerak dalam rentang waktu sekurang-kurangnya selama membaca *"Subhanallah"*.

---

### Tabel Perbandingan Rukun Fi'li & Qouli
| Jenis Rukun | Contoh Rukun | Konsekuensi Lupa |
| :--- | :--- | :--- |
| **Rukun Qouli** (Ucapan) | Takbir, Al-Fatihah, Tasyahhud Akhir | Harus dibaca hingga terdengar diri sendiri |
| **Rukun Fi'li** (Gerakan) | Ruku', I'tidal, Sujud, Duduk | Wajib dilakukan dengan tuma'ninah |
`
    },
    {
        id: 'matriks',
        name: 'Matriks / Tabel Komparasi',
        icon: '📊',
        scope: ['syarah', 'translation', 'general'],
        content: `# Matriks Perbandingan & Ketentuan Hukum

Berikut adalah tabel ikhtisar perbandingan syarat, rukun, dan pembatal:

| No | Perkara | Kedudukan | Dalil / Dasar Hukum |
| :--- | :--- | :--- | :--- |
| **1** | Niat saat basuh wajah | Rukun Pokok | Hadits *"Innamal a'malu bin-niyyat"* |
| **2** | Membasuh seluruh wajah | Rukun | QS. Al-Maidah ayat 6 |
| **3** | Membasuh tangan s/d siku | Rukun | QS. Al-Maidah ayat 6 |
| **4** | Mengusap sebagian kepala | Rukun | QS. Al-Maidah ayat 6 |
| **5** | Membasuh kaki s/d mata kaki | Rukun | QS. Al-Maidah ayat 6 |
| **6** | Tertib (*At-Tartib*) | Rukun | Sunnah Fi'liyyah Nabi SAW |

---

> 💡 **Rumus Menghafal:**
> *"Niat basuh muka, tangan, kepala, kaki, serta tertibnya."*
`
    }
];
