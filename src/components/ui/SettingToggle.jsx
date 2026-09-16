import React from 'react';

const SettingToggle = ({ label, id, isChecked, onChange }) => (
    <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium leading-none cursor-pointer text-foreground">{label}</label>
        <label className="relative inline-flex items-center cursor-pointer ml-auto">
            <input type="checkbox" id={id} className="sr-only peer" checked={isChecked} onChange={onChange} />
            <div className="w-11 h-6 bg-input hover:bg-input/80 rounded-full peer peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-ring peer-focus:ring-offset-2 peer-focus:ring-offset-background peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-background after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
        </label>
    </div>
);

export default SettingToggle;