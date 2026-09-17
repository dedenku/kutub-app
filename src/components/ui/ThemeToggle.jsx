import React, { useContext } from 'react';
import { AppContext } from '../../contexts/AppContext';
import { Sun, Moon } from 'lucide-react';

const ThemeToggle = ({ className = "" }) => {
    const { theme, toggleTheme } = useContext(AppContext);

    return (
        <button
            onClick={toggleTheme}
            className={`p-2 rounded-xl text-foreground/80 hover:text-primary hover:bg-muted border border-border/60 transition-all flex items-center justify-center shadow-sm group ${className}`}
            title={`Beralih ke mode ${theme === 'light' ? 'gelap' : 'terang'}`}
            aria-label="Tombol Ganti Mode Gelap / Terang"
        >
            {theme === 'light' ? (
                <Moon className="w-4 h-4 text-slate-700 dark:text-slate-200 group-hover:scale-110 group-hover:rotate-12 transition-transform duration-200" />
            ) : (
                <Sun className="w-4 h-4 text-amber-400 group-hover:scale-110 group-hover:rotate-45 transition-transform duration-200" />
            )}
        </button>
    );
};

export default ThemeToggle;
