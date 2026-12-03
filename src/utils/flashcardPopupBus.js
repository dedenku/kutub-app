// Lightweight pub-sub for the single active flashcard word popup across the entire book.
// Avoids re-rendering BookPage and unrelated chapters on every word tap.
let currentKey = null;
const listeners = new Set();

export const getGlobalFlashcardPopupKey = () => currentKey;

export const setGlobalFlashcardPopupKey = (nextKey) => {
  const normalized = nextKey || null;
  if (currentKey === normalized) return;
  const prevKey = currentKey;
  currentKey = normalized;
  listeners.forEach((listener) => listener(normalized, prevKey));
};

export const subscribeFlashcardPopup = (listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
