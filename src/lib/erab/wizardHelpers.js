import {
  HARAKAT_BINA,
  BINA_OPTIONS_BY_JENIS,
  findKedudukanGroup,
  resolveKedudukanFromGroup,
} from './rules/grammaticalData.js';

export const DEFAULTS_BY_JENIS = {
  isim_murab: {
    jenis: 'isim_murab',
    kedudukan: 'mubtada',
    status: 'rafa',
    kategori: 'mufrad',
    bina: 'fath',
    isMudhaf: false,
  },
  isim_mabni: {
    jenis: 'isim_mabni',
    subJenis: 'dhamir_muttashil',
    bina: 'dhamm',
    kedudukan: 'mubtada',
    status: 'rafa',
    isMudhaf: false,
  },
  fiil_madhi: {
    jenis: 'fiil_madhi',
    bina: 'fath',
  },
  fiil_mudhari_murab: {
    jenis: 'fiil_mudhari_murab',
    kedudukan: 'mudhari_tajarrud',
    status: 'rafa',
    kategori: 'shahih_akhir',
  },
  fiil_mudhari_mabni: {
    jenis: 'fiil_mudhari_mabni',
    bina: 'sukun',
    sababBinaMudhari: 'نُونِ النِّسْوَةِ',
    status: 'rafa',
  },
  fiil_amr: {
    jenis: 'fiil_amr',
    bina: 'sukun',
  },
  harf: {
    jenis: 'harf',
    subJenis: 'harf_jar',
    bina: 'sukun',
  },
};

export function nextKedudukanOnStatusChange(kedudukan = '', status = 'rafa') {
  if (!kedudukan) return kedudukan;
  if (kedudukan.startsWith('tabi_')) {
    const group = findKedudukanGroup(kedudukan);
    if (group) {
      return resolveKedudukanFromGroup(group.id, status);
    }
    const groupId = kedudukan.includes('naat')
      ? 'group_naat'
      : kedudukan.includes('athaf')
        ? 'group_athaf'
        : kedudukan.includes('taukid')
          ? 'group_taukid'
          : 'group_badal';
    return resolveKedudukanFromGroup(groupId, status);
  }
  if (kedudukan.startsWith('mudhari_')) {
    if (status === 'rafa') return 'mudhari_tajarrud';
    if (status === 'nashab') return 'mudhari_manshub';
    if (status === 'jazm') return 'mudhari_majzum';
  }
  return kedudukan;
}

export function getBinaOptions(jenis) {
  const allowed = BINA_OPTIONS_BY_JENIS?.[jenis];
  if (!Array.isArray(allowed)) return HARAKAT_BINA;
  return HARAKAT_BINA.filter((b) => allowed.includes(b.id));
}

export function getPrimaryPilihan(wajh = {}) {
  if (wajh?.isSegmented && Array.isArray(wajh.segments) && wajh.segments.length > 0) {
    const primary = wajh.segments.find((seg) => {
      const j = seg?.pilihan?.jenis;
      return j && j !== 'harf' && j !== 'isim_mabni';
    });
    return (primary || wajh.segments[0])?.pilihan || {};
  }
  return wajh?.pilihan || {};
}
