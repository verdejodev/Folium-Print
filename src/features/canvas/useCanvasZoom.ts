import { useState, useEffect, useMemo, RefObject } from 'react';
import { MM_TO_PX } from '../../utils/units';

export type ZoomMode = 'fit' | '100' | '150' | '200';

export function useCanvasZoom(
  scrollContainerRef: RefObject<HTMLDivElement | null>,
  widthMm: number,
  heightMm: number,
  hasTemplate: boolean
) {
  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit');
  const [fitScale, setFitScale] = useState<number>(1);

  const targetWidthPx = widthMm * MM_TO_PX;
  const targetHeightPx = heightMm * MM_TO_PX;

  useEffect(() => {
    const updateFit = () => {
      if (!scrollContainerRef.current || !hasTemplate) return;
      const padding = 80;
      const availableWidth = scrollContainerRef.current.clientWidth - padding;
      const availableHeight = scrollContainerRef.current.clientHeight - padding;

      if (availableWidth <= 0 || availableHeight <= 0) return;

      const scaleX = availableWidth / targetWidthPx;
      const scaleY = availableHeight / targetHeightPx;
      const bestScale = Math.min(scaleX, scaleY, 1.8);

      setFitScale(Math.max(0.2, bestScale));
    };

    updateFit();
    window.addEventListener('resize', updateFit, { passive: true });
    const observer = new ResizeObserver(updateFit);
    if (scrollContainerRef.current) observer.observe(scrollContainerRef.current);
    return () => {
      window.removeEventListener('resize', updateFit);
      observer.disconnect();
    };
  }, [scrollContainerRef, targetWidthPx, targetHeightPx, hasTemplate]);

  const effectiveScale = useMemo(() => {
    switch (zoomMode) {
      case 'fit':
        return fitScale;
      case '100':
        return 1.0;
      case '150':
        return 1.5;
      case '200':
        return 2.0;
      default:
        return fitScale;
    }
  }, [zoomMode, fitScale]);

  return { zoomMode, setZoomMode, effectiveScale };
}
