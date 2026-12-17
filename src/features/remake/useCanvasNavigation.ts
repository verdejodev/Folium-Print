import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject, type WheelEvent } from 'react';
import { clampZoom, fitZoomForViewport, getZoomedOffset, type Point2D } from './canvasViewport';

function isInteractiveFocus(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest('input, textarea, select, button, a, summary, [contenteditable], [role="button"], [role="tab"]'),
  );
}

interface PanSession {
  pointerId: number;
  startX: number;
  startY: number;
  startPan: Point2D;
}

export function useCanvasNavigation(options: {
  stageRef: RefObject<HTMLDivElement | null>;
  contentWidthPx: number;
  contentHeightPx: number;
}) {
  const { stageRef, contentWidthPx, contentHeightPx } = options;
  const [zoom, setZoom] = useState<'fit' | number>('fit');
  const [pan, setPan] = useState<Point2D>({ x: 0, y: 0 });
  const [spacePressed, setSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const panSession = useRef<PanSession | null>(null);

  const getEffectiveZoom = useCallback(() => {
    if (zoom !== 'fit') return zoom;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return 1;
    return fitZoomForViewport({
      contentWidth: contentWidthPx,
      contentHeight: contentHeightPx,
      viewportWidth: rect.width,
      viewportHeight: rect.height,
      padding: 40,
    });
  }, [zoom, stageRef, contentWidthPx, contentHeightPx]);

  const resetView = useCallback(() => {
    setZoom('fit');
    setPan({ x: 0, y: 0 });
  }, []);

  const stepZoom = useCallback((delta: number) => {
    const current = getEffectiveZoom();
    const next = clampZoom(current + delta);
    setZoom(next);
  }, [getEffectiveZoom]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.code !== 'Space' || event.repeat) return;
      if (isInteractiveFocus(event.target) || isInteractiveFocus(document.activeElement)) return;
      event.preventDefault();
      setSpacePressed(true);
    }

    function onKeyUp(event: KeyboardEvent) {
      if (event.code !== 'Space') return;
      setSpacePressed(false);
    }

    function onBlur() {
      setSpacePressed(false);
      setIsPanning(false);
      panSession.current = null;
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const handleStagePointerDown = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const shouldPan = event.button === 1 || (event.button === 0 && spacePressed);
    if (!shouldPan) return false;
    event.preventDefault();
    event.stopPropagation();
    panSession.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPan: pan,
    };
    setIsPanning(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    return true;
  }, [spacePressed, pan]);

  const handleStagePointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const session = panSession.current;
    if (!session || session.pointerId !== event.pointerId) return false;
    const dx = event.clientX - session.startX;
    const dy = event.clientY - session.startY;
    setPan({
      x: Math.round(session.startPan.x + dx),
      y: Math.round(session.startPan.y + dy),
    });
    return true;
  }, []);

  const handleStagePointerUp = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const session = panSession.current;
    if (!session || session.pointerId !== event.pointerId) return false;
    panSession.current = null;
    setIsPanning(false);
    return true;
  }, []);

  const handleStageWheel = useCallback((event: WheelEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const currentZoom = getEffectiveZoom();
      const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
      const nextZoom = clampZoom(currentZoom * factor);
      const focalPoint = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      setZoom(nextZoom);
      setPan((prev) => getZoomedOffset({
        currentZoom,
        nextZoom,
        offset: prev,
        focalPoint,
        viewportSize: { width: rect.width, height: rect.height },
      }));
      return;
    }

    if (zoom !== 'fit' || pan.x !== 0 || pan.y !== 0) {
      event.preventDefault();
      setPan((prev) => ({
        x: Math.round(prev.x - event.deltaX),
        y: Math.round(prev.y - event.deltaY),
      }));
    }
  }, [stageRef, getEffectiveZoom, zoom, pan.x, pan.y]);

  return {
    zoom,
    pan,
    spacePressed,
    isPanning,
    setZoom,
    resetView,
    stepZoom,
    handleStagePointerDown,
    handleStagePointerMove,
    handleStagePointerUp,
    handleStageWheel,
  };
}
