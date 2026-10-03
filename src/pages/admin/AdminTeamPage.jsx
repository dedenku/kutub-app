import React, { useState, useEffect } from 'react';
import {
    Crown,
    ShieldCheck,
    Loader2,
    RefreshCw,
    Plus,
    X,
    Trash2,
    BookOpen,
    Briefcase,
    ShieldAlert,
    CheckCircle2,
    LayoutGrid,
    List,
    Calendar,
    Mail,
    User,
    Shield
} from 'lucide-react';
import { fetchAdminTeam, addAdminMember, updateAdminMember, deleteAdminMember } from '../../utils/adminService';
import { supabase } from '../../lib/supabaseClient';
import { useAdminRole } from '../../hooks/useAdminRole';

const ROLE_DEFINITIONS = {
    super_admin: {
        id: 'super_admin',
        title: '👑 Super Administrator',
        short: 'Super Admin',
        badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
        cardBg: 'bg-amber-500/5 border-amber-500/20',
        desc: 'Akses penuh tanpa batas: Keuangan, Tim Admin, Pengaturan Sistem & Studio Kitab.'
    },
    admin_basic: {
        id: 'admin_basic',
        title: '🛡️ Admin Dasar (Operasional)',
        short: 'Admin Dasar',
        badgeClass: 'bg-primary/10 text-primary border border-primary/20',
        cardBg: 'bg-primary/5 border-primary/20',
        desc: 'Konfirmasi pesanan santri, hibah hak akses kitab, voucher promo & WhatsApp dispatcher.'
    },
    studio_editor: {
        id: 'studio_editor',
        title: '✍️ Editor Studio (Redaksi)',
        short: 'Editor Studio',
        badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
        cardBg: 'bg-emerald-500/5 border-emerald-500/20',
        desc: 'Akses khusus ke Studio Kitab untuk mengetik matan, makna gandul, XLSX syair, dan syarah MDX.'
    },
    admin_studio: {
        id: 'admin_studio',
        title: '💼 Admin Dasar + Editor Studio',
        short: 'Admin & Studio',
        badgeClass: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20',
        cardBg: 'bg-purple-500/5 border-purple-500/20',
        desc: 'Akses gabungan operasional santri & redaksi penulisan kitab di Studio.'
    }
};

const AdminTeamPage = () => {
    const { isSuperAdmin, adminUser } = useAdminRole();
    const [team, setTeam] = useState([]);
    const [loading, setLoading] = useState(true);

    // Toggle Tampilan (Grid vs Detailed List)
    const [viewMode, setViewMode] = useState(() => {
        return localStorage.getItem('kutub_admin_team_view_mode') || 'list';
    });

    const handleViewModeChange = (mode) => {
        setViewMode(mode);
        localStorage.setItem('kutub_admin_team_view_mode', mode);
    };

    // Modal Invite / Add
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [profiles, setProfiles] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [roleInput, setRoleInput] = useState('admin_basic');
    const [submitting, setSubmitting] = useState(false);

    // Modal Edit Role
    const [editingMember, setEditingMember] = useState(null);

    const loadTeam = async () => {
        setLoading(true);
        try {
            const [data, profRes] = await Promise.all([
                fetchAdminTeam(),
                supabase.from('profiles').select('id, email, full_name').order('created_at', { ascending: false }).limit(200)
            ]);
            setTeam(data || []);
            setProfiles(profRes.data || []);
        } catch (err) {
            console.error('Failed to load admin team:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTeam();
    }, []);

    const handleInviteSubmit = async (e) => {
        e.preventDefault();
        if (!selectedUser) {
            alert('Pilih akun santri/pengguna terlebih dahulu.');
            return;
        }

        setSubmitting(true);
        try {
            await addAdminMember({
                userId: selectedUser.id,
                email: selectedUser.email,
                role: roleInput,
                displayName: selectedUser.full_name || selectedUser.email.split('@')[0]
            });
            setIsInviteModalOpen(false);
            setSelectedUser(null);
            setRoleInput('admin_basic');
            loadTeam();
        } catch (err) {
            alert('Gagal menambahkan anggota tim: ' + err.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleToggleActive = async (member) => {
        if (!confirm(`Yakin ingin ${member.is_active ? 'menonaktifkan' : 'mengaktifkan'} akses ${member.display_name || member.email}?`)) {
            return;
        }

        try {
            await updateAdminMember(member.id, { is_active: !member.is_active });
            loadTeam();
        } catch (err) {
            alert('Gagal mengubah status aktif: ' + err.message);
        }
    };

    const handleSaveRoleChange = async (newRole) => {
        if (!editingMember) return;
        try {
            await updateAdminMember(editingMember.id, { role: newRole });
            setEditingMember(null);
            loadTeam();
        } catch (err) {
            alert('Gagal mengubah peran: ' + err.message);
        }
    };

    const handleDeleteMember = async (member) => {
        if (member.user_id === adminUser?.user_id) {
            alert('Anda tidak dapat menghapus akun Anda sendiri.');
            return;
        }

        if (!confirm(`Hapus hak akses untuk ${member.display_name || member.email}? Akun ini akan kembali menjadi santri biasa.`)) {
            return;
        }

        try {
            await deleteAdminMember(member.id, member.user_id);
            loadTeam();
        } catch (err) {
            alert('Gagal menghapus anggota tim: ' + err.message);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl md:text-2xl font-black text-foreground flex items-center gap-2">
                        <span>👥</span>
                        <span>Manajemen Tim & Hak Akses</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        Kelola hak akses pengurus: Admin Dasar, Editor Studio Redaksi, atau Akses Gabungan
                    </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {/* View Switcher Toggle */}
                    <div className="flex items-center p-1 bg-card border border-border rounded-xl shadow-xs">
                        <button
                            onClick={() => handleViewModeChange('list')}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${viewMode === 'list'
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                                }`}
                            title="Tampilan Tabel Rinci (Detailed List)"
                        >
                            <List size={14} />
                            {/* <span className="hidden sm:inline">Daftar Rinci</span> */}
                        </button>
                        <button
                            onClick={() => handleViewModeChange('grid')}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${viewMode === 'grid'
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                                }`}
                            title="Tampilan Kartu (Grid)"
                        >
                            <LayoutGrid size={14} />
                            {/* <span className="hidden sm:inline">Kartu</span> */}
                        </button>
                    </div>

                    <button
                        onClick={loadTeam}
                        disabled={loading}
                        className="p-2 rounded-xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Segarkan Data"
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin text-primary' : ''} />
                    </button>

                    {isSuperAdmin && (
                        <button
                            onClick={() => setIsInviteModalOpen(true)}
                            className="py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs flex items-center gap-2 shadow-xs hover:bg-primary/90 transition cursor-pointer"
                        >
                            <Plus size={15} />
                            <span>Tambah Anggota Tim</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Matrix Role Guide Card */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {Object.values(ROLE_DEFINITIONS).map(r => (
                    <div key={r.id} className="p-3.5 rounded-2xl bg-card border border-border space-y-1.5 shadow-xs overflow-hidden">
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-block truncate max-w-full ${r.badgeClass}`}>
                            {r.short}
                        </span>
                        <h4 className="text-xs font-bold text-foreground truncate">{r.title}</h4>
                        <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-3">
                            {r.desc}
                        </p>
                    </div>
                ))}
            </div>

            {/* Konten Utama (Loading / Empty / List / Grid) */}
            {loading ? (
                <div className="py-16 text-center space-y-3">
                    <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
                    <p className="text-xs text-muted-foreground font-semibold">Memuat daftar anggota tim...</p>
                </div>
            ) : team.length === 0 ? (
                <div className="py-16 text-center bg-card border border-dashed border-border rounded-3xl p-8 space-y-3">
                    <ShieldAlert className="w-10 h-10 text-muted-foreground mx-auto" />
                    <h3 className="text-sm font-bold text-foreground">Belum Ada Anggota Tim</h3>
                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                        Klik tombol "Tambah Anggota Tim" untuk mendaftarkan staf operasional atau editor studio.
                    </p>
                </div>
            ) : viewMode === 'list' ? (
                /* ========================================================================= */
                /* 1. TAMPILAN DAFTAR RINCI (DETAILED TABLE LIST)                           */
                /* ========================================================================= */
                <div className="bg-card border border-border rounded-3xl shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-border bg-muted/30 text-muted-foreground font-bold text-[11px] uppercase tracking-wider">
                                    <th className="py-3.5 px-5">Nama & Akun</th>
                                    <th className="py-3.5 px-4">Peran & Otoritas</th>
                                    <th className="py-3.5 px-4">Status</th>
                                    <th className="py-3.5 px-4">Waktu Bergabung</th>
                                    {isSuperAdmin && <th className="py-3.5 px-5 text-right">Tindakan</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {team.map((member) => {
                                    const roleDef = ROLE_DEFINITIONS[member.role] || ROLE_DEFINITIONS.admin_basic;
                                    const isSelf = member.user_id === adminUser?.user_id;

                                    return (
                                        <tr
                                            key={member.id}
                                            className={`hover:bg-muted/40 transition-colors ${!member.is_active ? 'opacity-60 bg-muted/10' : ''
                                                }`}
                                        >
                                            {/* Nama & Akun */}
                                            <td className="py-4 px-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-black text-sm shrink-0">
                                                        {(member.display_name || member.email || 'A')[0].toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-bold text-sm text-foreground flex items-center gap-2">
                                                            <span className="truncate">{member.display_name || 'Admin'}</span>
                                                            {isSelf && (
                                                                <span className="text-[10px] px-2 py-0.2 bg-primary/20 text-primary rounded-full font-bold shrink-0">
                                                                    Anda
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                                            <Mail size={12} className="shrink-0" />
                                                            <span className="truncate max-w-[200px]">{member.email}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Peran & Otoritas */}
                                            <td className="py-4 px-4">
                                                <div className="space-y-1 max-w-xs">
                                                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-block truncate max-w-full ${roleDef.badgeClass}`}>
                                                        {roleDef.title}
                                                    </span>
                                                    <p className="text-[11px] text-muted-foreground line-clamp-1">
                                                        {roleDef.desc}
                                                    </p>
                                                </div>
                                            </td>

                                            {/* Status Akun */}
                                            <td className="py-4 px-4 whitespace-nowrap">
                                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${member.is_active
                                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                        : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                                                    }`}>
                                                    <span>{member.is_active ? '●' : '○'}</span>
                                                    <span>{member.is_active ? 'Aktif' : 'Dinonaktifkan'}</span>
                                                </span>
                                            </td>

                                            {/* Waktu Bergabung */}
                                            <td className="py-4 px-4 whitespace-nowrap text-muted-foreground text-[11px]">
                                                <div className="flex items-center gap-1.5">
                                                    <Calendar size={13} className="shrink-0" />
                                                    <span>
                                                        {member.created_at
                                                            ? new Date(member.created_at).toLocaleDateString('id-ID', {
                                                                day: 'numeric',
                                                                month: 'short',
                                                                year: 'numeric'
                                                            })
                                                            : '-'}
                                                    </span>
                                                </div>
                                            </td>

                                            {/* Tindakan (Super Admin) */}
                                            {isSuperAdmin && (
                                                <td className="py-4 px-5 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            onClick={() => handleToggleActive(member)}
                                                            className="py-1.5 px-3 bg-muted hover:bg-muted/80 text-foreground font-bold text-[11px] rounded-xl transition cursor-pointer"
                                                            title={member.is_active ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                                                        >
                                                            {member.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                                        </button>
                                                        <button
                                                            onClick={() => setEditingMember(member)}
                                                            className="py-1.5 px-3 bg-primary/10 hover:bg-primary/20 text-primary font-bold text-[11px] rounded-xl transition cursor-pointer"
                                                            title="Ubah Peran Otoritas"
                                                        >
                                                            Ubah Peran
                                                        </button>
                                                        {!isSelf && (
                                                            <button
                                                                onClick={() => handleDeleteMember(member)}
                                                                className="p-1.5 rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive transition cursor-pointer"
                                                                title="Hapus Hak Akses"
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                /* ========================================================================= */
                /* 2. TAMPILAN KARTU MODERN & RAPIH (GRID VIEW)                             */
                /* ========================================================================= */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {team.map((member) => {
                        const roleDef = ROLE_DEFINITIONS[member.role] || ROLE_DEFINITIONS.admin_basic;
                        const isSelf = member.user_id === adminUser?.user_id;

                        return (
                            <div
                                key={member.id}
                                className={`bg-card border rounded-3xl p-5 space-y-4 shadow-xs flex flex-col justify-between overflow-hidden transition ${!member.is_active ? 'opacity-60 border-border/60 bg-muted/20' : 'border-border hover:border-primary/30'
                                    }`}
                            >
                                <div className="space-y-3.5 min-w-0">
                                    {/* Top Row: User Avatar, Name, and Status */}
                                    <div className="flex items-start justify-between gap-2.5">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-black text-sm shrink-0 shadow-inner">
                                                {(member.display_name || member.email || 'A')[0].toUpperCase()}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5">
                                                    <h3 className="font-bold text-sm text-foreground truncate">
                                                        {member.display_name || 'Admin'}
                                                    </h3>
                                                    {isSelf && (
                                                        <span className="text-[10px] px-1.5 py-0.2 bg-primary/20 text-primary rounded-md font-bold shrink-0">
                                                            Anda
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-[11px] text-muted-foreground truncate" title={member.email}>
                                                    {member.email}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Status Pill in top right */}
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${member.is_active
                                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                                : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                                            }`}>
                                            {member.is_active ? '● Aktif' : '○ Nonaktif'}
                                        </span>
                                    </div>

                                    {/* Role Banner inside Card (Neat & Contained) */}
                                    <div className={`p-3 rounded-2xl border space-y-1 ${roleDef.cardBg}`}>
                                        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                                            <span>{roleDef.title}</span>
                                        </div>
                                        <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
                                            {roleDef.desc}
                                        </p>
                                    </div>

                                    {/* Date Metadata */}
                                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/60">
                                        <span>Terdaftar:</span>
                                        <span className="font-medium text-foreground">
                                            {member.created_at ? new Date(member.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                                        </span>
                                    </div>
                                </div>

                                {/* Super Admin Actions */}
                                {isSuperAdmin && (
                                    <div className="flex items-center gap-1.5 pt-3 border-t border-border mt-1">
                                        <button
                                            onClick={() => handleToggleActive(member)}
                                            className="flex-1 py-2 px-2 bg-muted hover:bg-muted/80 text-foreground font-bold text-[11px] rounded-xl transition cursor-pointer text-center"
                                        >
                                            {member.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                        </button>
                                        <button
                                            onClick={() => setEditingMember(member)}
                                            className="py-2 px-3 bg-primary/10 hover:bg-primary/20 text-primary font-bold text-[11px] rounded-xl transition cursor-pointer"
                                            title="Ubah Peran"
                                        >
                                            Ubah Peran
                                        </button>
                                        {!isSelf && (
                                            <button
                                                onClick={() => handleDeleteMember(member)}
                                                className="p-2 rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive transition cursor-pointer shrink-0"
                                                title="Hapus Hak Akses"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modal Tambah Anggota Tim */}
            {isInviteModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                    <div className="bg-card border border-border max-w-lg w-full p-6 rounded-3xl shadow-2xl space-y-4 animate-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div>
                                <h3 className="text-base font-bold text-foreground">Tambah Pengurus / Tim Baru</h3>
                                <p className="text-xs text-muted-foreground">Tentukan level hak akses untuk pengguna terpilih</p>
                            </div>
                            <button onClick={() => setIsInviteModalOpen(false)} className="p-2 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleInviteSubmit} className="space-y-4 text-xs">
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">Pilih Akun Santri/Pengguna</label>
                                <select
                                    required
                                    onChange={(e) => {
                                        const p = profiles.find(item => item.id === e.target.value);
                                        setSelectedUser(p || null);
                                    }}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold"
                                >
                                    <option value="">-- Pilih Akun Santri --</option>
                                    {profiles.map(p => (
                                        <option key={p.id} value={p.id}>
                                            {p.full_name || 'Santri'} ({p.email})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="font-bold text-muted-foreground block">Pilih Opsi Hak Akses (Role)</label>
                                <div className="space-y-2">
                                    {Object.values(ROLE_DEFINITIONS).map(r => (
                                        <label
                                            key={r.id}
                                            className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition ${roleInput === r.id
                                                    ? 'bg-primary/5 border-primary text-foreground'
                                                    : 'bg-card border-border text-muted-foreground hover:border-primary/40'
                                                }`}
                                        >
                                            <input
                                                type="radio"
                                                name="role_choice"
                                                value={r.id}
                                                checked={roleInput === r.id}
                                                onChange={(e) => setRoleInput(e.target.value)}
                                                className="mt-0.5"
                                            />
                                            <div className="min-w-0 flex-1 space-y-0.5">
                                                <div className="font-bold text-xs text-foreground flex items-center justify-between">
                                                    <span>{r.title}</span>
                                                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${r.badgeClass}`}>
                                                        {r.short}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-muted-foreground leading-relaxed">
                                                    {r.desc}
                                                </p>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-3 border-t border-border">
                                <button
                                    type="button"
                                    onClick={() => setIsInviteModalOpen(false)}
                                    className="py-2 px-4 rounded-xl bg-muted text-foreground font-bold text-xs cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="py-2 px-5 rounded-xl bg-primary text-primary-foreground font-bold text-xs cursor-pointer shadow-xs hover:bg-primary/90 transition"
                                >
                                    {submitting ? 'Menyimpan...' : 'Tambahkan Hak Akses'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Ubah Peran */}
            {editingMember && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                    <div className="bg-card border border-border max-w-md w-full p-6 rounded-3xl shadow-2xl space-y-4 animate-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div>
                                <h3 className="text-base font-bold text-foreground">Ubah Peran Administrator</h3>
                                <p className="text-xs text-muted-foreground">{editingMember.display_name || editingMember.email}</p>
                            </div>
                            <button onClick={() => setEditingMember(null)} className="p-2 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>

                        <div className="space-y-2">
                            {Object.values(ROLE_DEFINITIONS).map(r => (
                                <button
                                    key={r.id}
                                    onClick={() => handleSaveRoleChange(r.id)}
                                    className={`w-full text-left p-3 rounded-2xl border transition flex items-start justify-between gap-3 cursor-pointer ${editingMember.role === r.id
                                            ? 'bg-primary/10 border-primary text-foreground'
                                            : 'bg-card border-border hover:bg-muted/60 text-muted-foreground'
                                        }`}
                                >
                                    <div className="space-y-0.5">
                                        <h4 className="text-xs font-bold text-foreground">{r.title}</h4>
                                        <p className="text-[11px] text-muted-foreground">{r.desc}</p>
                                    </div>
                                    {editingMember.role === r.id && (
                                        <CheckCircle2 size={16} className="text-primary shrink-0 mt-0.5" />
                                    )}
                                </button>
                            ))}
                        </div>

                        <div className="flex justify-end pt-2 border-t border-border">
                            <button
                                onClick={() => setEditingMember(null)}
                                className="py-2 px-4 rounded-xl bg-muted text-foreground font-bold text-xs cursor-pointer"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminTeamPage;
