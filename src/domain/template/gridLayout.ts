import { TemplateGrid } from '../../types/template';

export interface GridCellRect {
  index: number;
  row: number;
  col: number;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  isActive: boolean;
}

/**
 * Calcula as posições físicas em milímetros de todas as células de uma grade A4/folha.
 */
export function computeGridCells(
  grid: TemplateGrid,
  copies?: number,
  startPosition: number = 0
): GridCellRect[] {
  const totalSlots = grid.rows * grid.cols;
  const safeStart = Math.max(0, Math.min(totalSlots - 1, Math.floor(startPosition)));
  const safeCopies =
    typeof copies === 'number' && Number.isFinite(copies)
      ? Math.max(0, Math.floor(copies))
      : totalSlots - safeStart;

  const cells: GridCellRect[] = [];
  for (let i = 0; i < totalSlots; i++) {
    const row = Math.floor(i / grid.cols);
    const col = i % grid.cols;
    const xMm = grid.marginLeftMm + col * (grid.labelWidthMm + grid.gapX);
    const yMm = grid.marginTopMm + row * (grid.labelHeightMm + grid.gapY);
    const isActive = i >= safeStart && i < safeStart + safeCopies;

    cells.push({
      index: i,
      row,
      col,
      xMm,
      yMm,
      widthMm: grid.labelWidthMm,
      heightMm: grid.labelHeightMm,
      isActive,
    });
  }

  return cells;
}
