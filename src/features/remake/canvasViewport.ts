export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 4;

export interface Point2D {
  x: number;
  y: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.round(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom)) * 100) / 100;
}

export function getZoomedOffset(params: {
  currentZoom: number;
  nextZoom: number;
  offset: Point2D;
  focalPoint: Point2D;
  viewportSize: ViewportSize;
}): Point2D {
  const { currentZoom, nextZoom, offset, focalPoint, viewportSize } = params;
  const safeCurrent = currentZoom > 0 ? currentZoom : 1;
  const ratio = nextZoom / safeCurrent;
  const relX = focalPoint.x - viewportSize.width / 2;
  const relY = focalPoint.y - viewportSize.height / 2;

  return {
    x: Math.round((relX - (relX - offset.x) * ratio) * 100) / 100,
    y: Math.round((relY - (relY - offset.y) * ratio) * 100) / 100,
  };
}

export function fitZoomForViewport(params: {
  contentWidth: number;
  contentHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  padding?: number;
}): number {
  const { contentWidth, contentHeight, viewportWidth, viewportHeight, padding = 80 } = params;
  const availableWidth = Math.max(1, viewportWidth - padding * 2);
  const availableHeight = Math.max(1, viewportHeight - padding * 2);
  const scale = Math.min(
    availableWidth / Math.max(1, contentWidth),
    availableHeight / Math.max(1, contentHeight),
  );
  return clampZoom(scale);
}
