const fs = require('fs');
const path = require('path');

const srcDir = 'd:\\\\A Enden\\\\APP-baca-kitab\\\\shadcn-globalcss-tailwind';
const indexCssPath = 'd:\\\\A Enden\\\\APP-baca-kitab\\\\sorogan-kitab\\\\src\\\\index.css';

const themes = ['neutral', 'blue', 'green', 'orange', 'red', 'rose', 'violet', 'yellow'];

let cssContent = '\n  /* --- SHADCN COLOR THEMES --- */\n';

themes.forEach(theme => {
    const filePath = path.join(srcDir, `${theme}.css`);
    let content = fs.readFileSync(filePath, 'utf-8');

    // Strip @layer base if exists
    content = content.replace(/@layer base\s*\{([\s\S]*)\}/, '$1');

    if (theme === 'neutral') {
        cssContent += `\n  /* DEFAULT: ${theme.toUpperCase()} */\n`;
        cssContent += content;
    } else {
        cssContent += `\n  /* THEME: ${theme.toUpperCase()} */\n`;
        // Replace :root with .theme-name
        content = content.replace(/:root\s*\{/g, `.theme-${theme} {`);
        // Replace .dark with .dark.theme-name
        content = content.replace(/\.dark\s*\{/g, `.dark.theme-${theme} {`);
        cssContent += content;
    }
});

let indexCss = fs.readFileSync(indexCssPath, 'utf-8');

const layerStart = indexCss.indexOf('@layer base {');
const endSplit = '/* Animasi Kustom Mode Tasykil';
const layerEndIndex = indexCss.lastIndexOf(endSplit);

if (layerStart !== -1 && layerEndIndex !== -1) {
    const startPart = indexCss.substring(0, layerStart);
    const endPart = indexCss.substring(layerEndIndex);
    const newCss = `${startPart}@layer base {${cssContent}\n}\n\n${endPart}`;
    fs.writeFileSync(indexCssPath, newCss);
    console.log('Successfully updated index.css');
} else {
    console.log('Failed to splice strings');
}
