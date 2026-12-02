import { describe, it, expect } from 'vitest';
import { sanitizeSvg } from '../sanitizeSvg';

describe('sanitizeSvg', () => {
  it('preserves valid safe SVG elements and attributes', () => {
    const valid =
      '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><g fill="#000"><path d="M10 10 L90 90" stroke="#111" stroke-width="2" /><circle cx="50" cy="50" r="10" /><text x="10" y="20">Label</text><use href="#icon-check" /></g></svg>';
    const result = sanitizeSvg(valid);
    expect(result).toContain('<svg');
    expect(result).toContain('<path');
    expect(result).toContain('<circle');
    expect(result).toContain('<text');
    expect(result).toContain('href="#icon-check"');
  });

  it('removes script, foreignObject, animate, and set elements', () => {
    const malicious =
      '<svg viewBox="0 0 10 10"><script>alert(1)</script><foreignObject><body><img src="x" onerror="alert(1)" /></body></foreignObject><animate attributeName="href" values="javascript:alert(1)" /><set attributeName="onmouseover" to="alert(1)" /><rect width="10" height="10" /></svg>';
    const result = sanitizeSvg(malicious);
    expect(result).not.toContain('script');
    expect(result).not.toContain('foreignObject');
    expect(result).not.toContain('animate');
    expect(result).not.toContain('<set');
    expect(result).not.toContain('alert(1)');
    expect(result).toContain('<rect');
  });

  it('strips event handlers and inline style attributes', () => {
    const payload =
      '<svg onload="alert(1)"><rect width="10" height="10" onclick="alert(2)" style="background:url(javascript:alert(3))" /></svg>';
    const result = sanitizeSvg(payload);
    expect(result).not.toContain('onload');
    expect(result).not.toContain('onclick');
    expect(result).not.toContain('style=');
    expect(result).not.toContain('javascript:');
  });

  it('strips javascript:, entity-encoded, data:, and external hrefs on use/a', () => {
    const payload =
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><a href="javascript:alert(1)" xlink:href="&#x6a;avascript:alert(2)"><rect width="10" height="10"/></a><use href="data:image/svg+xml;base64,PHN2Zz4=" /><use xlink:href="https://evil.com/x.svg#a" /></svg>';
    const result = sanitizeSvg(payload);
    expect(result).not.toContain('javascript:');
    expect(result).not.toContain('data:image');
    expect(result).not.toContain('evil.com');
  });

  it('returns empty string for null, undefined, or malformed XML', () => {
    expect(sanitizeSvg(null)).toBe('');
    expect(sanitizeSvg(undefined)).toBe('');
    expect(sanitizeSvg('<svg><unclosed></svg>')).toBe('');
    expect(sanitizeSvg('<div>not an svg</div>')).toBe('');
  });
});
