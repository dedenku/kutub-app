import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  getErabProfiles,
  addErabProfile,
  deleteErabProfile,
  resetProfilesToDefault,
} from './profileManager.js';
import { DEFAULT_PROFILES } from './rules/defaultProfiles.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('profileManager (T4a)', () => {
  let origLocalStorage;
  let origHarfTemplate;

  beforeEach(() => {
    origLocalStorage = globalThis.localStorage;
    globalThis.localStorage = createMemoryStorage();
    origHarfTemplate = DEFAULT_PROFILES[0].templates.harf;
  });

  afterEach(() => {
    DEFAULT_PROFILES[0].templates.harf = origHarfTemplate;
    globalThis.localStorage = origLocalStorage;
  });

  it('addErabProfile tidak menyimpan profil sistem ke kutub_erab_profiles_v2', () => {
    addErabProfile({ name: 'X', templates: { harf: 'A' } });
    const rawV2 = globalThis.localStorage.getItem('kutub_erab_profiles_v2');
    expect(rawV2).not.toBeNull();
    const parsed = JSON.parse(rawV2);
    expect(parsed.schemaVersion).toBe(2);
    expect(Array.isArray(parsed.custom)).toBe(true);
    expect(parsed.custom.some((p) => p.isSystem === true)).toBe(false);
    expect(parsed.custom.some((p) => p.name === 'X')).toBe(true);
  });

  it('perubahan DEFAULT_PROFILES tetap tampil di getErabProfiles walau profil kustom ada', () => {
    addErabProfile({ name: 'Kustom 1', templates: { harf: 'B' } });
    DEFAULT_PROFILES[0].templates.harf = 'TEMPLATE_BARU_TEST';
    const profiles = getErabProfiles();
    const sys = profiles.find((p) => p.id === DEFAULT_PROFILES[0].id);
    expect(sys.templates.harf).toBe('TEMPLATE_BARU_TEST');
  });

  it('migrasi dari v1 hanya memindahkan profil non-sistem ke v2', () => {
    const v1Data = [
      { ...DEFAULT_PROFILES[0], templates: { ...DEFAULT_PROFILES[0].templates, harf: 'LAMA' } },
      { id: 'custom_legacy', name: 'Legacy Custom', isSystem: false, templates: { harf: 'CUSTOM_OK' } },
    ];
    globalThis.localStorage.setItem('kutub_erab_profiles_v1', JSON.stringify(v1Data));

    const profiles = getErabProfiles();
    expect(profiles.some((p) => p.id === 'custom_legacy')).toBe(true);

    const v2 = JSON.parse(globalThis.localStorage.getItem('kutub_erab_profiles_v2'));
    expect(v2.custom).toHaveLength(1);
    expect(v2.custom[0].id).toBe('custom_legacy');
    expect(globalThis.localStorage.getItem('kutub_erab_profiles_v1')).not.toBeNull();
  });

  it('deleteErabProfile mengembalikan false untuk profil sistem', () => {
    expect(deleteErabProfile(DEFAULT_PROFILES[0].id)).toBe(false);
  });

  it('resetProfilesToDefault mempertahankan kustom secara default dan menghapus bila removeCustom: true', () => {
    const added = addErabProfile({ name: 'KeepMe', templates: { harf: 'K' } });
    const afterSoftReset = resetProfilesToDefault();
    expect(afterSoftReset.some((p) => p.id === added.id)).toBe(true);

    const afterHardReset = resetProfilesToDefault({ removeCustom: true });
    expect(afterHardReset.some((p) => p.id === added.id)).toBe(false);
  });
});
