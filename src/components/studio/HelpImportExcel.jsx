import React, { useState } from 'react';
import * as XLSX from 'xlsx';

const HelpImportExcel = ({ isOpen, onClose }) => {
    const [activeTab, setActiveTab] = useState('info');

    if (!isOpen) return null;

    const handleDownloadSample = () => {
        try {
            // 1. Sheet Info
            const infoData = [
                ["Kunci", "Nilai"],
                ["Judul Latin", "Contoh Bab Thaharah"],
                ["Judul Arab", "كِتَابُ الطَّهَارَةِ"],
                ["Terjemahan Lengkap", "Ini adalah terjemahan utuh untuk contoh bab Thaharah..."],
                ["Referensi", "Kitab Matan Al-Ghayah wa At-Taqrib"]
            ];
            const infoSheet = XLSX.utils.aoa_to_sheet(infoData);

            // 2. Sheet Materi (Urutan Baru: berharakat | terjemahan | simbol_logat | pegon | irab | tasykil_options | kamus | pegon_su | pegon_jv)
            const materiData = [
                ["berharakat", "terjemahan", "simbol_logat", "pegon", "irab", "tasykil_options", "kamus", "pegon_su", "pegon_jv"],
                ["=== كِتَابُ الطَّهَارَةِ ===", "", "", "", "", "", "", "", ""],
                ["", "", "", "", "", "", "", "", ""],
                ["الْعِلْمُ", "Ilmu itu", "utawi:top-right", "اِڠْ دَالَمْ", "Mubtada Marfu", "الْعَلَمُ,الْعِلْمَ", "الْعِلْمُ : Pengetahuan", "سَيَانَا", "قَالَا"],
                ["نُورٌ", "Cahaya", "iku:top-left", "", "Khobar Marfu", "نُورًا,نُورٍ", "نُورٌ : Cahaya yang menerangi", "", ""],
                ["عَلَى أُمُورِ", "atas segala urusan", "", "أتاس || أوروسان", "Jar Majrur", "", "عَلَى : atas", "", ""]
            ];
            const materiSheet = XLSX.utils.aoa_to_sheet(materiData);

            // 3. Sheet Kuis
            const kuisData = [
                ["question", "context", "option1", "option2", "option3", "option4", "correct_answer", "explanation"],
                ["Apakah kedudukan tata bahasa dari kata الْعِلْمُ?", "الْعِلْمُ نُورٌ", "Mubtada'", "Khobar", "Fa'il", "Maf'ul Bih", 0, "Kata الْعِلْمُ berada di awal kalimat sebagai Mubtada' marfu'."],
                ["Apa arti dari kata نُورٌ?", "نُورٌ", "Gelap", "Cahaya", "Air", "Batu", 1, "Kata نُورٌ berarti cahaya."]
            ];
            const kuisSheet = XLSX.utils.aoa_to_sheet(kuisData);

            // Create Workbook
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, infoSheet, "Info");
            XLSX.utils.book_append_sheet(wb, materiSheet, "Materi");
            XLSX.utils.book_append_sheet(wb, kuisSheet, "Kuis");

            // Write and Download
            XLSX.writeFile(wb, "Sorogan_Contoh_Impor_Format_Baru.xlsx");
        } catch (error) {
            console.error("Gagal mengunduh contoh file Excel:", error);
            alert("Terjadi kesalahan saat mengunduh contoh file Excel.");
        }
    };

    const tabs = [
        { id: 'info', label: 'Sheet 1: Info' },
        { id: 'materi', label: 'Sheet 2: Materi' },
        { id: 'kuis', label: 'Sheet 3: Kuis' },
    ];

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
                {/* Header */}
                <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900/50">
                    <div className="flex items-center gap-2">
                        <span className="text-xl">📊</span>
                        <h3 className="font-bold text-lg text-gray-800 dark:text-white">Panduan Format Import XLSX Excel</h3>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 font-bold text-xl px-2"
                    >
                        &times;
                    </button>
                </div>

                {/* Navigation Tabs */}
                <div className="flex border-b dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/20 px-4 pt-2">
                    <button
                        onClick={() => setActiveTab('info')}
                        className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors ${activeTab === 'info'
                            ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'
                            }`}
                    >
                        📄 Sheet 1: Info (Metadata)
                    </button>
                    <button
                        onClick={() => setActiveTab('materi')}
                        className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors ${activeTab === 'materi'
                            ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'
                            }`}
                    >
                        📖 Sheet 2: Materi
                    </button>
                    <button
                        onClick={() => setActiveTab('kuis')}
                        className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors ${activeTab === 'kuis'
                            ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'
                            }`}
                    >
                        ❓ Sheet 3: Kuis
                    </button>
                </div>

                {/* Content Area */}
                <div className="p-6 overflow-y-auto flex-1 text-left">
                    {activeTab === 'info' && (
                        <div className="space-y-4">
                            <h4 className="font-bold text-lg text-gray-800 dark:text-white">📄 Sheet 1: "Info" (Metadata Pelajaran)</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-300">
                                Sheet ini berisi informasi dasar tentang pelajaran. Gunakan format dua kolom (Kolom A: Kunci, Kolom B: Nilai).
                            </p>
                            <div className="overflow-x-auto border rounded-lg">
                                <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                                        <tr>
                                            <th className="px-4 py-2">Kolom A (Kunci)</th>
                                            <th className="px-4 py-2">Kolom B (Nilai Contoh)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr className="border-b dark:border-gray-700"><td className="px-4 py-2 font-bold">Judul Latin</td><td className="px-4 py-2">Contoh Bab Thaharah</td></tr>
                                        <tr className="border-b dark:border-gray-700"><td className="px-4 py-2 font-bold">Judul Arab</td><td className="px-4 py-2 font-arabic text-base">كِتَابُ الطَّهَارَةِ</td></tr>
                                        <tr className="border-b dark:border-gray-700"><td className="px-4 py-2 font-bold">Terjemahan Lengkap</td><td className="px-4 py-2">Terjemahan lengkap paragraf...</td></tr>
                                        <tr><td className="px-4 py-2 font-bold">Referensi / Sumber</td><td className="px-4 py-2">Kitab Matan Al-Ghayah wa At-Taqrib</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'materi' && (
                        <div className="space-y-4">
                            <h4 className="font-bold text-lg text-gray-800 dark:text-white">📖 Sheet 2: "Materi" (Teks Per-Kata & Interaksi)</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-300">
                                Setiap <strong>baris</strong> di Excel mewakili <strong>satu kata</strong>. Sistem membaca baris kosong untuk pemisah baris dan paragraf.
                            </p>
                            <div className="overflow-x-auto border rounded-lg">
                                <table className="w-full text-xs text-left text-gray-500 dark:text-gray-400">
                                    <thead className="text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                                        <tr>
                                            <th className="px-3 py-2">A: berharakat</th>
                                            <th className="px-3 py-2">B: terjemahan</th>
                                            <th className="px-3 py-2 bg-yellow-50 dark:bg-yellow-900/20">C: simbol_logat</th>
                                            <th className="px-3 py-2 bg-orange-50 dark:bg-orange-900/20">D: pegon (ID)</th>
                                            <th className="px-3 py-2">E: irab</th>
                                            <th className="px-3 py-2 bg-blue-50 dark:bg-blue-900/20">F: tasykil_options</th>
                                            <th className="px-3 py-2 bg-green-50 dark:bg-green-900/20">G: kamus</th>
                                            <th className="px-3 py-2 bg-purple-50 dark:bg-purple-900/20">H: pegon_su</th>
                                            <th className="px-3 py-2 bg-indigo-50 dark:bg-indigo-900/20">I: pegon_jv</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr className="bg-white border-b dark:bg-gray-800 dark:border-gray-700">
                                            <td className="px-3 py-2 font-arabic text-base text-gray-900 dark:text-white">=== كِتَابُ الطَّهَارَةِ ===</td>
                                            <td className="px-3 py-2 text-gray-400 italic">(Judul berdekorasi)</td>
                                            <td className="px-3 py-2"></td>
                                            <td className="px-3 py-2"></td>
                                            <td className="px-3 py-2"></td>
                                            <td className="px-3 py-2"></td>
                                            <td className="px-3 py-2"></td>
                                            <td className="px-3 py-2"></td>
                                            <td className="px-3 py-2"></td>
                                        </tr>
                                        <tr className="bg-white border-b dark:bg-gray-800 dark:border-gray-700">
                                            <td className="px-3 py-2 font-arabic text-base text-gray-900 dark:text-white">الْعِلْمُ</td>
                                            <td className="px-3 py-2">Ilmu itu</td>
                                            <td className="px-3 py-2 font-mono text-xs">utawi:top-right</td>
                                            <td className="px-3 py-2 font-arabic text-sm text-orange-600">اِڠْ دَالَمْ</td>
                                            <td className="px-3 py-2 italic">Mubtada Marfu</td>
                                            <td className="px-3 py-2 font-arabic text-xs">الْعَلَمُ,الْعِلْمَ</td>
                                            <td className="px-3 py-2 text-xs">الْعِلْمُ : Pengetahuan</td>
                                            <td className="px-3 py-2 font-arabic text-sm text-purple-600">سَيَانَا</td>
                                            <td className="px-3 py-2 font-arabic text-sm text-indigo-600">قَالَا</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                            <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg text-xs space-y-1.5 border border-yellow-200 dark:border-yellow-800">
                                <p><strong>📌 Format Judul Bab:</strong> Gunakan `=== Teks ===` untuk Judul Berdekorasi (ornamen ◆◆◆) atau `--- Teks ---` para Judul Biasa.</p>
                                <p><strong>📌 Format Simbol Logat:</strong> Kolom C (`simbol_logat`). Format `simbol:posisi`. Pilihan posisi: `top`, `bottom`, `top-left`, `top-right`, `bottom-left`, `bottom-right`. Gunakan tanda kurung siku `[...]` jika ingin membungkus simbol dalam frame lingkaran *hairline* (contoh: `[م]:top-right` atau `[فا]:top-left`). Jika lebih dari 1 simbol, pisahkan dengan titik koma `;` (contoh: `[م]:top-right;فا:top-left`).</p>
                                <p><strong>📌 Format Pegon (3 Bahasa & Rumuz):</strong> Kolom D (`pegon`), H (`pegon_su`), dan I (`pegon_jv`). Gunakan tanda kurung siku `[...]` untuk menyorot rumuz/simbol logat (contoh: `[أوتوي] كِتَابُ`). Anda juga dapat menyematkan <strong>simbol logat mikro</strong> langsung di dalam teks Pegon dengan kurung kurawal, contoh: <code>{'{م:tr}[أوتوي]'}</code> (melayang di kanan atas) atau <code>{'مَرْفُوعٌ{نف:bl}'}</code> (melayang di kiri bawah).</p>
                                <p><strong>📌 Format Pemecah Sub-Kata (<code>||</code>) &amp; Garis Baru (<code>|</code>):</strong> Pada frasa Arab yang terdiri dari beberapa kata (misal <code>عَلَى أُمُورِ</code>), gunakan tanda <code>||</code> untuk membagi makna Pegon tepat di bawah masing-masing kata Arabnya, contoh: <code>أتاس || أوروسان</code> (kata <em>عَلَى</em> memuat <em>أتاس</em> dan kata <em>أُمُورِ</em> memuat <em>أوروسان</em>). Spasi di sekitar <code>||</code> otomatis dibersihkan. Anda juga dapat menggunakan tanda pipa tunggal <code>|</code> untuk memecah baris Pegon secara manual (<em>stepped line break</em>), contoh: <code>[أوتوي] | سكبيهاني ڤوجي</code>.</p>
                                <p><strong>📌 Format Opsi Tasykil:</strong> Kolom F (`tasykil_options`). Pilihan pengecoh dipisah dengan tanda koma biasa <code>,</code>, koma Arab <code>،</code>, atau titik koma <code>;</code>.</p>
                                <p><strong>📌 Format Kamus:</strong> Kolom G (`kamus`). Gunakan format `Kata Arab : Penjelasan Latin` untuk tampilan terpisah.</p>
                                <p><strong>📌 Format Syair / Puisi Arab:</strong> Gunakan tag <code>[SYAIR]</code> di awal bait dan <code>[/SYAIR]</code> di akhir puisi. Gunakan <code>||</code> atau <code>|*|</code> pada satu baris Kolom A untuk memisahkan paruh bait (Shadr & 'Ajuz dengan ornamen ❖), serta <code>||||</code> untuk ganti ke bait baru.</p>
                                <p><strong>📌 Pengaturan Baris Kosong:</strong> 1 baris kosong = Baris Baru (*Line Break*). 2 baris kosong atau lebih = Paragraf Baru.</p>
                            </div>
                        </div>
                    )}

                    {activeTab === 'kuis' && (
                        <div className="space-y-4">
                            <h4 className="font-bold text-lg text-gray-800 dark:text-white">❓ Sheet 3: "Kuis" (Soal Evaluasi Pilihan Ganda)</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-300">
                                Sheet ini menampung daftar soal ujian pilihan ganda di akhir bab.
                            </p>
                            <div className="overflow-x-auto border rounded-lg">
                                <table className="w-full text-xs text-left text-gray-500 dark:text-gray-400">
                                    <thead className="text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                                        <tr>
                                            <th className="px-3 py-2">A: question</th>
                                            <th className="px-3 py-2">B: context</th>
                                            <th className="px-3 py-2">C: option1</th>
                                            <th className="px-3 py-2">D: option2</th>
                                            <th className="px-3 py-2">E: option3</th>
                                            <th className="px-3 py-2">F: option4</th>
                                            <th className="px-3 py-2 bg-green-50 dark:bg-green-900/20">G: correct_answer</th>
                                            <th className="px-3 py-2">H: explanation</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr className="bg-white border-b dark:bg-gray-800 dark:border-gray-700">
                                            <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">Kedudukan kata?</td>
                                            <td className="px-3 py-2 font-arabic text-sm">الْعِلْمُ نُورٌ</td>
                                            <td className="px-3 py-2">Mubtada'</td>
                                            <td className="px-3 py-2">Khobar</td>
                                            <td className="px-3 py-2">Fa'il</td>
                                            <td className="px-3 py-2">Maf'ul Bih</td>
                                            <td className="px-3 py-2 font-bold text-green-600">0</td>
                                            <td className="px-3 py-2">Penjelasan jawaban...</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg text-xs space-y-1 border border-blue-200 dark:border-blue-800">
                                <p><strong>Catatan Kolom G (`correct_answer`):</strong> Beri angka indeks jawaban yang benar: <strong>0</strong> = Opsi 1, <strong>1</strong> = Opsi 2, <strong>2</strong> = Opsi 3, <strong>3</strong> = Opsi 4.</p>
                            </div>
                        </div>
                    )}

                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3 bg-gray-50 dark:bg-gray-800">
                    <button
                        onClick={handleDownloadSample}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold transition shadow flex items-center gap-2"
                    >
                        <span>⬇️</span> Download Contoh File XLSX (3 Sheet)
                    </button>
                    <button
                        onClick={onClose}
                        className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 font-bold transition shadow-lg"
                    >
                        Mengerti
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HelpImportExcel;

