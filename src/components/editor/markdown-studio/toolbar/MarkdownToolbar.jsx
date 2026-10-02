import React from 'react';
import { COMMANDS } from './commands';
import ToolbarButton from './ToolbarButton';

const MarkdownToolbar = ({ commandList = [], commandsApi }) => {
    return (
        <div className="flex flex-wrap items-center gap-1 bg-background/80 p-1 rounded-2xl border border-border shadow-2xs">
            {commandList.map((item, idx) => {
                if (item === '|') {
                    return <div key={`sep-${idx}`} className="w-[1px] h-4 bg-border mx-1" />;
                }
                const cmd = COMMANDS[item];
                if (!cmd) return null;
                return (
                    <ToolbarButton
                        key={cmd.id}
                        command={cmd}
                        onClick={() => cmd.run(commandsApi)}
                    />
                );
            })}
        </div>
    );
};

export default MarkdownToolbar;
