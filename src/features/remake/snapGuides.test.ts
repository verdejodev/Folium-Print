import { describe, expect, it } from 'vitest';
import { computeSnap } from './snapGuides';

describe('snapGuides', () => {
  const canvas = { x: 0, y: 0, width: 100, height: 70 };

  it('alinha ao centro da etiqueta dentro do threshold', () => {
    const moving = { x: 39.2, y: 24.5, width: 20, height: 20 }; // center (49.2, 34.5) -> canvas center (50, 35)
    const result = computeSnap(moving, [], canvas, 1.5);
    expect(result.dx).toBeCloseTo(0.8, 2);
    expect(result.dy).toBeCloseTo(0.5, 2);
    expect(result.guides).toEqual([
      { axis: 'x', position: 50 },
      { axis: 'y', position: 35 },
    ]);
  });

  it('alinha às bordas e centros de elementos irmãos', () => {
    const sibling = { x: 10, y: 12, width: 30, height: 10 }; // x: 10, 25, 40; y: 12, 17, 22
    const moving = { x: 11.1, y: 21.2, width: 10, height: 10 }; // left near 10, top near 22
    const result = computeSnap(moving, [sibling], canvas, 1.5);
    expect(result.dx).toBeCloseTo(-1.1, 2);
    expect(result.dy).toBeCloseTo(0.8, 2);
    expect(result.guides).toEqual([
      { axis: 'x', position: 10 },
      { axis: 'y', position: 22 },
    ]);
  });

  it('desativa snap quando threshold é 0', () => {
    const moving = { x: 39.2, y: 24.5, width: 20, height: 20 };
    const result = computeSnap(moving, [], canvas, 0);
    expect(result).toEqual({ dx: 0, dy: 0, guides: [] });
  });
});
