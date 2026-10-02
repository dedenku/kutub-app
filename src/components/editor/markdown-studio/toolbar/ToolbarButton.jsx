import React from 'react';

const ToolbarButton = ({ command, onClick }) => {
    if (!command) return null;
    const Icon = command.icon;

    return (
        <button
            type="button"
            onClick={onClick}
            title={command.title || command.label}
            aria-label={command.label}
            className={`p-1.5 rounded-xl hover:bg-muted text-foreground transition cursor-pointer flex items-center gap-1 ${command.className || ''}`}
        >
            {Icon && <Icon size={14} />}
            {command.label && !Icon && <span>{command.label}</span>}
        </button>
    );
};

export default ToolbarButton;
