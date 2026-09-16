import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [unlockedBooks, setUnlockedBooks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch user profile & user purchases
    const fetchUserData = async (userId) => {
        if (!supabase || !userId) return;

        try {
            // 1. Ambil data profil
            const { data: profileData, error: profileErr } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            if (profileData && !profileErr) {
                setProfile(profileData);
            }

            // 2. Ambil data kitab yang sudah dibeli / dibuka aksesnya
            const { data: purchases, error: purchaseErr } = await supabase
                .from('user_book_access')
                .select('book_slug')
                .eq('user_id', userId);

            if (purchases && !purchaseErr) {
                setUnlockedBooks(purchases.map(p => p.book_slug));
            }
        } catch (err) {
            console.warn('Gagal memuat profil pengguna dari Supabase:', err);
        }
    };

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
                await fetchUserData(currentUser.id);
            } else {
                setProfile(null);
                setUnlockedBooks([]);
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
            setUnlockedBooks([]);
        } catch (error) {
            console.error('Error saat logout:', error);
        }
    };

    // Helper pengecekan hak akses buku
    const isPro = Boolean(profile?.is_pro);

    const hasBookAccess = (bookSlug, isBookFree = false) => {
        if (isBookFree) return true;
        if (isPro) return true;
        if (unlockedBooks.includes(bookSlug)) return true;
        return false;
    };

    const value = {
        user,
        profile,
        unlockedBooks,
        isPro,
        isLoading,
        isSupabaseConfigured,
        signInWithGoogle,
        signOut,
        hasBookAccess,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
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
