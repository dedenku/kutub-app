import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabaseClient';
import {
    X, User, Mail, Phone, Crown, Shield,
    Calendar, Smartphone, CheckCircle2, AlertCircle,
    Loader2, Save, ExternalLink
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatWhatsAppNumber } from '../../utils/whatsappTemplates';

export const UserProfileModal = ({ isOpen, onClose }) => {
    const { user, profile, isPro, isAdmin, refreshUserData, signOut } = useAuth();

    const [phoneNumber, setPhoneNumber] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [statusMessage, setStatusMessage] = useState(null); // { type: 'success' | 'error', text: '' }
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        if (profile?.phone_number) {
            setPhoneNumber(profile.phone_number);
        } else {
            setPhoneNumber('');
        }
        setStatusMessage(null);
    }, [profile, isOpen]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen || !user) return null;

    const displayName = profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Santri';
    const rawAvatar = profile?.avatar_url || user.user_metadata?.avatar_url || user.user_metadata?.picture;
    const avatarUrl = !imgError && rawAvatar ? rawAvatar : null;

    // Format tanggal bergabung
    const joinedDate = profile?.created_at || user.created_at;
    const formattedJoinDate = joinedDate
        ? new Date(joinedDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
        : '-';

    // Format masa VIP jika ada
    const vipExpiresAt = profile?.pro_expires_at || profile?.vip_ends_at;
    const formattedVipExpires = vipExpiresAt
        ? new Date(vipExpiresAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
        : null;

    const handleSavePhoneNumber = async (e) => {
        e.preventDefault();
        if (!supabase) return;

        setIsSaving(true);
        setStatusMessage(null);

        try {
            // Normalisasi otomatis ke format standar 62xxxx tanpa spasi
            const cleanNumber = formatWhatsAppNumber(phoneNumber);

            const { error } = await supabase
                .from('profiles')
                .update({
                    phone_number: cleanNumber || null,
                    updated_at: new Date().toISOString()
                })
                .eq('id', user.id);

            if (error) throw error;

            setPhoneNumber(cleanNumber);
            setStatusMessage({
                type: 'success',
                text: cleanNumber
                    ? `Nomor WhatsApp berhasil disimpan dalam format standar (${cleanNumber})!`
                    : 'Nomor WhatsApp berhasil dikosongkan.'
            });

            if (refreshUserData) {
                await refreshUserData();
            }
        } catch (err) {
            console.error('Gagal memperbarui nomor telepon:', err);
            setStatusMessage({
                type: 'error',
                text: 'Gagal menyimpan perubahan. Silakan coba lagi.'
            });
        } finally {
            setIsSaving(false);
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            {/* Backdrop click */}
            <div className="fixed inset-0" onClick={onClose} />

            {/* Modal Box */}
            <div className="relative w-full max-w-lg bg-card text-card-foreground border border-border rounded-3xl shadow-2xl overflow-hidden z-10 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">

                {/* Header Modal */}
                <div className="relative p-6 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border-b border-border/80 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-primary/20 text-primary flex items-center justify-center font-bold">
                            <User className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-foreground">Profil Pengguna</h2>
                            <p className="text-xs text-muted-foreground">Detail informasi akun & keanggotaan Anda</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
                        title="Tutup"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Konten Modal (Scrollable) */}
                <div className="p-6 overflow-y-auto space-y-6">

                    {/* Ringkasan Profil & Avatar */}
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 rounded-2xl bg-muted/40 border border-border/60">
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt={displayName}
                                referrerPolicy="no-referrer"
                                crossOrigin="anonymous"
                                onError={() => setImgError(true)}
                                className="w-16 h-16 rounded-2xl object-cover border-2 border-primary/30 shadow-md"
                            />
                        ) : (
                            <div className="w-16 h-16 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center text-2xl font-black shadow-md">
                                {displayName.charAt(0).toUpperCase()}
                            </div>
                        )}
                        <div className="flex-1 text-center sm:text-left min-w-0">
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                                <h3 className="font-bold text-base text-foreground truncate">{displayName}</h3>
                                {isPro ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-extrabold border border-amber-500/30">
                                        <Crown className="w-3.5 h-3.5" /> PRO VIP
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-xs font-semibold border border-border">
                                        Santri
                                    </span>
                                )}
                                {isAdmin && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold border border-emerald-500/30">
                                        <Shield className="w-3 h-3" /> Admin
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-muted-foreground flex items-center justify-center sm:justify-start gap-1.5 truncate">
                                <Mail className="w-3.5 h-3.5 shrink-0" />
                                {user.email}
                            </p>
                            <p className="text-[11px] text-muted-foreground/80 mt-1 flex items-center justify-center sm:justify-start gap-1.5">
                                <Calendar className="w-3 h-3 shrink-0" />
                                Bergabung sejak {formattedJoinDate}
                            </p>
                        </div>
                    </div>

                    {/* Status Akses & Langganan */}
                    <div className="p-4 rounded-2xl bg-card border border-border space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status Membership</span>
                            {isPro ? (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                    <CheckCircle2 className="w-4 h-4" /> Aktif
                                </span>
                            ) : (
                                <Link
                                    to="/katalog"
                                    onClick={onClose}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                                >
                                    Tingkatkan VIP <ExternalLink className="w-3 h-3" />
                                </Link>
                            )}
                        </div>
                        <div className="text-sm font-bold text-foreground">
                            {isPro ? 'Akses Penuh Semua Kitab (VIP)' : 'Akses Standar'}
                        </div>
                        {isPro && formattedVipExpires && (
                            <p className="text-xs text-muted-foreground">
                                Masa aktif berlaku hingga: <span className="font-semibold text-foreground">{formattedVipExpires}</span>
                            </p>
                        )}
                        {!isPro && (
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Dapatkan akses ke seluruh kitab dan penjelasan lengkap tanpa batas dengan menjadi santri VIP.
                            </p>
                        )}
                    </div>

                    {/* Form Ubah Nomor WhatsApp */}
                    <form onSubmit={handleSavePhoneNumber} className="p-4 rounded-2xl bg-card border border-border space-y-3">
                        <div className="flex items-center justify-between">
                            <label htmlFor="user-phone-input" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5 text-primary" />
                                Nomor WhatsApp / Handphone
                            </label>
                            {profile?.phone_number ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Terhubung</span>
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full animate-pulse">
                                    <AlertCircle className="w-3 h-3" />
                                    <span>Belum Diatur</span>
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Harap isi nomor <strong>WhatsApp</strong> untuk keperluan konfirmasi pesanan dan aktivasi akses kitab Anda.
                        </p>
                        <div className="flex gap-2">
                            <input
                                id="user-phone-input"
                                type="tel"
                                placeholder="Contoh: 6281234567890 atau 081234567890"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                className="flex-1 px-3.5 py-2 text-sm rounded-xl border border-input bg-background text-foreground font-mono focus:outline-hidden focus:ring-2 focus:ring-primary/40 transition"
                            />
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition shadow-xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
                            >
                                {isSaving ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        <span>Menyimpan...</span>
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-3.5 h-3.5" />
                                        <span>Simpan</span>
                                    </>
                                )}
                            </button>
                        </div>

                        {/* {phoneNumber && (
                            <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                                <span>Tautan WhatsApp Anda:</span>
                                <a
                                    href={`https://wa.me/${formatWhatsAppNumber(phoneNumber)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-primary hover:underline font-mono font-semibold inline-flex items-center gap-1"
                                >
                                    <span>wa.me/{formatWhatsAppNumber(phoneNumber)}</span>
                                    <ExternalLink size={10} />
                                </a>
                            </div>
                        )} */}

                        {statusMessage && (
                            <div className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${statusMessage.type === 'success'
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                                }`}>
                                {statusMessage.type === 'success' ? (
                                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                                ) : (
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                )}
                                <span>{statusMessage.text}</span>
                            </div>
                        )}
                    </form>

                    {/* Info Perangkat & Sesi */}
                    <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/50 flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <Smartphone className="w-4 h-4 text-primary" />
                            <span>Perangkat Aktif:</span>
                        </div>
                        <span className="font-semibold text-foreground">
                            {profile?.last_device_info || 'Perangkat Ini'}
                        </span>
                    </div>

                </div>

                {/* Footer Modal */}
                <div className="p-4 bg-muted/20 border-t border-border flex items-center justify-between gap-3">
                    <button
                        onClick={() => {
                            onClose();
                            signOut();
                        }}
                        className="px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition cursor-pointer"
                    >
                        Keluar Akun
                    </button>
                    <button
                        onClick={onClose}
                        className="px-5 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-bold transition cursor-pointer"
                    >
                        Tutup
                    </button>
                </div>

            </div>
        </div>,
        document.body
    );
};

export default UserProfileModal;
