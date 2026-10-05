import React from 'react';

/**
 * Ikon Daftar Bernomor (list-ol.svg)
 */
export const ListOrderedIcon = ({ className = "w-4 h-4" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className={className} viewBox="0 0 16 16">
        <path fillRule="evenodd" d="M5 11.5a.5.5 0 0 1 .5-.5h9a.5.5 0 0 1 0 1h-9a.5.5 0 0 1-.5-.5m0-4a.5.5 0 0 1 .5-.5h9a.5.5 0 0 1 0 1h-9a.5.5 0 0 1-.5-.5m0-4a.5.5 0 0 1 .5-.5h9a.5.5 0 0 1 0 1h-9a.5.5 0 0 1-.5-.5"/>
        <path d="M1.713 11.865v-.474H2c.217 0 .363-.137.363-.317 0-.185-.158-.31-.361-.31-.223 0-.367.152-.373.31h-.59c.016-.467.373-.787.986-.787.588-.002.954.291.957.703a.595.595 0 0 1-.492.594v.033a.615.615 0 0 1 .569.631c.003.533-.502.8-1.051.8-.656 0-1-.37-1.008-.794h.582c.008.178.186.306.422.309.254 0 .424-.145.422-.35-.002-.195-.155-.348-.414-.348h-.3zm-.004-4.699h-.604v-.035c0-.408.295-.844.958-.844.583 0 .96.326.96.756 0 .389-.257.617-.476.848l-.537.572v.03h1.054V9H1.143v-.395l.957-.99c.138-.142.293-.304.293-.508 0-.18-.147-.32-.342-.32a.33.33 0 0 0-.342.338zM2.564 5h-.635V2.924h-.031l-.598.42v-.567l.629-.443h.635z"/>
    </svg>
);

/**
 * Ikon Daftar Polos / Tanpa Nomor (list.svg)
 */
export const ListUnorderedIcon = ({ className = "w-4 h-4" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className={className} viewBox="0 0 16 16">
        <path fillRule="evenodd" d="M2.5 12a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5m0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5m0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5"/>
    </svg>
);

/**
 * Ikon Buka Semua Bab (chevron-expand.svg)
 */
export const ChevronExpandIcon = ({ className = "w-4 h-4" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className={className} viewBox="0 0 16 16">
        <path fillRule="evenodd" d="M3.646 9.146a.5.5 0 0 1 .708 0L8 12.793l3.646-3.647a.5.5 0 0 1 .708.708l-4 4a.5.5 0 0 1-.708 0l-4-4a.5.5 0 0 1 0-.708m0-2.292a.5.5 0 0 0 .708 0L8 3.207l3.646 3.647a.5.5 0 0 0 .708-.708l-4-4a.5.5 0 0 0-.708 0l-4 4a.5.5 0 0 0 0 .708"/>
    </svg>
);

/**
 * Ikon Tutup Semua Bab (chevron-contract.svg)
 */
export const ChevronContractIcon = ({ className = "w-4 h-4" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className={className} viewBox="0 0 16 16">
        <path fillRule="evenodd" d="M3.646 13.854a.5.5 0 0 0 .708 0L8 10.207l3.646 3.647a.5.5 0 0 0 .708-.708l-4-4a.5.5 0 0 0-.708 0l-4 4a.5.5 0 0 0 0 .708m0-11.708a.5.5 0 0 1 .708 0L8 5.793l3.646-3.647a.5.5 0 0 1 .708.708l-4 4a.5.5 0 0 1-.708 0l-4-4a.5.5 0 0 1 0-.708"/>
    </svg>
);

/**
 * Tombol Sakelar Tunggal Format Daftar Bernomor / Polos dengan Animasi Transisi Halus
 */
export const AnimatedListSwitchButton = ({
    isOrdered = true,
    onToggle,
    size = "md",
    className = ""
}) => {
    const btnSize = size === "sm" ? "w-7 h-7" : "w-8 h-8";
    const iconSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";

    return (
        <button
            type="button"
            onClick={onToggle}
            title={isOrdered ? "Format: Bernomor (Klik untuk sembunyikan nomor bab)" : "Format: Polos (Klik untuk tampilkan nomor bab)"}
            aria-label={isOrdered ? "Sembunyikan nomor bab" : "Tampilkan nomor bab"}
            className={`relative ${btnSize} rounded-lg sm:rounded-xl flex items-center justify-center transition-all duration-300 border ${
                isOrdered
                    ? 'bg-background shadow-xs border-border text-primary'
                    : 'bg-muted/70 hover:bg-muted border-border text-muted-foreground hover:text-foreground'
            } active:scale-90 select-none overflow-hidden ${className}`}
        >
            <div className={`relative ${iconSize} flex items-center justify-center`}>
                <span
                    className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ease-out transform ${
                        isOrdered
                            ? 'opacity-100 scale-100 rotate-0'
                            : 'opacity-0 scale-50 -rotate-90 pointer-events-none'
                    }`}
                >
                    <ListOrderedIcon className={iconSize} />
                </span>
                <span
                    className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ease-out transform ${
                        !isOrdered
                            ? 'opacity-100 scale-100 rotate-0'
                            : 'opacity-0 scale-50 rotate-90 pointer-events-none'
                    }`}
                >
                    <ListUnorderedIcon className={iconSize} />
                </span>
            </div>
        </button>
    );
};

/**
 * Tombol Sakelar Tunggal Buka / Tutup Semua Sub-bab dengan Animasi Transisi Halus
 */
export const AnimatedChevronSwitchButton = ({
    isExpanded = false,
    onToggle,
    size = "md",
    className = ""
}) => {
    const btnSize = size === "sm" ? "w-7 h-7" : "w-8 h-8";
    const iconSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";

    return (
        <button
            type="button"
            onClick={onToggle}
            title={isExpanded ? "Tutup Semua Sub-bab" : "Buka Semua Sub-bab"}
            aria-label={isExpanded ? "Tutup Semua Sub-bab" : "Buka Semua Sub-bab"}
            className={`relative ${btnSize} rounded-lg sm:rounded-xl flex items-center justify-center transition-all duration-300 border ${
                isExpanded
                    ? 'bg-background shadow-xs border-border text-primary'
                    : 'bg-muted/70 hover:bg-muted border-border text-muted-foreground hover:text-foreground'
            } active:scale-90 select-none overflow-hidden ${className}`}
        >
            <div className={`relative ${iconSize} flex items-center justify-center`}>
                <span
                    className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ease-out transform ${
                        isExpanded
                            ? 'opacity-100 scale-100 rotate-0'
                            : 'opacity-0 scale-50 -rotate-90 pointer-events-none'
                    }`}
                >
                    <ChevronContractIcon className={iconSize} />
                </span>
                <span
                    className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ease-out transform ${
                        !isExpanded
                            ? 'opacity-100 scale-100 rotate-0'
                            : 'opacity-0 scale-50 rotate-90 pointer-events-none'
                    }`}
                >
                    <ChevronExpandIcon className={iconSize} />
                </span>
            </div>
        </button>
    );
};
