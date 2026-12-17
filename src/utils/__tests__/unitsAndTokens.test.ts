import { describe, it, expect } from 'vitest';
import { mmToPx, pxToMm, MM_TO_PX } from '../units';
import { formatCopyNumber, formatTotalNumber, resolveCopyTokens } from '../paginationTokens';

describe('units', () => {
  it('converts mm to px and back accurately at 96 DPI', () => {
    expect(MM_TO_PX).toBeCloseTo(96 / 25.4, 5);
    expect(mmToPx(25.4)).toBeCloseTo(96, 5);
    expect(pxToMm(96)).toBeCloseTo(25.4, 5);
  });
});

describe('paginationTokens', () => {
  it('formats copy and total numbers with adaptive zero padding', () => {
    expect(formatCopyNumber(1, 5)).toBe('01');
    expect(formatCopyNumber(5, 150)).toBe('005');
    expect(formatTotalNumber(150)).toBe('150');
  });

  it('resolves tokens for multi-copy and hides single-copy markers when configured', () => {
    expect(resolveCopyTokens('Vol. {copia}/{total}', 2, 10, true)).toBe('Vol. 02/10');
    expect(resolveCopyTokens('Vol. {copia}/{total}', 1, 1, true)).toBe('');
    expect(resolveCopyTokens('Vol. {copia}/{total}', 1, 1, false)).toBe('Vol. 01/01');
  });
});
