/**
 * Utilitas Hierarki & Penomoran Bab / Sub-bab (Pasal) & Artikel Mandiri (MDX)
 * Mendukung pemindahan hierarki cerdas (Group-Aware Move) sehingga Bab Mandiri
 * bisa naik/turun melewati Bab Induk beserta seluruh sub-babnya secara utuh.
 */

export function computeChapterNumbers(rawChapters = []) {
    if (!rawChapters || !rawChapters.length) return [];

    const rawList = [...rawChapters];

    // 1. Kumpulkan grup Bab Induk dan Sub-babnya
    const subChaptersMap = {};
    const topLevelList = [];
    const orphanSubChapters = [];

    // Indeks seluruh pengidentifikasi Bab Induk
    const parentGroupIds = new Set();
    rawList.forEach(c => {
        if (c.isParent) {
            const gid = c.groupId || c.chapterSlug || c.id;
            if (gid) parentGroupIds.add(gid);
            if (c.chapterSlug) parentGroupIds.add(c.chapterSlug);
            if (c.id) parentGroupIds.add(c.id);
        }
    });

    rawList.forEach(c => {
        const gid = c.groupId;
        // Hanya anggap sebagai sub-bab jika memiliki groupId dan groupId tersebut terdaftar pada Bab Induk
        const hasValidParent = Boolean(c.isSubChapter && gid && parentGroupIds.has(gid));

        if (hasValidParent) {
            if (!subChaptersMap[gid]) subChaptersMap[gid] = [];
            subChaptersMap[gid].push(c);
        } else {
            // Bab mandiri, artikel MDX mandiri, atau bab induk
            topLevelList.push({
                ...c,
                isSubChapter: false
            });
        }
    });

    // 2. Susun daftar terstruktur: seluruh Sub-bab otomatis berada tepat di bawah Bab Induknya
    const structured = [];
    topLevelList.forEach(parent => {
        structured.push(parent);
        if (parent.isParent) {
            const gid = parent.groupId || parent.chapterSlug || parent.id;
            const children = [
                ...(subChaptersMap[gid] || []),
                ...(parent.chapterSlug && parent.chapterSlug !== gid ? (subChaptersMap[parent.chapterSlug] || []) : []),
                ...(parent.id && parent.id !== gid && parent.id !== parent.chapterSlug ? (subChaptersMap[parent.id] || []) : [])
            ];
            // Hilangkan duplikat jika ada
            const uniqueChildren = [...new Map(children.map(ch => [ch.id || ch.chapterSlug, ch])).values()];
            uniqueChildren.forEach(child => structured.push(child));
        }
    });

    // Masukkan orphan sub-bab jika ada (fallback)
    orphanSubChapters.forEach(child => structured.push({
        ...child,
        isSubChapter: false
    }));

    // 3. Hitung penomoran hierarki natural (1, 2, 2.1, 2.2, 3)
    let mainCounter = 0;
    let subCounter = 0;
    let currentGroupId = null;

    return structured.map((chap, idx) => {
        const isSubChapter = Boolean(chap.isSubChapter);
        const isParent = Boolean(chap.isParent);
        const groupId = chap.groupId || (isParent ? (chap.chapterSlug || chap.id) : null);

        let displayNumber = "";
        let depth = 0;

        if (isSubChapter) {
            depth = 1;
            if (currentGroupId === groupId && currentGroupId !== null) {
                subCounter++;
            } else {
                currentGroupId = groupId;
                if (mainCounter === 0) mainCounter = 1;
                subCounter++;
            }
            displayNumber = mainCounter + "." + subCounter;
        } else if (isParent) {
            mainCounter++;
            subCounter = 0;
            currentGroupId = groupId;
            displayNumber = String(mainCounter);
            depth = 0;
        } else {
            mainCounter++;
            subCounter = 0;
            currentGroupId = null;
            displayNumber = String(mainCounter);
            depth = 0;
        }

        return {
            ...chap,
            displayNumber,
            depth,
            isParent,
            isSubChapter,
            groupId,
            chapterIndex: idx + 1,
            order: idx + 1
        };
    });
}

/**
 * Pemindahan Hierarkis Cerdas (Group-Aware Reordering)
 * Memungkinkan bab mandiri/artikel MDX melompati seluruh blok bab induk beserta sub-babnya,
 * dan menjaga agar bab induk berpindah bersama seluruh sub-bab di bawahnya.
 */
export function moveHierarchicalItem(structuredList = [], fromIdx, direction) {
    // direction: -1 (NAIK) atau +1 (TURUN)
    if (fromIdx < 0 || fromIdx >= structuredList.length) return structuredList;
    const item = structuredList[fromIdx];
    if (!item) return structuredList;

    // Cek apakah item benar-benar sub-bab yang terikat ke bab induk yang ada di list
    const hasParentInList = Boolean(item.isSubChapter && item.groupId && structuredList.some(p => p.isParent && (p.groupId === item.groupId || p.chapterSlug === item.groupId || p.id === item.groupId)));

    if (hasParentInList) {
        // Pindahkan sub-bab di antara sesama sub-bab dari bab induk yang sama
        const targetIdx = fromIdx + direction;
        if (targetIdx < 0 || targetIdx >= structuredList.length) return structuredList;
        const targetItem = structuredList[targetIdx];
        
        if (targetItem.isSubChapter && targetItem.groupId === item.groupId) {
            const copy = [...structuredList];
            const [moved] = copy.splice(fromIdx, 1);
            copy.splice(targetIdx, 0, moved);
            return copy.map((c, i) => ({ ...c, chapterIndex: i + 1, order: i + 1 }));
        }
        return structuredList;
    }

    // Bab Mandiri, Artikel MDX Mandiri, atau Bab Induk
    let unitLength = 1;
    if (item.isParent) {
        const pGid = item.groupId || item.chapterSlug || item.id;
        for (let i = fromIdx + 1; i < structuredList.length; i++) {
            if (structuredList[i].isSubChapter && structuredList[i].groupId === pGid) {
                unitLength++;
            } else {
                break;
            }
        }
    }

    if (direction === -1) {
        // Bergerak ke ATAS
        if (fromIdx === 0) return structuredList;
        // Cari posisi awal dari bab utama sebelumnya di atas (bukan sub-bab)
        let prevUnitStart = fromIdx - 1;
        while (prevUnitStart > 0 && structuredList[prevUnitStart].isSubChapter) {
            prevUnitStart--;
        }
        const copy = [...structuredList];
        const extractedUnit = copy.splice(fromIdx, unitLength);
        copy.splice(prevUnitStart, 0, ...extractedUnit);
        return copy.map((c, i) => ({ ...c, chapterIndex: i + 1, order: i + 1 }));
    } else if (direction === 1) {
        // Bergerak ke BAWAH
        const nextIdx = fromIdx + unitLength;
        if (nextIdx >= structuredList.length) return structuredList;
        const nextItem = structuredList[nextIdx];
        let nextUnitLength = 1;
        if (nextItem.isParent) {
            const nextGid = nextItem.groupId || nextItem.chapterSlug || nextItem.id;
            for (let i = nextIdx + 1; i < structuredList.length; i++) {
                if (structuredList[i].isSubChapter && structuredList[i].groupId === nextGid) {
                    nextUnitLength++;
                } else {
                    break;
                }
            }
        }
        const copy = [...structuredList];
        const extractedUnit = copy.splice(fromIdx, unitLength);
        copy.splice(fromIdx + nextUnitLength, 0, ...extractedUnit);
        return copy.map((c, i) => ({ ...c, chapterIndex: i + 1, order: i + 1 }));
    }

    return structuredList;
}

/**
 * Cek apakah tombol panah Naik / Turun dapat diklik untuk item tertentu
 */
export function canMoveHierarchical(structuredList = [], idx, direction) {
    if (idx < 0 || idx >= structuredList.length) return false;
    const item = structuredList[idx];
    if (!item) return false;

    // Cek apakah item benar-benar sub-bab yang terikat ke bab induk yang ada di list
    const hasParentInList = Boolean(item.isSubChapter && item.groupId && structuredList.some(p => p.isParent && (p.groupId === item.groupId || p.chapterSlug === item.groupId || p.id === item.groupId)));

    if (hasParentInList) {
        const targetIdx = idx + direction;
        if (targetIdx < 0 || targetIdx >= structuredList.length) return false;
        const target = structuredList[targetIdx];
        return Boolean(target && target.isSubChapter && target.groupId === item.groupId);
    }

    if (direction === -1) {
        return idx > 0;
    } else if (direction === 1) {
        let unitLength = 1;
        if (item.isParent) {
            const pGid = item.groupId || item.chapterSlug || item.id;
            for (let i = idx + 1; i < structuredList.length; i++) {
                if (structuredList[i].isSubChapter && structuredList[i].groupId === pGid) {
                    unitLength++;
                } else {
                    break;
                }
            }
        }
        return idx + unitLength < structuredList.length;
    }
    return false;
}

/**
 * Memindahkan item ke nomor urutan tertentu (1-indexed).
 * Menggeser item di nomor tujuan ke bawahnya.
 */
export function moveItemToOrder(list = [], fromIdx, targetOrderNum) {
    if (!list || !list.length) return list;
    const targetOrder = parseInt(targetOrderNum, 10);
    if (isNaN(targetOrder)) return list;

    const clampedTargetOrder = Math.max(1, Math.min(list.length, targetOrder));
    const targetIdx = clampedTargetOrder - 1;
    if (targetIdx === fromIdx) return list;

    const item = list[fromIdx];
    if (!item) return list;

    let unitLength = 1;
    if (item.isParent) {
        const pGid = item.groupId || item.chapterSlug || item.id;
        for (let i = fromIdx + 1; i < list.length; i++) {
            if (list[i].isSubChapter && list[i].groupId === pGid) {
                unitLength++;
            } else {
                break;
            }
        }
    }

    const copy = [...list];
    const extracted = copy.splice(fromIdx, unitLength);

    let insertIdx = targetIdx;
    if (fromIdx < targetIdx) {
        insertIdx = Math.max(0, targetIdx - (unitLength - 1));
    }

    copy.splice(insertIdx, 0, ...extracted);
    return computeChapterNumbers(copy);
}

/**
 * Kandidat Bab Induk untuk Dropdown
 */
export function getParentCandidates(allLessons = [], currentLessonId = null, currentBookSlug = null) {
    const bookLessons = allLessons.filter(l => 
        (!currentBookSlug || (l.bookSlug || '').trim().toLowerCase() === (currentBookSlug || '').trim().toLowerCase()) &&
        (!currentLessonId || (l.id !== currentLessonId && l.chapterSlug !== currentLessonId))
    );

    const numbered = computeChapterNumbers(bookLessons);
    return numbered.filter(l => Boolean(l.isParent));
}

export function buildChapterTree(chapters = []) {
    const numbered = computeChapterNumbers(chapters);
    const tree = [];
    const groupMap = {};

    numbered.forEach(chap => {
        if (!chap.isSubChapter) {
            const node = { ...chap, children: [] };
            tree.push(node);
            if (chap.groupId) {
                groupMap[chap.groupId] = node;
            }
        } else {
            if (chap.groupId && groupMap[chap.groupId]) {
                groupMap[chap.groupId].children.push(chap);
            } else if (tree.length > 0) {
                tree[tree.length - 1].children.push(chap);
            } else {
                tree.push({ ...chap, children: [] });
            }
        }
    });

    return tree;
}

/**
 * Menghasilkan slug stabil untuk identifikasi dan navigasi bab
 */
export function getChapterSlug(chapter) {
    if (!chapter) return '';
    const raw = chapter.chapterSlug || chapter.title || '';
    const clean = raw
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return clean || String(chapter.order || chapter.chapterIndex || '0');
}

/**
 * Mencocokkan bab dengan query identifier (slug, title, id, legacy id)
 */
export function matchChapter(chapter, query) {
    if (!chapter || !query) return false;
    const cleanQuery = String(query).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const chapterSlug = getChapterSlug(chapter);
    const legacySlug = (chapter.title || '').replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();

    return (
        chapterSlug === cleanQuery ||
        legacySlug === cleanQuery ||
        (chapter.chapterSlug && chapter.chapterSlug.toLowerCase() === cleanQuery) ||
        (chapter.id && String(chapter.id).toLowerCase() === cleanQuery) ||
        (chapter.title && chapter.title.toLowerCase() === String(query).toLowerCase().trim())
    );
}
