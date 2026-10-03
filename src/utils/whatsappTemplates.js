/**
 * Utilitas Generator Pesan & Tautan WhatsApp / Email Otomatis untuk Santri
 * Digunakan pada Dispatcher Notifikasi Admin untuk:
 * 1. Pemberitahuan Aktivasi Hak Akses Kitab
 * 2. Pengingat Masa Sewa Segera Berakhir (H-7 s/d H-2)
 * 3. Pemberitahuan Mendesak Masa Sewa Berakhir Besok (H-1)
 * 4. Konfirmasi Sukses Perpanjangan Sewa
 */

/**
 * Format tanggal & waktu lengkap Bahasa Indonesia: "25 September 2026 pukul 21:40 WIB"
 */
export const formatDateTimeIndo = (dateStr, fallback = '-') => {
    if (!dateStr) return fallback;
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return fallback;
        const datePart = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
        const hours = String(d.getHours()).padStart(2, '0');
        const mins = String(d.getMinutes()).padStart(2, '0');
        return `${datePart} pukul ${hours}:${mins} WIB`;
    } catch {
        return fallback;
    }
};

// ==========================================
// 1. GENERATOR PESAN WHATSAPP
// ==========================================

export const generateActivationMessage = ({ userName, userEmail, bookTitle, accessType, endsAt }) => {
    const masaBerlaku = endsAt
        ? `hingga ${formatDateTimeIndo(endsAt)}`
        : 'Aktif Selamanya (Permanen)';

    return encodeURIComponent(
`*KONFIRMASI AKTIVASI AKSES KITAB*
_Sorogan Digital - Pesantren & Pembaca_

Assalamu'alaikum Wr. Wb.
Yth. *Ust/Akhi/Ukhti ${userName || userEmail}*,

Alhamdulillah, hak akses kitab Anda telah berhasil diaktifkan oleh Admin:

📖 *Kitab:* ${bookTitle}
🔑 *Tipe Akses:* ${accessType === 'buy' || accessType === 'lifetime' ? 'Pembelian Penuh (Permanen)' : 'Sewa Waktu'}
⏳ *Masa Aktif:* ${masaBerlaku}
📧 *Akun Terdaftar:* ${userEmail}

Silakan buka aplikasi dan masuk dengan akun Google Anda:
🔗 https://sorogan.pphijaz.net

Semoga bermanfaat dan barakah dalam tholabul 'ilmi.
Wassalamu'alaikum Wr. Wb.`
    );
};

export const generateExpiryReminderMessage = ({ userName, userEmail, bookTitle, remainingDays, endsAt }) => {
    const timeFormatted = formatDateTimeIndo(endsAt, 'Segera');

    return encodeURIComponent(
`*PENGINGAT MASA SEWA KITAB SEGERA BERAKHIR*
_Sorogan Digital - Pesantren & Pembaca_

Assalamu'alaikum Wr. Wb.
Yth. *Ust/Akhi/Ukhti ${userName || userEmail}*,

Kami menginformasikan bahwa masa sewa kitab Anda akan segera berakhir:

📖 *Kitab:* ${bookTitle}
⚠️ *Sisa Waktu:* ${remainingDays} Hari Lagi
📅 *Waktu Berakhir:* ${timeFormatted}

Untuk melanjutkan muthala'ah tanpa jeda, Anda dapat memperpanjang masa sewa dengan membalas pesan ini atau melalui aplikasi.

Syukran wa Jazakumullah khair.
Wassalamu'alaikum Wr. Wb.`
    );
};

export const generateH1ReminderMessage = ({ userName, userEmail, bookTitle, endsAt }) => {
    const timeFormatted = formatDateTimeIndo(endsAt, 'Besok Hari');

    return encodeURIComponent(
`*⚠️ PEMBERITAHUAN MENDESAK (H-1): MASA SEWA KITAB BERAKHIR BESOK*
_Sorogan Digital - Pesantren & Pembaca_

Assalamu'alaikum Wr. Wb.
Yth. *Ust/Akhi/Ukhti ${userName || userEmail}*,

Kami mengingatkan kembali bahwa masa sewa kitab Anda *HANYA TERSISA 1 HARI LAGI (BERAKHIR BESOK)*:

📖 *Kitab:* ${bookTitle}
⏰ *Sisa Masa Aktif:* 1 Hari (Berakhir pada ${timeFormatted})
📧 *Akun Terdaftar:* ${userEmail}

Agar proses belajar dan catatan muthala'ah Anda tidak terputus, silakan lakukan konfirmasi perpanjangan sewa sekarang juga dengan membalas pesan ini.

Syukran wa Jazakumullah khair.
Wassalamu'alaikum Wr. Wb.`
    );
};

export const generateExtensionSuccessMessage = ({ userName, userEmail, bookTitle, addedDays, newEndsAt }) => {
    const timeFormatted = formatDateTimeIndo(newEndsAt, '-');

    return encodeURIComponent(
`*PERPANJANGAN SEWA BERHASIL*
_Sorogan Digital - Pesantren & Pembaca_

Assalamu'alaikum Wr. Wb.
Yth. *Ust/Akhi/Ukhti ${userName || userEmail}*,

Alhamdulillah, masa sewa kitab Anda telah berhasil diperpanjang:

📖 *Kitab:* ${bookTitle}
➕ *Durasi Tambahan:* +${addedDays} Hari
📅 *Masa Aktif Baru:* Hingga ${timeFormatted}

Selamat melanjutkan kajian dan muthala'ah!
Wassalamu'alaikum Wr. Wb.`
    );
};

// ==========================================
// 2. GENERATOR EMAIL & SUBJECT
// ==========================================

export const generateEmailPayload = (templateType, { userName, userEmail, bookTitle, accessType, remainingDays, endsAt, addedDays, newEndsAt }) => {
    let subject = '';
    let body = '';

    const displayName = userName || userEmail || 'Santri';
    const dateEndsFormatted = formatDateTimeIndo(endsAt, 'Besok Hari');

    if (templateType === 'h1_reminder') {
        subject = `[Mendesak H-1] Masa Sewa Kitab ${bookTitle} Berakhir Besok`;
        body = `Assalamu'alaikum Wr. Wb.

Yth. Ust/Akhi/Ukhti ${displayName},

Kami menginformasikan bahwa masa aktif sewa kitab Anda di Sorogan Digital HANYA TERSISA 1 HARI LAGI dan akan berakhir pada ${dateEndsFormatted}.

Detail Akses Kitab:
- Kitab: ${bookTitle}
- Sisa Waktu: 1 Hari (Berakhir pada ${dateEndsFormatted})
- Akun Terdaftar: ${userEmail}

Agar kegiatan muthala'ah serta catatan belajar Anda tidak terputus, silakan lakukan perpanjangan masa sewa melalui aplikasi Sorogan Digital:
https://sorogan.pphijaz.net

Atau balas langsung email ini untuk bantuan admin.

Syukran wa Jazakumullah Khairan,
Pengelola Sorogan Digital`;
    } else if (templateType === 'reminder') {
        subject = `[Pengingat Sewa] Masa Aktif Kitab ${bookTitle} Tersisa ${remainingDays} Hari Lagi`;
        body = `Assalamu'alaikum Wr. Wb.

Yth. Ust/Akhi/Ukhti ${displayName},

Kami menginformasikan bahwa masa sewa kitab Anda akan berakhir dalam ${remainingDays} hari kalender (${dateEndsFormatted}).

Detail Akses Kitab:
- Kitab: ${bookTitle}
- Sisa Waktu: ${remainingDays} Hari (Waktu Berakhir: ${dateEndsFormatted})
- Akun Terdaftar: ${userEmail}

Untuk melanjutkan muthala'ah tanpa jeda, Anda dapat memperpanjang masa sewa melalui tautan berikut:
https://sorogan.pphijaz.net

Syukran wa Jazakumullah Khairan,
Pengelola Sorogan Digital`;
    } else if (templateType === 'activation') {
        const masaBerlaku = endsAt
            ? `hingga ${formatDateTimeIndo(endsAt)}`
            : 'Aktif Selamanya (Permanen)';

        subject = `[Aktivasi Berhasil] Hak Akses Kitab ${bookTitle} Telah Aktif`;
        body = `Assalamu'alaikum Wr. Wb.

Yth. Ust/Akhi/Ukhti ${displayName},

Alhamdulillah, hak akses kitab Anda telah berhasil diaktifkan oleh Admin.

Detail Hak Akses:
- Kitab: ${bookTitle}
- Tipe Akses: ${accessType === 'buy' || accessType === 'lifetime' ? 'Pembelian Penuh (Permanen)' : 'Sewa Waktu'}
- Masa Aktif: ${masaBerlaku}
- Akun Terdaftar: ${userEmail}

Silakan masuk ke aplikasi menggunakan akun Google Anda:
https://sorogan.pphijaz.net

Semoga bermanfaat dan barakah dalam tholabul 'ilmi.

Wassalamu'alaikum Wr. Wb.
Pengelola Sorogan Digital`;
    } else if (templateType === 'extension') {
        const dateNew = formatDateTimeIndo(newEndsAt, '-');

        subject = `[Perpanjangan Sukses] Masa Sewa Kitab ${bookTitle} Diperpanjang`;
        body = `Assalamu'alaikum Wr. Wb.

Yth. Ust/Akhi/Ukhti ${displayName},

Alhamdulillah, konfirmasi perpanjangan sewa kitab Anda telah berhasil diproses.

Detail Perpanjangan:
- Kitab: ${bookTitle}
- Durasi Tambahan: +${addedDays} Hari
- Masa Aktif Baru: Hingga ${dateNew}
- Akun Terdaftar: ${userEmail}

Selamat melanjutkan kajian dan muthala'ah!

Wassalamu'alaikum Wr. Wb.
Pengelola Sorogan Digital`;
    }

    return { subject, body };
};

// ==========================================
// 3. ACTION DISPATCHERS
// ==========================================

/**
 * Normalisasi format nomor WhatsApp ke standar 62xxxx (tanpa spasi/simbol)
 * agar langsung dapat diteruskan ke tautan WhatsApp (wa.me/62xxxx).
 * Contoh:
 * - "0812-3456-7890" -> "6281234567890"
 * - "+62 812 3456"   -> "628123456"
 * - "81234567890"    -> "6281234567890"
 * - "6281234567890"  -> "6281234567890"
 */
export const formatWhatsAppNumber = (phone) => {
    if (!phone) return '';
    let cleaned = String(phone).trim().replace(/[^0-9]/g, '');
    if (!cleaned) return '';

    if (cleaned.startsWith('0')) {
        cleaned = '62' + cleaned.slice(1);
    } else if (cleaned.startsWith('8')) {
        cleaned = '62' + cleaned;
    }

    return cleaned;
};

export const openWhatsApp = (phone = '', encodedText = '') => {
    const cleanPhone = formatWhatsAppNumber(phone);
    const url = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodedText}`
        : `https://wa.me/?text=${encodedText}`;
    window.open(url, '_blank');
};

export const openEmailClient = (email = '', subject = '', body = '') => {
    const mailto = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
};

export const openGmailWeb = (email = '', subject = '', body = '') => {
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(gmailUrl, '_blank');
};
