import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export const AuthContext = createContext();

// Helper untuk membuat ID Sesi Perangkat acak
const getOrCreateDeviceSessionId = () => {
    let sessionId = localStorage.getItem('kutub_device_session_id');
    if (!sessionId) {
        sessionId = 'session_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
        localStorage.setItem('kutub_device_session_id', sessionId);
    }
    return sessionId;
};

// Helper deskripsi singkat perangkat
const getDeviceInfo = () => {
    const ua = navigator.userAgent;
    let device = 'Browser Web';
    if (/Android/i.test(ua)) device = 'Ponsel Android';
    else if (/iPhone|iPad|iPod/i.test(ua)) device = 'Apple iOS';
    else if (/Windows/i.test(ua)) device = 'Windows PC';
    else if (/Mac/i.test(ua)) device = 'MacBook/macOS';
    return device;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [userPurchases, setUserPurchases] = useState([]);
    const [unlockedBooks, setUnlockedBooks] = useState([]);
    const [isAdmin, setIsAdmin] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [expiryTick, setExpiryTick] = useState(0);
    const [kickedModal, setKickedModal] = useState({ isOpen: false, message: '' });

    const localSessionIdRef = useRef(getOrCreateDeviceSessionId());

    // Register active device session to Supabase
    const registerDeviceSession = async (userId) => {
        if (!supabase || !userId) return;
        try {
            const currentSessionId = localSessionIdRef.current;
            const deviceInfo = getDeviceInfo();

            await supabase
                .from('profiles')
                .update({
                    current_session_id: currentSessionId,
                    last_device_info: deviceInfo,
                    updated_at: new Date().toISOString()
                })
                .eq('id', userId);
        } catch (err) {
            console.warn('Gagal mendaftarkan sesi perangkat aktif:', err);
        }
    };

    // Fetch user profile & user purchases/rentals
    const fetchUserData = async (userId) => {
        if (!supabase || !userId) return;

        try {
            // 1. Ambil data profil
            const { data: profileData, error: profileErr } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            // 1b. Cek status admin sebenarnya dari tabel master admin_users (Single Source of Truth)
            let adminStatus = false;
            try {
                const { data: adminRecord } = await supabase
                    .from('admin_users')
                    .select('id, is_active')
                    .eq('user_id', userId)
                    .eq('is_active', true)
                    .maybeSingle();

                adminStatus = Boolean(adminRecord);
            } catch (aErr) {
                console.warn('Cek admin_users di AuthContext:', aErr.message);
            }

            setIsAdmin(adminStatus);
            if (!adminStatus) {
                try { sessionStorage.removeItem('kutub_admin_role_cache'); } catch (_) {}
            }

            if (profileData && !profileErr) {
                setProfile(profileData);

                // Cek apakah sesi saat ini berbeda dengan yang tersimpan di Supabase
                // (Jika ada perangkat lain yang baru saja login lebih dulu)
                if (profileData.current_session_id && profileData.current_session_id !== localSessionIdRef.current) {
                    // Update sesi lokal kita sebagai sesi aktif yang baru
                    await registerDeviceSession(userId);
                } else if (!profileData.current_session_id) {
                    await registerDeviceSession(userId);
                }
            }

            // 2. Ambil data akses kitab dari entitlements (Single Source of Truth)
            const { data: entPurchases, error: entErr } = await supabase
                .from('entitlements')
                .select('book_slug, access_type, starts_at, ends_at, is_revoked')
                .eq('user_id', userId)
                .eq('is_revoked', false);

            let activePurchases = [];
            if (entPurchases && entPurchases.length > 0) {
                const now = new Date();
                activePurchases = entPurchases
                    .filter(e => !e.ends_at || new Date(e.ends_at) > now)
                    .map(e => ({
                        book_slug: e.book_slug,
                        rental_plan: e.access_type,
                        expires_at: e.ends_at,
                        purchased_at: e.starts_at,
                        payment_status: 'success'
                    }));
            }

            setUserPurchases(activePurchases);
            const now = new Date();
            const activeBookSlugs = activePurchases
                .filter(p => !p.expires_at || new Date(p.expires_at) > now)
                .map(p => p.book_slug);

            setUnlockedBooks(activeBookSlugs);
        } catch (err) {
            console.warn('Gagal memuat profil pengguna dari Supabase:', err);
        }
    };

    // Dengarkan perubahan sesi di Supabase Realtime (Cegah Multi-Device)
    useEffect(() => {
        if (!supabase || !user?.id) return;

        const channel = supabase
            .channel(`profile_device_guard_${user.id}`)
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'profiles',
                    filter: `id=eq.${user.id}`
                },
                (payload) => {
                    const newSessionId = payload.new?.current_session_id;
                    const localSessionId = localSessionIdRef.current;

                    // Jika sesi di database berubah dan BUKAN dari perangkat ini
                    if (newSessionId && newSessionId !== localSessionId) {
                        console.warn('⚠️ Sesi perangkat baru terdeteksi. Mengeluarkan perangkat ini...');
                        
                        // Paksa logout di perangkat ini
                        supabase.auth.signOut().then(() => {
                            setUser(null);
                            setProfile(null);
                            setUserPurchases([]);
                            setUnlockedBooks([]);
                            setKickedModal({
                                isOpen: true,
                                message: `Akun Anda baru saja masuk di perangkat lain (${payload.new?.last_device_info || 'Perangkat Baru'}). Anda telah dikeluarkan secara otomatis demi keamanan.`
                            });
                        });
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user?.id]);

    useEffect(() => {
        if (!isSupabaseConfigured || !supabase) {
            setIsLoading(false);
            return;
        }

        // Cek sesi aktif saat aplikasi dibuka
        supabase.auth.getSession().then(({ data: { session } }) => {
            const currentUser = session?.user || null;
            setUser(currentUser);
            if (currentUser) {
                fetchUserData(currentUser.id);
            }
            setIsLoading(false);
        });

        // Dengarkan event login / logout
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            const currentUser = session?.user || null;
            setUser(currentUser);
            if (currentUser) {
                if (event === 'SIGNED_IN') {
                    // Buat session ID baru saat login fresh
                    localSessionIdRef.current = getOrCreateDeviceSessionId();
                    await registerDeviceSession(currentUser.id);
                }
                await fetchUserData(currentUser.id);
            } else {
                setProfile(null);
                setUserPurchases([]);
                setUnlockedBooks([]);
                setIsAdmin(false);
                try { sessionStorage.removeItem('kutub_admin_role_cache'); } catch (_) {}
            }
            setIsLoading(false);
        });

        return () => {
            subscription?.unsubscribe();
        };
    }, []);

    // Login 1-Klik dengan Google
    const signInWithGoogle = async () => {
        if (!isSupabaseConfigured || !supabase) {
            alert('Konfigurasi Supabase belum terpasang di file .env (VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY).');
            return;
        }

        try {
            // Generate session ID baru sebelum redirect OAuth
            localSessionIdRef.current = 'session_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
            localStorage.setItem('kutub_device_session_id', localSessionIdRef.current);

            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: window.location.origin,
                },
            });
            if (error) throw error;
        } catch (error) {
            console.error('Error saat login Google:', error);
            alert('Gagal melakukan login Google: ' + error.message);
        }
    };

    // Logout
    const signOut = async () => {
        if (!supabase) return;
        try {
            await supabase.auth.signOut();
            setUser(null);
            setProfile(null);
            setUserPurchases([]);
            setUnlockedBooks([]);
            setIsAdmin(false);
            try { sessionStorage.removeItem('kutub_admin_role_cache'); } catch (_) {}
        } catch (error) {
            console.error('Error saat logout:', error);
        }
    };

    // Re-evaluasi otomatis tepat saat masa VIP atau sewa kitab berakhir (real-time expiry)
    useEffect(() => {
        if (!user?.id) return;
        const nowMs = Date.now();
        const futureTimestamps = [];

        if (profile?.is_pro && profile?.pro_expires_at) {
            const t = new Date(profile.pro_expires_at).getTime();
            if (!isNaN(t) && t > nowMs) futureTimestamps.push(t);
        }

        userPurchases.forEach((p) => {
            if (p.expires_at) {
                const t = new Date(p.expires_at).getTime();
                if (!isNaN(t) && t > nowMs) futureTimestamps.push(t);
            }
        });

        if (futureTimestamps.length === 0) return;

        const earliest = Math.min(...futureTimestamps);
        const delay = Math.min(earliest - nowMs + 500, 2147483647);
        const timer = setTimeout(() => {
            setExpiryTick((t) => t + 1);
            fetchUserData(user.id);
        }, delay);

        return () => clearTimeout(timer);
    }, [user?.id, profile?.is_pro, profile?.pro_expires_at, userPurchases, expiryTick]);

    // Cek apakah akun memiliki status VIP Pro aktif
    const now = new Date();
    const isProActive = Boolean(
        profile?.is_pro && 
        (!profile.pro_expires_at || new Date(profile.pro_expires_at) > now)
    );

    const activeUserPurchases = React.useMemo(() => {
        const currentNow = new Date();
        return (userPurchases || []).filter(
            (p) => !p.expires_at || new Date(p.expires_at) > currentNow
        );
    }, [userPurchases, expiryTick]);

    // Helper pengecekan hak akses buku (memperhitungkan masa sewa time-based)
    const hasBookAccess = (bookSlug, isBookFree = false) => {
        if (isBookFree) return true;
        if (isProActive) return true;

        const purchase = userPurchases.find(p => p.book_slug === bookSlug);
        if (!purchase) return false;

        // Jika tidak ada expires_at -> Akses seumur hidup (Lifetime)
        if (!purchase.expires_at) return true;

        // Jika ada expires_at -> Harus lebih besar dari waktu sekarang
        return new Date(purchase.expires_at) > new Date();
    };

    // Helper untuk mengambil detail status sewa & sisa waktu
    const getRentalStatus = (bookSlug) => {
        const currentDate = new Date();

        // 1. Cek VIP All-Access
        if (profile?.is_pro) {
            if (!profile.pro_expires_at) {
                return {
                    hasAccess: true,
                    isVIP: true,
                    isLifetime: true,
                    badgeText: 'VIP Akses Penuh (Selamanya)',
                    daysRemaining: 9999,
                    isExpiringSoon: false
                };
            }
            const vipExpires = new Date(profile.pro_expires_at);
            if (vipExpires > currentDate) {
                const diffMs = vipExpires - currentDate;
                const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
                const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
                const badgeText = diffHours <= 24 
                    ? `VIP Aktif (Sisa ${diffHours} jam)` 
                    : `VIP Aktif (Sisa ${diffDays} hari)`;
                return {
                    hasAccess: true,
                    isVIP: true,
                    isLifetime: false,
                    expiresAt: vipExpires,
                    badgeText,
                    daysRemaining: diffDays,
                    daysLeft: diffDays,
                    hoursRemaining: diffHours,
                    isExpiringSoon: diffDays <= 2
                };
            }
        }

        // 2. Cek Sewa Spesifik Kitab
        const purchase = userPurchases.find(p => p.book_slug === bookSlug);
        if (!purchase) {
            return { hasAccess: false, badgeText: null };
        }

        if (!purchase.expires_at) {
            return {
                hasAccess: true,
                isVIP: false,
                isLifetime: true,
                badgeText: 'Akses Penuh Selamanya',
                daysRemaining: 9999,
                isExpiringSoon: false
            };
        }

        const expiresDate = new Date(purchase.expires_at);
        if (expiresDate > currentDate) {
            const diffMs = expiresDate - currentDate;
            const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
            const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
            const badgeText = diffHours <= 24 
                ? `Sisa Sewa: ${diffHours} jam lagi` 
                : `Sisa Sewa: ${diffDays} hari lagi`;

            return {
                hasAccess: true,
                isVIP: false,
                isLifetime: false,
                expiresAt: expiresDate,
                badgeText,
                daysRemaining: diffDays,
                daysLeft: diffDays,
                hoursRemaining: diffHours,
                isExpiringSoon: diffDays <= 2
            };
        }

        return {
            hasAccess: false,
            isExpired: true,
            expiresAt: expiresDate,
            badgeText: 'Masa Sewa Telah Berakhir'
        };
    };

    const value = {
        user,
        profile,
        userPurchases: activeUserPurchases,
        unlockedBooks,
        isPro: isProActive,
        isAdmin,
        isLoading,
        isSupabaseConfigured,
        signInWithGoogle,
        signOut,
        hasBookAccess,
        getRentalStatus,
        refreshUserData: () => user && fetchUserData(user.id)
    };

    return (
        <AuthContext.Provider value={value}>
            {children}

            {/* Modal Peringatan Login di Perangkat Lain */}
            {kickedModal.isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-card text-card-foreground border border-border max-w-sm w-full p-6 rounded-2xl shadow-2xl text-center space-y-4">
                        <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center text-2xl font-bold">
                            ⚠️
                        </div>
                        <h3 className="text-lg font-bold text-foreground">Sesi Berpindah Perangkat</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            {kickedModal.message}
                        </p>
                        <button
                            onClick={() => setKickedModal({ isOpen: false, message: '' })}
                            className="w-full py-2.5 px-4 bg-primary text-primary-foreground text-xs font-bold rounded-xl hover:bg-primary/90 transition"
                        >
                            Saya Mengerti
                        </button>
                    </div>
                </div>
            )}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth harus digunakan di dalam AuthProvider');
    }
    return context;
};
