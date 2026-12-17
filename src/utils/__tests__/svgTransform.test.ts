import { describe, it, expect } from 'vitest';
import { applySvgAdjustments } from '../svgTransform';

describe('applySvgAdjustments', () => {
  it('applies valid fill, stroke and opacity via DOM without breaking SVG', () => {
    const input = '<svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z" fill="#000000" stroke="#111111" stroke-width="1"/></svg>';
    const result = applySvgAdjustments(input, {
      fill: '#3a86ff',
      stroke: '#ff006e',
      strokeWidth: 2,
      opacity: 0.8,
    });

    expect(result).toContain('fill="#3a86ff"');
    expect(result).toContain('stroke="#ff006e"');
    expect(result).toContain('stroke-width="2"');
    expect(result).toContain('opacity="0.8"');
  });

  it('rejects malicious fill/stroke attribute injection payloads', () => {
    const input = '<svg viewBox="0 0 24 24"><rect width="10" height="10" fill="#000"/></svg>';
    const result = applySvgAdjustments(input, {
      fill: '" onload="alert(1)',
      stroke: 'javascript:alert(2)',
    });

    expect(result).not.toContain('onload');
    expect(result).not.toContain('javascript:');
  });
});
