import type { Bounds } from './editorGeometry';

export interface SnapGuide {
  axis: 'x' | 'y';
  position: number;
}

export interface SnapResult {
  dx: number;
  dy: number;
  guides: SnapGuide[];
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function bestAxisSnap(anchors: number[], targets: number[], threshold: number): { delta: number; target: number } | null {
  let bestDelta = Infinity;
  let bestTarget = 0;

  for (const anchor of anchors) {
    for (const target of targets) {
      const delta = target - anchor;
      if (Math.abs(delta) <= threshold && Math.abs(delta) < Math.abs(bestDelta)) {
        bestDelta = delta;
        bestTarget = target;
      }
    }
  }

  return Number.isFinite(bestDelta)
    ? { delta: round2(bestDelta), target: round2(bestTarget) }
    : null;
}

export function computeSnap(
  movingBounds: Bounds,
  siblingsBounds: Bounds[],
  canvasBounds: Bounds,
  threshold = 1.5,
): SnapResult {
  if (threshold <= 0) return { dx: 0, dy: 0, guides: [] };

  const xTargets = [
    canvasBounds.x + canvasBounds.width / 2,
    ...siblingsBounds.flatMap((b) => [b.x, b.x + b.width / 2, b.x + b.width]),
  ];
  const yTargets = [
    canvasBounds.y + canvasBounds.height / 2,
    ...siblingsBounds.flatMap((b) => [b.y, b.y + b.height / 2, b.y + b.height]),
  ];

  const xAnchors = [
    movingBounds.x,
    movingBounds.x + movingBounds.width / 2,
    movingBounds.x + movingBounds.width,
  ];
  const yAnchors = [
    movingBounds.y,
    movingBounds.y + movingBounds.height / 2,
    movingBounds.y + movingBounds.height,
  ];

  const snapX = bestAxisSnap(xAnchors, xTargets, threshold);
  const snapY = bestAxisSnap(yAnchors, yTargets, threshold);
  const guides: SnapGuide[] = [];

  if (snapX) guides.push({ axis: 'x', position: snapX.target });
  if (snapY) guides.push({ axis: 'y', position: snapY.target });

  return {
    dx: snapX ? snapX.delta : 0,
    dy: snapY ? snapY.delta : 0,
    guides,
  };
}
