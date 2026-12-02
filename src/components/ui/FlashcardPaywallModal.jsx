import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Lock, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { AppContext } from '../../contexts/AppContext';

const FlashcardPaywallModal = ({
    isOpen,
    onClose,
    bookTitle = '',
    onNavigateAway,
    onDisablePopup,
}) => {
    const navigate = useNavigate();
    const { user, signInWithGoogle } = useAuth();
    const { settings, updateSettings } = useContext(AppContext);

    if (!isOpen) return null;

    const isPopupEnabled = settings?.enableFlashcardPopup !== false;

    const handleDisablePopup = () => {
        updateSettings({ enableFlashcardPopup: false });
        if (onDisablePopup) onDisablePopup();
        onClose();
    };

    return (
        <div
            className="fixed inset-0 z-[170] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in"
            onClick={onClose}
        >
            <div
                className="bg-card text-card-foreground border border-border rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4 relative"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-3 right-3 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                    aria-label="Tutup"
                >
                    <X className="w-4 h-4" />
                </button>
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 mx-auto flex items-center justify-center">
                    {user ? <Crown className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
                </div>
                <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-foreground">
                        Flashcard Eksklusif VIP & Sewa/Beli Kitab
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        {user
                            ? `Fitur simpan & muroja'ah flashcard pada kitab "${bookTitle || 'ini'}" khusus untuk pelanggan VIP atau penyewa/pembeli kitab ini.`
                            : 'Masuk akun Google terlebih dahulu, lalu aktifkan paket VIP atau sewa/beli kitab ini untuk menggunakan fitur Flashcard.'}
                    </p>
                </div>
                <div className="flex flex-col gap-2 pt-1">
                    {!user && (
                        <button
                            type="button"
                            onClick={() => {
                                onClose();
                                if (onNavigateAway) onNavigateAway();
                                signInWithGoogle();
                            }}
                            className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors cursor-pointer"
                        >
                            Masuk dengan Google
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            if (onNavigateAway) onNavigateAway();
                            navigate('/katalog');
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                        Lihat Paket VIP & Sewa/Beli Kitab
                    </button>
                    {isPopupEnabled && (
                        <button
                            type="button"
                            onClick={handleDisablePopup}
                            className="w-full py-2 px-4 rounded-xl bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground text-[11px] font-semibold transition-colors cursor-pointer border border-border/60"
                        >
                            Non-aktifkan Pop-up Ikon Flashcard
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FlashcardPaywallModal;
