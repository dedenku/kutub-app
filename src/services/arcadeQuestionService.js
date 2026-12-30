import { supabase } from '../lib/supabaseClient';
import {
  DEFAULT_ARCADE_SENTENCES,
  convertKolomJSentenceToArcade,
} from '../utils/gerbangIrabAdapter';

const SETTINGS_KEY = 'arcade_questions';
const LOCAL_CACHE_KEY = 'kutub_arcade_questions_v1';

const normalizeSentenceEntry = (item, idx = 0) => {
  if (!item || typeof item !== 'object') return null;
  if (Array.isArray(item.words) && item.words.some((w) => w && typeof w === 'object' && w.erab_data)) {
    return convertKolomJSentenceToArcade(item, idx);
  }
  const words = Array.isArray(item.words)
    ? item.words.map((w) => String(w || '').trim()).filter(Boolean)
    : String(item.sentence || '')
        .split(/\s+/)
        .map((w) => w.trim())
        .filter(Boolean);

  if (words.length === 0) return null;

  const targets = Array.isArray(item.targets)
    ? item.targets
        .filter((t) => t && typeof t.wordIdx === 'number' && t.wordIdx >= 0 && t.wordIdx < words.length && t.jenis)
        .map((t) => ({
          wordIdx: t.wordIdx,
          jenis: t.jenis,
          kedudukan: t.kedudukan || null,
          status: t.status || null,
          explanation: String(t.explanation || '').trim(),
          explanationAr: String(t.explanationAr || '').trim(),
        }))
    : [];

  return {
    id: String(item.id || `arc-${idx + 1}`),
    source: item.source || 'manual',
    isActive: item.isActive !== false,
    words,
    targets,
  };
};

export const normalizeArcadeSentences = (list) => {
  if (!Array.isArray(list)) return DEFAULT_ARCADE_SENTENCES;
  const cleaned = list.map(normalizeSentenceEntry).filter(Boolean);
  return cleaned.length > 0 ? cleaned : DEFAULT_ARCADE_SENTENCES;
};

export const getInitialArcadeSentences = () => {
  try {
    const cached = localStorage.getItem(LOCAL_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return normalizeArcadeSentences(parsed);
      }
    }
  } catch {
    // Abaikan cache error
  }
  return DEFAULT_ARCADE_SENTENCES;
};

export const fetchArcadeSentences = async () => {
  let localFallback = null;
  try {
    const cached = localStorage.getItem(LOCAL_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        localFallback = normalizeArcadeSentences(parsed);
      }
    }
  } catch {
    // Abaikan cache error
  }

  if (!supabase) {
    return localFallback || DEFAULT_ARCADE_SENTENCES;
  }

  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value) {
      const rawList = Array.isArray(data.value)
        ? data.value
        : data.value?.sentences;
      if (Array.isArray(rawList) && rawList.length > 0) {
        const normalized = normalizeArcadeSentences(rawList);
        try {
          localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(normalized));
        } catch {
          // Abaikan quota storage
        }
        return normalized;
      }
    }
  } catch {
    // Fallback ke cache/default
  }

  return localFallback || DEFAULT_ARCADE_SENTENCES;
};

export const saveArcadeSentencesToSupabase = async (sentences = []) => {
  const normalized = normalizeArcadeSentences(sentences);

  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(normalized));
  } catch {
    // Abaikan error storage
  }

  if (!supabase) {
    throw new Error('Koneksi Supabase tidak tersedia.');
  }

  const { data: userAuth } = await supabase.auth.getUser();
  const { error } = await supabase
    .from('app_settings')
    .upsert(
      {
        key: SETTINGS_KEY,
        value: { sentences: normalized, updatedAt: new Date().toISOString() },
        description: 'Bank Soal Halaman Arcade 3D Mandiri (Gerbang I\'rab)',
        updated_by: userAuth?.user?.id || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );

  if (error) {
    throw new Error(error.message || 'Gagal menyimpan soal Arcade ke Supabase.');
  }

  return normalized;
};
