const HISTORY_KEY = 'sorogan_erab_quiz_history_v1';

export function loadQuizHistory() {
  if (typeof window === 'undefined') return { words: {}, topics: {} };
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return { words: {}, topics: {} };
    const parsed = JSON.parse(raw);
    return {
      words: parsed?.words && typeof parsed.words === 'object' ? parsed.words : {},
      topics: parsed?.topics && typeof parsed.topics === 'object' ? parsed.topics : {},
    };
  } catch {
    return { words: {}, topics: {} };
  }
}

export function recordQuizAnswers(userAnswers = []) {
  if (typeof window === 'undefined' || !Array.isArray(userAnswers) || userAnswers.length === 0) return;
  const hist = loadQuizHistory();
  const now = Date.now();

  for (const ans of userAnswers) {
    const norm = ans?.normalizedWord;
    if (norm) {
      const prevW = hist.words[norm] || { wrong: 0, right: 0, lastAt: 0 };
      hist.words[norm] = {
        wrong: prevW.wrong + (ans.isCorrect ? 0 : 1),
        right: prevW.right + (ans.isCorrect ? 1 : 0),
        lastAt: now,
      };
    }
    const topic = ans?.concept || ans?.type;
    if (topic) {
      const prevT = hist.topics[topic] || { wrong: 0, right: 0 };
      hist.topics[topic] = {
        wrong: prevT.wrong + (ans.isCorrect ? 0 : 1),
        right: prevT.right + (ans.isCorrect ? 1 : 0),
      };
    }
  }

  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(hist));
  } catch {
    // ignore storage quota errors
  }
}

export function getWeakWordSet() {
  const hist = loadQuizHistory();
  const weak = new Set();
  for (const [word, stats] of Object.entries(hist.words)) {
    if ((stats?.wrong || 0) > (stats?.right || 0)) {
      weak.add(word);
    }
  }
  return weak;
}
