/**
 * Utilitas Hierarki & Penomoran Bab / Sub-bab (Pasal)
 * Menghitung nomor bab secara dinamis (1, 2, 2.1, 2.2, 3) dari relasi is_parent, group_id, dan is_sub_chapter
 */

export function computeChapterNumbers(chapters = []) {
    let mainCounter = 0;
    let subCounter = 0;
    let currentGroupId = null;

    return chapters.map((chap) => {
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
            groupId
        };
    });
}

export function getParentCandidates(allLessons = [], currentLessonId = null, currentBookSlug = null) {
    const bookLessons = allLessons.filter(l => 
        (!currentBookSlug || l.bookSlug === currentBookSlug) &&
        (!currentLessonId || (l.id !== currentLessonId && l.chapterSlug !== currentLessonId))
    );

    const numbered = computeChapterNumbers(bookLessons);
    return numbered.filter(l => !l.isSubChapter);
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