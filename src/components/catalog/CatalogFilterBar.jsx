import React from 'react';
import { Search } from 'lucide-react';
import { FanFilterButton, BookViewModeToggle } from '../book/BookFilterControls';

export const CatalogFilterBar = ({
    fans,
    selectedFan,
    onSelectFan,
    searchQuery,
    onSearchChange,
    viewMode = 'detail',
    onChangeViewMode,
}) => {
    return (
        <div className="pt-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {/* Input Pencarian */}
                <div className="relative flex items-center flex-1 sm:max-w-sm">
                    <Search className="absolute left-3.5 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Cari kitab atau muallif..."
                        className="w-full pl-10 pr-4 py-2 rounded-xl bg-card text-foreground text-xs border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-xs outline-hidden transition-all"
                    />
                </div>

                {/* Dropdown Dialog Filter Fan & Toggle Tampilan */}
                <div className="flex items-center justify-between sm:justify-end gap-2">
                    <FanFilterButton
                        fans={fans}
                        selectedFan={selectedFan}
                        onSelectFan={onSelectFan}
                    />
                    {onChangeViewMode && (
                        <BookViewModeToggle
                            viewMode={viewMode}
                            onChangeViewMode={onChangeViewMode}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default CatalogFilterBar;
