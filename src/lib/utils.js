import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Retaining original generateSlug
export function generateSlug(title) {
  if (!title) return '';
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Konversi angka Latin (0-9) ke Angka Arab (٠-٩) ala tradisi pesantren
export function convertDigitsToArabic(text) {
  if (!text && text !== 0) return '';
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(text).replace(/[0-9]/g, (d) => arabicDigits[parseInt(d, 10)]);
}

export const toArabicIndicDigits = (str) => {
  if (str === null || str === undefined) return '';
  const strVal = typeof str === 'string' ? str : str.toString();
  return strVal.replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
};

// Konversi angka Arab (٠-٩) ke Latin (0-9)
export function convertDigitsToLatin(text) {
  if (!text && text !== 0) return '';
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  return String(text).replace(/[٠-٩]/g, (d) => arabicDigits.indexOf(d));
}

// Helper cerdas pemformat angka berdasarkan preferensi ('arabic' | 'latin')
export function formatArabicNumerals(text, preference = 'arabic') {
  if (!text && text !== 0) return '';
  return preference === 'latin' 
    ? convertDigitsToLatin(text) 
    : convertDigitsToArabic(text);
}
