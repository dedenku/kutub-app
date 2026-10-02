import {
    Heading1,
    Heading2,
    Heading3,
    Bold,
    Italic,
    Strikethrough,
    List,
    ListOrdered,
    Quote,
    Table,
    Code,
    Minus,
    Undo2,
    Redo2,
    Sparkles,
    BookMarked,
    Scale,
    AlertTriangle
} from 'lucide-react';

export const COMMANDS = {
    undo: {
        id: 'undo',
        icon: Undo2,
        label: 'Undo',
        shortcut: 'Mod+Z',
        run: (cmds) => cmds.undo()
    },
    redo: {
        id: 'redo',
        icon: Redo2,
        label: 'Redo',
        shortcut: 'Mod+Y',
        run: (cmds) => cmds.redo()
    },
    h1: {
        id: 'h1',
        icon: Heading1,
        label: 'Judul 1 (H1)',
        shortcut: 'Mod+Alt+1',
        run: (cmds) => cmds.toggleLinePrefix('# ', 'Judul Utama')
    },
    h2: {
        id: 'h2',
        icon: Heading2,
        label: 'Judul 2 (H2 / Fasal)',
        shortcut: 'Mod+Alt+2',
        run: (cmds) => cmds.toggleLinePrefix('## ', 'Judul Fasal/Sub-bab')
    },
    h3: {
        id: 'h3',
        icon: Heading3,
        label: 'Judul 3 (H3 / Poin)',
        shortcut: 'Mod+Alt+3',
        run: (cmds) => cmds.toggleLinePrefix('### ', 'Poin Bahasan')
    },
    bold: {
        id: 'bold',
        icon: Bold,
        label: 'Tebal (Bold)',
        shortcut: 'Mod+B',
        run: (cmds) => cmds.wrapSelection('**', '**', 'teks tebal')
    },
    italic: {
        id: 'italic',
        icon: Italic,
        label: 'Miring (Italic)',
        shortcut: 'Mod+I',
        run: (cmds) => cmds.wrapSelection('*', '*', 'teks miring')
    },
    strike: {
        id: 'strike',
        icon: Strikethrough,
        label: 'Coret (Strikethrough)',
        shortcut: 'Mod+Shift+X',
        run: (cmds) => cmds.wrapSelection('~~', '~~', 'teks coret')
    },
    ul: {
        id: 'ul',
        icon: List,
        label: 'Daftar Butir (Unordered List)',
        shortcut: 'Mod+Shift+8',
        run: (cmds) => cmds.toggleLinePrefix('- ', 'Poin daftar')
    },
    ol: {
        id: 'ol',
        icon: ListOrdered,
        label: 'Daftar Nomor (Ordered List)',
        shortcut: 'Mod+Shift+7',
        run: (cmds) => cmds.toggleLinePrefix('1. ', 'Poin bernomor')
    },
    quote: {
        id: 'quote',
        icon: Quote,
        label: 'Kutipan / Catatan',
        run: (cmds) => cmds.toggleLinePrefix('> ', 'Teks kutipan')
    },
    arabicQuote: {
        id: 'arabicQuote',
        label: '«» Arab',
        title: 'Sisipkan Kutipan Arab',
        className: 'text-primary font-bold text-xs px-2',
        run: (cmds) => cmds.insertBlock('> قَالَ الشَّيْخُ: نَصُّ الْحَدِيْثِ أَوِ الْمَتْنِ\n')
    },
    faidah: {
        id: 'faidah',
        icon: Sparkles,
        label: 'Faedah',
        title: 'Kotak Faedah Hukum & Kaidah ([!FAIDAH])',
        className: 'text-emerald-600 dark:text-emerald-400 font-bold text-xs px-2',
        run: (cmds) => cmds.insertBlock('> [!FAIDAH]\n> Catatan faidah hukum atau kaidah pokok.\n')
    },
    dalil: {
        id: 'dalil',
        icon: BookMarked,
        label: 'Dalil',
        title: 'Kotak Dalil & Rujukan ([!DALIL])',
        className: 'text-amber-600 dark:text-amber-400 font-bold text-xs px-2',
        run: (cmds) => cmds.insertBlock('> [!DALIL]\n> Dalil pokok atau hadits pendukung.\n')
    },
    khilaf: {
        id: 'khilaf',
        icon: Scale,
        label: 'Khilaf',
        title: 'Kotak Perbedaan Pendapat Ulama ([!KHILAF])',
        className: 'text-purple-600 dark:text-purple-400 font-bold text-xs px-2',
        run: (cmds) => cmds.insertBlock('> [!KHILAF]\n> Uraian perbedaan pendapat para fuqaha.\n')
    },
    tanbih: {
        id: 'tanbih',
        icon: AlertTriangle,
        label: 'Tanbih',
        title: 'Kotak Peringatan / Perhatian ([!TANBIH])',
        className: 'text-rose-600 dark:text-rose-400 font-bold text-xs px-2',
        run: (cmds) => cmds.insertBlock('> [!TANBIH]\n> Peringatan penting atau syarat sah.\n')
    },
    table: {
        id: 'table',
        icon: Table,
        label: 'Sisipkan Tabel Matriks GFM',
        run: (cmds) => cmds.insertBlock('| Kolom 1 | Kolom 2 | Kolom 3 |\n| :--- | :--- | :--- |\n| Data 1 | Data 2 | Data 3 |\n')
    },
    code: {
        id: 'code',
        icon: Code,
        label: 'Kode / Istilah Khusus',
        shortcut: 'Mod+E',
        run: (cmds) => cmds.wrapSelection('`', '`', 'istilah')
    },
    hr: {
        id: 'hr',
        icon: Minus,
        label: 'Garis Pemisah Horizontal',
        run: (cmds) => cmds.insertBlock('\n---\n\n')
    }
};

export const ARABIC_HONORIFICS = [
    { label: 'ﷺ', text: 'ﷺ', desc: 'Shallallahu alaihi wasallam' },
    { label: 'ﷻ', text: 'ﷻ', desc: 'Jalla Jalaaluh' },
    { label: 'رضي الله عنه', text: 'رَضِيَ اللهُ عَنْهُ', desc: 'Radhiyallahu anhu' },
    { label: 'رحمه الله', text: 'رَحِمَهُ اللهُ', desc: 'Rahimahullah' },
    { label: 'عليه السلام', text: 'عَلَيْهِ السَّلَامُ', desc: 'Alaihissalam' },
    { label: 'حفظه الله', text: 'حَفِظَهُ اللهُ', desc: 'Hafizhahullah' }
];
