/**
 * Generator Pesan WhatsApp Otomatis untuk Admin Sorogan Taqrib
 */

export const generateActivationMessage = ({ userName, userEmail, bookTitle, accessType, endsAt }) => {
    const masaBerlaku = endsAt
        ? `hingga ${new Date(endsAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`
        : 'Aktif Selamanya (Permanen)';

    return encodeURIComponent(
        `*KONFIRMASI AKTIVASI AKSES KITAB*
_Sorogan Digital - Pesantren & Pembaca_

Assalamu'alaikum Wr. Wb.
Yth. *Ust/Akhi/Ukhti ${userName || userEmail}*,

Alhamdulillah, hak akses kitab Anda telah berhasil diaktifkan oleh Admin:

📖 *Kitab:* ${bookTitle}
🔑 *Tipe Akses:* ${accessType === 'buy' ? 'Pembelian Penuh (Permanen)' : 'Sewa Waktu'}
⏳ *Masa Aktif:* ${masaBerlaku}
📧 *Akun Terdaftar:* ${userEmail}

Silakan buka aplikasi dan masuk dengan akun Google Anda:
🔗 https://sorogan.pphijaz.net

Semoga bermanfaat dan barakah dalam tholabul 'ilmi.
Wassalamu'alaikum Wr. Wb.`
    );
};

export const generateExpiryReminderMessage = ({ userName, userEmail, bookTitle, remainingDays, endsAt }) => {
    return encodeURIComponent(
        `*PENGINGAT MASA SEWA KITAB SEGERA BERAKHIR*
_Sorogan Digital - Pesantren & Pembaca_

Assalamu'alaikum Wr. Wb.
Yth. *Ust/Akhi/Ukhti ${userName || userEmail}*,

Kami menginformasikan bahwa masa sewa kitab Anda akan segera berakhir:

📖 *Kitab:* ${bookTitle}
⚠️ *Sisa Waktu:* ${remainingDays} Hari Lagi
📅 *Berakhir Pada:* ${new Date(endsAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}

Untuk melanjutkan muthala'ah tanpa jeda, Anda dapat memperpanjang masa sewa dengan membalas pesan ini atau melalui aplikasi.

Syukran wa Jazakumullah khair.
Wassalamu'alaikum Wr. Wb.`
    );
};

export const generateExtensionSuccessMessage = ({ userName, userEmail, bookTitle, addedDays, newEndsAt }) => {
    return encodeURIComponent(
        `*PERPANJANGAN SEWA BERHASIL*
_Sorogan Digital - Pesantren & Pembaca_

Assalamu'alaikum Wr. Wb.
Yth. *Ust/Akhi/Ukhti ${userName || userEmail}*,

Alhamdulillah, masa sewa kitab Anda telah berhasil diperpanjang:

📖 *Kitab:* ${bookTitle}
➕ *Durasi Tambahan:* +${addedDays} Hari
📅 *Masa Aktif Baru:* Hingga ${new Date(newEndsAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}

Selamat melanjutkan kajian dan muthala'ah!
Wassalamu'alaikum Wr. Wb.`
    );
};

export const openWhatsApp = (phone = '', encodedText = '') => {
    let cleanPhone = (phone || '').replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('0')) {
        cleanPhone = '62' + cleanPhone.slice(1);
    }
    const url = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodedText}`
        : `https://wa.me/?text=${encodedText}`;
    window.open(url, '_blank');
};
