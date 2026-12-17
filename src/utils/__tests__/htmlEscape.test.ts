import { describe, it, expect } from 'vitest';
import { escapeHtml } from '../htmlEscape';

describe('escapeHtml', () => {
  it('escapes special HTML characters', () => {
    expect(escapeHtml('<script>alert("xss" & \'test\')</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot; &amp; &#39;test&#39;)&lt;/script&gt;'
    );
  });

  it('returns empty string for empty input', () => {
    expect(escapeHtml('')).toBe('');
  });

  it('leaves plain text unchanged', () => {
    expect(escapeHtml('Etiqueta Térmica 100x50mm')).toBe('Etiqueta Térmica 100x50mm');
  });
});
