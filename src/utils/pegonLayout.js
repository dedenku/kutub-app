/**
 * Modul Geometri Layout Pegon (Model "Slot" & Solver Hibrida)
 * Sesuai spesifikasi docs/plans/perbaikan.md
 */

/**
 * Membersihkan markup simbol logat ({...}, [...], tag html, markdown)
 * dari teks Arab agar pengukuran lebar hanya menghitung huruf nyata.
 */
export function stripArabicMarkup(rawText) {
  if (!rawText) return '';
  return rawText
    .replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(/<sub[^>]*>[\s\S]*?<\/sub>/gi, '')
    .replace(/\{[^}]+\}/g, '')
    .replace(/\[[^\]]+\]/g, '')
    .replace(/\^[^\^\s]+?\^/g, '')
    .replace(/~[^~\s]+?~/g, '')
    .trim();
}

/**
 * Normalisasi sudut rotasi pegon (dalam radian).
 * Menjamin sudut selalu positif, dibatasi 10°–80°, default 35°.
 */
export function getPegonAngle(settings = {}) {
  const raw = settings.pegonAngle !== undefined ? Number(settings.pegonAngle) : 35;
  const abs = Math.abs(isNaN(raw) ? 35 : raw);
  const clamped = Math.min(80, Math.max(10, abs));
  return clamped * (Math.PI / 180);
}

/**
 * Mengubah pergeseran horizontal di layar (dx) menjadi koordinat frame rotasi (-θ).
 * Rumus identik dengan: localRight = dx * cos(θ), localTop = -dx * sin(θ)
 */
export function toFrame(dx, angleRad) {
  return {
    right: dx * Math.cos(angleRad),
    top: -dx * Math.sin(angleRad)
  };
}

/**
 * Memetakan sub-kata Arab dengan segmen terjemahan pegon.
 * Menangani kasus:
 * 1. Jumlah sama (1:1)
 * 2. Sub-kata lebih banyak dari segmen (sisa sub-kata digabung ke segmen terakhir)
 * 3. Segmen lebih banyak dari sub-kata (kelebihan segmen menjadi slot bertingkat pada sub-kata terakhir)
 */
export function assignGroups(arabicSubWords = [], pegonSegments = []) {
  const m = Math.max(arabicSubWords.length, 1);
  const n = Math.max(pegonSegments.length, 1);

  if (m === n) {
    return arabicSubWords.map((sw, i) => ({
      subWords: [sw],
      segmentIndices: [i]
    }));
  }

  if (m > n) {
    // Sub-kata lebih banyak: segmen pertama sampai n-2 dapat 1 sub-kata,
    // sisa sub-kata semuanya digabung ke segmen terakhir
    const groups = [];
    for (let i = 0; i < n - 1; i++) {
      groups.push({
        subWords: [arabicSubWords[i]],
        segmentIndices: [i]
      });
    }
    // Gabung sisa sub-kata ke segmen terakhir
    groups.push({
      subWords: arabicSubWords.slice(n - 1),
      segmentIndices: [n - 1]
    });
    return groups;
  }

  // m < n: Segmen lebih banyak dari sub-kata:
  // Sub-kata terakhir menampung semua sisa segmen sebagai baris bertingkat
  const groups = [];
  for (let i = 0; i < m - 1; i++) {
    groups.push({
      subWords: [arabicSubWords[i]],
      segmentIndices: [i]
    });
  }
  const remainingSegIndices = [];
  for (let j = m - 1; j < n; j++) {
    remainingSegIndices.push(j);
  }
  groups.push({
    subWords: [arabicSubWords[m - 1]],
    segmentIndices: remainingSegIndices
  });
  return groups;
}

/**
 * Solver internal hibrida untuk penempatan slot baris pegon dan pergeseran Arab.
 * Mengabsorpsi defisit jarak berurutan:
 * 1. Menggeser kepala pegon ke kiri (shift <= maxShiftRatio * lebarSubkata)
 * 2. Sisanya baru melebarkan gap teks Arab.
 *
 * @param {Array<{ width: number, lines: number }>} groups - Grup sub-kata dan jumlah baris pegonnya
 * @param {Object} params
 * @param {number} params.P - Pitch garis miring (h / sin(θ))
 * @param {number} params.eps - Clearance slot (misal 1px - 2px)
 * @param {number} params.g0 - Lebar spasi alami Arab (default 6px)
 * @param {number} params.maxShiftRatio - Rasio maksimal pergeseran kepala pegon (default 0 untuk opsi 2 rata-kanan, 0.5 untuk opsi 1 serap-geser)
 */
export function solveInternal(groups, { P, eps = 1, g0 = 6, maxShiftRatio = 0 }) {
  const pitch = P + eps;
  let offset = 0;
  let prevLast = -Infinity;
  const slots = [];

  groups.forEach((g, i) => {
    let gap = i === 0 ? 0 : g0;
    let natural = offset + gap;
    const required = i === 0 ? 0 : prevLast + pitch;
    const deficit = required - natural;
    let shift = 0;

    if (deficit > 0) {
      // 1. Serap defisit lewat pergeseran kepala pegon terlebih dahulu
      shift = Math.min(deficit, g.width * maxShiftRatio);
      // 2. Sisanya baru melebarkan gap Arab
      gap += deficit - shift;
      natural = offset + gap;
    }

    const anchor = natural + shift;
    slots.push({ gap, shift, anchor });
    // Posisi jangkar baris terakhir pada grup ini
    prevLast = anchor + Math.max(0, g.lines - 1) * pitch;
    offset = natural + g.width;
  });

  return {
    slots,
    tail: prevLast,
    arabicWidth: offset
  };
}

/**
 * Menghitung margin eksternal antar-kata secara presisi.
 * Menjamin jarak dari jangkar terakhir kata ini ke jangkar pertama kata berikutnya
 * tepat sebesar (pitch + pembeda), tanpa ada penumpukan margin ganda.
 *
 * @param {Object} params
 * @param {number} params.tail - Posisi jangkar terakhir kata ini di layar (dx)
 * @param {number} params.pitch - Pitch garis miring (h / sin(θ) + eps)
 * @param {number} params.arabicWidth - Lebar total teks Arab termasuk gap internal
 * @param {number} params.padX - Padding horizontal komponen Word (biasanya 8px dari px-1)
 * @param {number} params.wordSpacingPx - Spasi kata bawaan dari CSS (--word-spacing)
 * @param {boolean} params.nextHasPegon - Apakah kata berikutnya memiliki pegon
 * @param {number} params.clearanceBuffer - Jarak ekstra pembeda antar-kata (default 8px)
 */
export function calcExternalMargin({
  tail,
  pitch,
  arabicWidth,
  padX = 0,
  wordSpacingPx = 8,
  nextHasPegon = true,
  clearanceBuffer = 8
}) {
  if (!nextHasPegon || tail === -Infinity) return 0;
  const targetGap = pitch + clearanceBuffer;
  const requiredNextAnchor = tail + targetGap;
  const naturalNextAnchor = arabicWidth + padX + wordSpacingPx;
  return Math.max(0, Math.round(requiredNextAnchor - naturalNextAnchor));
}
