import { describe, expect, it } from 'vitest';
import { clampZoom, fitZoomForViewport, getZoomedOffset, MAX_ZOOM, MIN_ZOOM } from './canvasViewport';

describe('canvasViewport', () => {
  it('limita zoom entre 0.25 e 4', () => {
    expect(clampZoom(0.05)).toBe(MIN_ZOOM);
    expect(clampZoom(10)).toBe(MAX_ZOOM);
    expect(clampZoom(1.345)).toBe(1.35);
    expect(clampZoom(Number.NaN)).toBe(1);
  });

  it('preserva o ponto focal sob o cursor ao aplicar zoom', () => {
    const viewportSize = { width: 1000, height: 800 };
    const focalPoint = { x: 650, y: 280 };
    const currentZoom = 1;
    const nextZoom = 2;
    const offset = { x: 40, y: -20 };

    const nextOffset = getZoomedOffset({
      currentZoom,
      nextZoom,
      offset,
      focalPoint,
      viewportSize,
    });

    const relX = focalPoint.x - viewportSize.width / 2;
    const relY = focalPoint.y - viewportSize.height / 2;
    const worldBeforeX = (relX - offset.x) / currentZoom;
    const worldBeforeY = (relY - offset.y) / currentZoom;
    const worldAfterX = (relX - nextOffset.x) / nextZoom;
    const worldAfterY = (relY - nextOffset.y) / nextZoom;

    expect(worldAfterX).toBeCloseTo(worldBeforeX, 1);
    expect(worldAfterY).toBeCloseTo(worldBeforeY, 1);
  });

  it('calcula zoom de encaixe respeitando margem e limites', () => {
    const fit = fitZoomForViewport({
      contentWidth: 400,
      contentHeight: 280,
      viewportWidth: 960,
      viewportHeight: 720,
      padding: 80,
    });
    expect(fit).toBe(2);

    const tinyFit = fitZoomForViewport({
      contentWidth: 5000,
      contentHeight: 5000,
      viewportWidth: 500,
      viewportHeight: 500,
    });
    expect(tinyFit).toBe(MIN_ZOOM);
  });
});
