import { describe, it, expect } from 'vitest';
import { sanitizeHtml } from './sanitizeHtml';

describe('sanitizeHtml', () => {
  it('menghapus tag script, style, dan event handler berbahaya', () => {
    const dirty = '<p class="text-sm" onclick="alert(1)">Makna <script>alert(2)</script><b>sah</b></p>';
    const clean = sanitizeHtml(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onclick');
    expect(clean).toContain('Makna');
    expect(clean).toContain('<b>sah</b>');
  });

  it('mengembalikan string kosong untuk input kosong', () => {
    expect(sanitizeHtml('')).toBe('');
    expect(sanitizeHtml(null)).toBe('');
  });
});
