import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAdminRole } from '../../hooks/useAdminRole';
import { ShieldAlert, ArrowLeft, Lock } from 'lucide-react';
import StudioRumuzEditor from '../../components/studio/StudioRumuzEditor';

const StudioRumuzPage = () => {
    const navigate = useNavigate();
    const { isSuperAdmin, isAdminStudio, role, loading } = useAdminRole();

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center space-y-4">
                <div className="w-10 h-10 border-3 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                <p className="text-xs text-muted-foreground font-medium">Memverifikasi wewenang Super Admin & Admin Studio...</p>
            </div>
        );
    }

    const hasAccess = isSuperAdmin || isAdminStudio;

    if (!hasAccess) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <div className="bg-card text-card-foreground border border-amber-500/30 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-fade-in">
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center shadow-inner">
                        <Lock className="w-7 h-7" />
                    </div>

                    <div className="space-y-1.5">
                        <h2 className="text-xl font-bold text-foreground">Wewenang Khusus Diperlukan</h2>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Pengelolaan Master Rumus Logat Nahwu &amp; Palet Cepat hanya dapat diakses oleh <strong className="text-foreground">Super Admin</strong> dan <strong className="text-foreground">Admin Studio</strong>.
                        </p>
                        <p className="text-[11px] text-muted-foreground/80 italic">
                            Peran akun Anda saat ini: <strong className="text-foreground">{role || 'Editor Biasa / Santri'}</strong>.
                        </p>
                    </div>

                    <div className="space-y-2.5 pt-2">
                        <Link
                            to="/studio"
                            className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Kembali ke Dashboard Studio</span>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground">
            <StudioRumuzEditor onBack={() => navigate('/studio')} />
        </div>
    );
};

export default StudioRumuzPage;
