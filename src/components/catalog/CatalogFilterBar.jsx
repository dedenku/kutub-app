import React from 'react';
import { Search } from 'lucide-react';

export const CatalogFilterBar = ({
    fans,
    selectedFan,
    onSelectFan,
    searchQuery,
    onSearchChange
}) => {
    return (
        <div className="space-y-4 pt-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                {/* Chip Fan Pilihan */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {fans.map(fan => (
                        <button
                            type="button"
                            key={fan}
                            onClick={() => onSelectFan(fan)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border cursor-pointer ${
                                selectedFan === fan
                                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                                    : 'bg-card text-foreground/80 border-border hover:bg-muted'
                            }`}
                        >
                            {fan}
                        </button>
                    ))}
                </div>

                {/* Input Pencarian */}
                <div className="relative flex items-center min-w-[260px]">
                    <Search className="absolute left-3.5 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Cari kitab atau muallif..."
                        className="w-full pl-10 pr-4 py-2 rounded-xl bg-card text-foreground text-xs border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-xs outline-hidden transition-all"
                    />
                </div>
            </div>
        </div>
    );
};

export default CatalogFilterBar;
