// Pengelola Profil Gaya I'rab (Storage, Tambah, Edit, Hapus, Pulihkan Default)
import { DEFAULT_PROFILES } from './rules/defaultProfiles.js';

const LEGACY_STORAGE_KEY = 'kutub_erab_profiles_v1';
const STORAGE_KEY = 'kutub_erab_profiles_v2';
const ACTIVE_PROFILE_KEY = 'kutub_erab_active_profile_id';

/**
 * Merge profil kustom/tersimpan dengan template default agar tidak ada key yang hilang jika sistem diperbarui
 */
export const withDefaults = (p) => {
    const base = DEFAULT_PROFILES.find(d => d.id === (p.basedOn || p.id)) || DEFAULT_PROFILES[0];
    return {
        ...base,
        ...p,
        templates: {
            ...base.templates,
            ...(p.templates || {})
        }
    };
};

/**
 * Mengambil semua profil (sistem selalu dari DEFAULT_PROFILES + profil kustom dari v2)
 */
export function getErabProfiles() {
    try {
        const rawV2 = localStorage.getItem(STORAGE_KEY);
        if (rawV2) {
            const parsedV2 = JSON.parse(rawV2);
            const customList = Array.isArray(parsedV2?.custom)
                ? parsedV2.custom.filter(p => p && !p.isSystem)
                : [];
            return [...DEFAULT_PROFILES, ...customList.map(withDefaults)];
        }

        // Migrasi sekali jalan dari v1 jika v2 belum ada
        const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (rawV1) {
            const parsedV1 = JSON.parse(rawV1);
            if (Array.isArray(parsedV1)) {
                const customOnly = parsedV1.filter(p => p && p.isSystem !== true);
                saveErabProfiles(customOnly);
                return [...DEFAULT_PROFILES, ...customOnly.map(withDefaults)];
            }
        }

        return DEFAULT_PROFILES;
    } catch (e) {
        console.warn('Gagal memuat profil i\'rab dari storage, menggunakan default:', e);
        return DEFAULT_PROFILES;
    }
}

/**
 * Menyimpan hanya profil kustom (!isSystem) ke localStorage v2
 */
export function saveErabProfiles(profiles) {
    try {
        const customOnly = Array.isArray(profiles)
            ? profiles.filter(p => p && !p.isSystem)
            : [];
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            schemaVersion: 2,
            custom: customOnly
        }));
    } catch (e) {
        console.error('Gagal menyimpan profil i\'rab:', e);
    }
}

/**
 * Mengambil profil yang sedang aktif
 */
export function getActiveProfile() {
    try {
        const profiles = getErabProfiles();
        const activeId = localStorage.getItem(ACTIVE_PROFILE_KEY);
        if (activeId) {
            const found = profiles.find(p => p.id === activeId);
            if (found) return found;
        }
        // Fallback: profil bertanda isDefault atau item pertama
        return profiles.find(p => p.isDefault) || profiles[0] || DEFAULT_PROFILES[0];
    } catch (e) {
        console.warn('Gagal memuat active profile:', e);
        return DEFAULT_PROFILES[0];
    }
}

/**
 * Mengubah profil aktif
 */
export function setActiveProfileId(profileId) {
    try {
        localStorage.setItem(ACTIVE_PROFILE_KEY, profileId);
    } catch (e) {
        console.error('Gagal menyetel profil aktif:', e);
    }
}

/**
 * Menambahkan profil baru
 */
export function addErabProfile(newProfile) {
    const profiles = getErabProfiles();
    const id = newProfile.id || `custom_${Date.now()}`;
    const profileToAdd = {
        ...newProfile,
        id,
        isSystem: false,
        isDefault: false
    };
    const updated = [...profiles, profileToAdd];
    saveErabProfiles(updated);
    return profileToAdd;
}

/**
 * Memperbarui profil yang sudah ada (profil sistem diproteksi dari edit langsung)
 */
export function updateErabProfile(profileId, updatedFields) {
    const profiles = getErabProfiles();
    const index = profiles.findIndex(p => p.id === profileId);
    if (index === -1) return null;

    if (profiles[index].isSystem) {
        console.warn('Profil bawaan sistem tidak boleh diedit langsung. Duplikat untuk mengedit.');
        return null;
    }

    const updated = [...profiles];
    updated[index] = {
        ...updated[index],
        ...updatedFields,
        id: profileId // Jaga id tetap sama
    };
    saveErabProfiles(updated);
    return updated[index];
}

/**
 * Menghapus profil
 */
export function deleteErabProfile(profileId) {
    const profiles = getErabProfiles();
    const target = profiles.find(p => p.id === profileId);
    if (!target) return false;

    // Profil sistem tidak boleh dihapus
    if (target.isSystem) {
        return false;
    }

    const updated = profiles.filter(p => p.id !== profileId);
    saveErabProfiles(updated);

    // Jika yang dihapus adalah profil aktif, beralih ke profil pertama
    try {
        const activeId = localStorage.getItem(ACTIVE_PROFILE_KEY);
        if (activeId === profileId && updated.length > 0) {
            setActiveProfileId(updated[0].id);
        }
    } catch {
        // Abaikan
    }

    return true;
}

/**
 * Mengembalikan profil aktif ke default awal (opsional hapus profil kustom)
 */
export function resetProfilesToDefault({ removeCustom = false } = {}) {
    if (removeCustom) {
        saveErabProfiles([]);
    }
    setActiveProfileId(DEFAULT_PROFILES[0].id);
    return getErabProfiles();
}
