export const COVER_COLOR_PRESETS = [
  { id: 'green', name: 'Hijau Turats', hex: '#10b981', gradient: 'linear-gradient(160deg, #1f5c46, #174937 48%, #0b241b)' },
  { id: 'teal', name: 'Zamrud Teal', hex: '#0d9488', gradient: 'linear-gradient(160deg, #1b5c58, #144744 48%, #092422)' },
  { id: 'orange', name: 'Cokelat Emas', hex: '#816b43', gradient: 'linear-gradient(160deg, #816b43, #6d5833 48%, #2e2616)' },
  { id: 'yellow', name: 'Kuning Kitab', hex: '#a16207', gradient: 'linear-gradient(160deg, #7d6423, #644f1a 48%, #2b2108)' },
  { id: 'blue', name: 'Biru Samudra', hex: '#2563eb', gradient: 'linear-gradient(160deg, #274c7c, #1e3c63 48%, #0d1b30)' },
  { id: 'navy', name: 'Biru Malam', hex: '#1e3a5f', gradient: 'linear-gradient(160deg, #233c5c, #192d47 48%, #0b1524)' },
  { id: 'violet', name: 'Ungu Ningrat', hex: '#6d28d9', gradient: 'linear-gradient(160deg, #4b3874, #3b2b5d 48%, #1a122c)' },
  { id: 'red', name: 'Merah Marun', hex: '#991b1b', gradient: 'linear-gradient(160deg, #752e2e, #5d2121 48%, #2a0d0d)' },
  { id: 'rose', name: 'Rose Elegan', hex: '#be123c', gradient: 'linear-gradient(160deg, #782e46, #602237 48%, #2b0d17)' },
  { id: 'neutral', name: 'Batu Netral', hex: '#57534e', gradient: 'linear-gradient(160deg, #63584b, #4e453b 48%, #241f1a)' },
];

export const COVER_STYLE_OPTIONS = [
  { id: 'mihrab', name: 'Kubah Mihrab', desc: 'Lengkung kubah klasik turats' },
  { id: 'medallion', name: 'Medalion Syamsah', desc: 'Ornamen rosetta manuskrip tengah' },
  { id: 'frame', name: 'Bingkai Ukiran', desc: 'Ornamen sudut & ruang judul luas' },
  { id: 'minimal', name: 'Klasik Minimalis', desc: 'Bingkai garis emas bersih' },
];

const parseHexRgb = (hex) => {
  if (!hex || typeof hex !== 'string') return null;
  let clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    clean = clean.split('').map((c) => c + c).join('');
  }
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
};

const mixRgb = (rgb, target, amount) => ({
  r: Math.round(rgb.r + (target.r - rgb.r) * amount),
  g: Math.round(rgb.g + (target.g - rgb.g) * amount),
  b: Math.round(rgb.b + (target.b - rgb.b) * amount),
});

const toRgbStr = (rgb) => `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;

export const buildGradientFromHex = (hex) => {
  const rgb = parseHexRgb(hex);
  if (!rgb) return COVER_COLOR_PRESETS[0].gradient;
  const top = mixRgb(rgb, { r: 20, g: 20, b: 20 }, 0.38);
  const mid = mixRgb(rgb, { r: 15, g: 15, b: 15 }, 0.5);
  const bottom = mixRgb(rgb, { r: 8, g: 8, b: 8 }, 0.78);
  return `linear-gradient(160deg, ${toRgbStr(top)}, ${toRgbStr(mid)} 48%, ${toRgbStr(bottom)})`;
};

export const getBookCoverBackground = (coverTheme, accentColor) => {
  if (coverTheme === 'custom' && accentColor) {
    return buildGradientFromHex(accentColor);
  }
  const preset = COVER_COLOR_PRESETS.find((p) => p.id === coverTheme);
  if (preset) return preset.gradient;
  if (coverTheme === 'amber') {
    return COVER_COLOR_PRESETS.find((p) => p.id === 'orange').gradient;
  }
  if (coverTheme === 'purple') {
    return COVER_COLOR_PRESETS.find((p) => p.id === 'violet').gradient;
  }
  if (accentColor && parseHexRgb(accentColor)) {
    return buildGradientFromHex(accentColor);
  }
  return COVER_COLOR_PRESETS[0].gradient;
};
