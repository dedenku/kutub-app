import { supabase } from '../lib/supabaseClient';

/**
 * Mengambil setelan aplikasi publik dari Supabase (public.app_settings)
 * File ini dipisahkan dari adminService agar halaman publik/katalog tidak
 * menarik seluruh dependensi dan bundle admin.
 */
export const fetchAppSettings = async () => {
    try {
        const { data, error } = await supabase
            .from('app_settings')
            .select('*')
            .eq('key', 'general')
            .single();

        if (error || !data) {
            const local = localStorage.getItem('kutub_admin_settings');
            return local ? JSON.parse(local) : null;
        }

        return data.value;
    } catch (err) {
        console.error('Error fetching app settings:', err);
        const local = localStorage.getItem('kutub_admin_settings');
        return local ? JSON.parse(local) : null;
    }
};
