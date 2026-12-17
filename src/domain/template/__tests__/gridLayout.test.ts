import { describe, it, expect } from 'vitest';
import { computeGridCells } from '../gridLayout';

describe('computeGridCells', () => {
  it('computes millimeter coordinates and active range from startPosition and copies', () => {
    const cells = computeGridCells(
      {
        rows: 2,
        cols: 3,
        marginTopMm: 10,
        marginLeftMm: 5,
        gapX: 2,
        gapY: 4,
        labelWidthMm: 30,
        labelHeightMm: 20,
      },
      2,
      1
    );

    expect(cells).toHaveLength(6);
    expect(cells[0]).toMatchObject({ row: 0, col: 0, xMm: 5, yMm: 10, isActive: false });
    expect(cells[1]).toMatchObject({ row: 0, col: 1, xMm: 37, yMm: 10, isActive: true });
    expect(cells[2]).toMatchObject({ row: 0, col: 2, xMm: 69, yMm: 10, isActive: true });
    expect(cells[3]).toMatchObject({ row: 1, col: 0, xMm: 5, yMm: 34, isActive: false });
  });
});
