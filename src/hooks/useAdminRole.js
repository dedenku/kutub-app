import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/AuthContext';

export const useAdminRole = () => {
    const { user, isLoading: authLoading } = useAuth();
    const [adminData, setAdminData] = useState(() => {
        try {
            const cached = sessionStorage.getItem('kutub_admin_role_cache');
            return cached ? JSON.parse(cached) : null;
        } catch {
            return null;
        }
    });
    
    const [loading, setLoading] = useState(() => {
        try {
            return !sessionStorage.getItem('kutub_admin_role_cache');
        } catch {
            return true;
        }
    });
    const [error, setError] = useState(null);
    const lastCheckedUserIdRef = useRef(null);

    const checkAdminStatus = useCallback(async (isSilent = false) => {
        if (!user) {
            setAdminData(null);
            setLoading(false);
            sessionStorage.removeItem('kutub_admin_role_cache');
            return;
        }

        if (!isSilent && !adminData) {
            setLoading(true);
        }

        try {
            const { data, error: err } = await supabase
                .from('admin_users')
                .select('*')
                .eq('user_id', user.id)
                .eq('is_active', true)
                .maybeSingle();

            if (err) {
                console.warn('admin_users check notice:', err.message);
            }

            // admin_users adalah Single Source of Truth untuk Admin
            const result = (data && data.is_active) ? data : null;

            setAdminData(result);
            if (result) {
                sessionStorage.setItem('kutub_admin_role_cache', JSON.stringify(result));
            } else {
                sessionStorage.removeItem('kutub_admin_role_cache');
            }
        } catch (e) {
            console.error('Failed to check admin role:', e);
            setError(e);
            setAdminData(null);
            sessionStorage.removeItem('kutub_admin_role_cache');
        } finally {
            setLoading(false);
            lastCheckedUserIdRef.current = user.id;
        }
    }, [user?.id]);

    useEffect(() => {
        if (!authLoading) {
            const isAlreadyChecked = lastCheckedUserIdRef.current === user?.id;
            checkAdminStatus(isAlreadyChecked);
        }
    }, [user?.id, authLoading, checkAdminStatus]);

    const role = adminData?.role || (adminData?.is_active ? 'admin' : null);
    const isActive = Boolean(adminData && adminData.is_active);

    const isSuperAdmin = Boolean(isActive && role === 'super_admin');
    const isAdminBasic = Boolean(isActive && (role === 'admin_basic' || role === 'admin'));
    const isStudioEditor = Boolean(isActive && role === 'studio_editor');
    const isAdminStudio = Boolean(isActive && role === 'admin_studio');

    // Granular Capability Flags
    const canAccessAdmin = isSuperAdmin || isAdminBasic || isAdminStudio;
    const canAccessStudio = isSuperAdmin || isStudioEditor || isAdminStudio;
    const canManageTeam = isSuperAdmin;
    const canManageSettings = isSuperAdmin;
    const canViewFinance = isSuperAdmin;
    const canManageBlog = isSuperAdmin || isAdminStudio || Boolean(adminData?.can_manage_blog);

    return {
        adminUser: adminData,
        role,
        isActive,
        isAdmin: isActive,
        isSuperAdmin,
        isAdminBasic,
        isStudioEditor,
        isAdminStudio,
        canAccessAdmin,
        canAccessStudio,
        canManageTeam,
        canManageSettings,
        canViewFinance,
        canManageBlog,
        loading: (authLoading || loading) && !adminData,
        error,
        refreshRole: () => checkAdminStatus(false)
    };
};
