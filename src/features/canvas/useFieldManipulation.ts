import { useState, useRef, useCallback } from 'react';
import { Template, TemplateField } from '../../types/template';
import { MM_TO_PX } from '../../utils/units';

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface UseFieldManipulationOptions {
  template: Template | null;
  enabled?: boolean;
  effectiveScale: number;
  widthMm: number;
  heightMm: number;
  selectedFieldKey: string | null;
  onSelectField: (key: string | null) => void;
  onUpdateTemplateFields?: (fields: TemplateField[]) => void;
  onCommitTemplateFields?: (fields: TemplateField[]) => void;
}

export function useFieldManipulation({
  template,
  enabled = true,
  effectiveScale,
  widthMm,
  heightMm,
  selectedFieldKey,
  onSelectField,
  onUpdateTemplateFields,
  onCommitTemplateFields,
}: UseFieldManipulationOptions) {
  const [hoveredFieldKey, setHoveredFieldKey] = useState<string | null>(null);
  const [activeDraggingKey, setActiveDraggingKey] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{
    mouseX: number;
    mouseY: number;
    initX: number;
    initY: number;
  } | null>(null);
  const [resizing, setResizing] = useState<{
    handle: ResizeHandle;
    mouseX: number;
    mouseY: number;
    initX: number;
    initY: number;
    initW: number;
    initH: number;
    initFontSize: number;
  } | null>(null);

  const gestureFields = useRef<TemplateField[] | null>(null);
  const gestureOriginal = useRef<TemplateField[] | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [activeGuides, setActiveGuides] = useState<{ x?: number; y?: number }>({});

  const cancelActiveGesture = useCallback(() => {
    if (gestureOriginal.current && onUpdateTemplateFields) {
      onUpdateTemplateFields(gestureOriginal.current);
    }
    gestureFields.current = null;
    gestureOriginal.current = null;
    activePointerIdRef.current = null;
    setActiveDraggingKey(null);
    setDragOffset(null);
    setResizing(null);
    setActiveGuides({});
  }, [onUpdateTemplateFields]);

  const handlePointerCancel = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
        return;
      }
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      cancelActiveGesture();
    },
    [cancelActiveGesture]
  );

  const handlePointerDownBox = (e: React.PointerEvent<HTMLDivElement>, field: TemplateField) => {
    if (!enabled || !onUpdateTemplateFields) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.focus?.({ preventScroll: true });
    onSelectField(field.key);
    if (
      field.locked ||
      !template ||
      activeDraggingKey ||
      resizing ||
      activePointerIdRef.current !== null
    ) {
      return;
    }
    activePointerIdRef.current = e.pointerId;
    gestureOriginal.current = template.fields;
    gestureFields.current = template.fields;
    setActiveDraggingKey(field.key);
    setDragOffset({
      mouseX: e.clientX,
      mouseY: e.clientY,
      initX: field.xMm ?? 0,
      initY: field.yMm ?? 0,
    });
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMoveBox = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (
        !activeDraggingKey ||
        !dragOffset ||
        !template ||
        !onUpdateTemplateFields ||
        activePointerIdRef.current !== e.pointerId
      ) {
        return;
      }

      const deltaMmX = (e.clientX - dragOffset.mouseX) / (MM_TO_PX * effectiveScale);
      const deltaMmY = (e.clientY - dragOffset.mouseY) / (MM_TO_PX * effectiveScale);

      const movingField = template.fields.find((f) => f.key === activeDraggingKey);
      const fieldW = movingField?.widthMm ?? 30;
      const fieldH = movingField?.heightMm ?? 8;

      let snappedX = Math.round((dragOffset.initX + deltaMmX) * 2) / 2;
      let snappedY = Math.round((dragOffset.initY + deltaMmY) * 2) / 2;

      const magneticThreshold = 1.0;
      const detectedGuides: { x?: number; y?: number } = {};

      if (Math.abs(snappedX) <= magneticThreshold) {
        snappedX = 0;
        detectedGuides.x = 0;
      }
      if (Math.abs(snappedX + fieldW - widthMm) <= magneticThreshold) {
        snappedX = widthMm - fieldW;
        detectedGuides.x = widthMm;
      }
      const centerX = (widthMm - fieldW) / 2;
      if (Math.abs(snappedX - centerX) <= magneticThreshold) {
        snappedX = Math.round(centerX * 2) / 2;
        detectedGuides.x = widthMm / 2;
      }

      if (Math.abs(snappedY) <= magneticThreshold) {
        snappedY = 0;
        detectedGuides.y = 0;
      }
      if (Math.abs(snappedY + fieldH - heightMm) <= magneticThreshold) {
        snappedY = heightMm - fieldH;
        detectedGuides.y = heightMm;
      }
      const centerY = (heightMm - fieldH) / 2;
      if (Math.abs(snappedY - centerY) <= magneticThreshold) {
        snappedY = Math.round(centerY * 2) / 2;
        detectedGuides.y = heightMm / 2;
      }

      const boundedX = Math.max(0, Math.min(widthMm - fieldW, snappedX));
      const boundedY = Math.max(0, Math.min(heightMm - fieldH, snappedY));

      setActiveGuides((prev) =>
        prev.x === detectedGuides.x && prev.y === detectedGuides.y ? prev : detectedGuides,
      );

      if (movingField && movingField.xMm === boundedX && movingField.yMm === boundedY) {
        return;
      }

      const nextFields = template.fields.map((f) =>
        f.key === activeDraggingKey ? { ...f, xMm: boundedX, yMm: boundedY } : f
      );

      gestureFields.current = nextFields;
      onUpdateTemplateFields(nextFields);
    },
    [activeDraggingKey, dragOffset, template, onUpdateTemplateFields, effectiveScale, widthMm, heightMm]
  );

  const handlePointerUpBox = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
      return;
    }
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (
      gestureFields.current &&
      JSON.stringify(gestureFields.current) !== JSON.stringify(gestureOriginal.current)
    ) {
      onCommitTemplateFields?.(gestureFields.current);
    }
    gestureFields.current = null;
    gestureOriginal.current = null;
    activePointerIdRef.current = null;
    setActiveDraggingKey(null);
    setDragOffset(null);
    setActiveGuides((prev) => (prev.x === undefined && prev.y === undefined ? prev : {}));
  };

  const handleResizePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    handle: ResizeHandle,
    field: TemplateField
  ) => {
    if (!enabled || !onUpdateTemplateFields) return;
    e.stopPropagation();
    e.preventDefault();
    onSelectField(field.key);
    if (
      field.locked ||
      !template ||
      activeDraggingKey ||
      resizing ||
      activePointerIdRef.current !== null
    ) {
      return;
    }
    activePointerIdRef.current = e.pointerId;
    gestureOriginal.current = template.fields;
    gestureFields.current = template.fields;
    setResizing({
      handle,
      mouseX: e.clientX,
      mouseY: e.clientY,
      initX: field.xMm ?? 0,
      initY: field.yMm ?? 0,
      initW: field.widthMm ?? 30,
      initH: field.heightMm ?? 8,
      initFontSize: field.fontSizePt ?? 8.5,
    });
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleResizePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (
        !resizing ||
        !selectedFieldKey ||
        !template ||
        !onUpdateTemplateFields ||
        activePointerIdRef.current !== e.pointerId
      ) {
        return;
      }

      const deltaMmX = (e.clientX - resizing.mouseX) / (MM_TO_PX * effectiveScale);
      const deltaMmY = (e.clientY - resizing.mouseY) / (MM_TO_PX * effectiveScale);

      let newX = resizing.initX;
      let newY = resizing.initY;
      let newW = resizing.initW;
      let newH = resizing.initH;

      const minW = 4;
      const minH = 3;

      switch (resizing.handle) {
        case 'se':
          newW = Math.max(minW, resizing.initW + deltaMmX);
          newH = Math.max(minH, resizing.initH + deltaMmY);
          break;
        case 'e':
          newW = Math.max(minW, resizing.initW + deltaMmX);
          break;
        case 's':
          newH = Math.max(minH, resizing.initH + deltaMmY);
          break;
        case 'sw':
          newW = Math.max(minW, resizing.initW - deltaMmX);
          newX = resizing.initX + (resizing.initW - newW);
          newH = Math.max(minH, resizing.initH + deltaMmY);
          break;
        case 'w':
          newW = Math.max(minW, resizing.initW - deltaMmX);
          newX = resizing.initX + (resizing.initW - newW);
          break;
        case 'nw':
          newW = Math.max(minW, resizing.initW - deltaMmX);
          newX = resizing.initX + (resizing.initW - newW);
          newH = Math.max(minH, resizing.initH - deltaMmY);
          newY = resizing.initY + (resizing.initH - newH);
          break;
        case 'n':
          newH = Math.max(minH, resizing.initH - deltaMmY);
          newY = resizing.initY + (resizing.initH - newH);
          break;
        case 'ne':
          newW = Math.max(minW, resizing.initW + deltaMmX);
          newH = Math.max(minH, resizing.initH - deltaMmY);
          newY = resizing.initY + (resizing.initH - newH);
          break;
      }

      newX = Math.round(newX * 2) / 2;
      newY = Math.round(newY * 2) / 2;
      newW = Math.round(newW * 2) / 2;
      newH = Math.round(newH * 2) / 2;

      newX = Math.max(0, Math.min(widthMm - minW, newX));
      newY = Math.max(0, Math.min(heightMm - minH, newY));
      newW = Math.min(widthMm - newX, newW);
      newH = Math.min(heightMm - newY, newH);

      const targetField = template.fields.find((f) => f.key === selectedFieldKey);
      let newFontSize = targetField?.fontSizePt;
      if (targetField?.autoScaleFont && resizing.initH > 0) {
        const scaleFactor = newH / resizing.initH;
        newFontSize = Math.max(
          5,
          Math.min(72, Math.round(resizing.initFontSize * scaleFactor * 10) / 10)
        );
      }

      if (
        targetField &&
        targetField.xMm === newX &&
        targetField.yMm === newY &&
        targetField.widthMm === newW &&
        targetField.heightMm === newH &&
        targetField.fontSizePt === newFontSize
      ) {
        return;
      }

      const nextFields = template.fields.map((f) =>
        f.key === selectedFieldKey
          ? { ...f, xMm: newX, yMm: newY, widthMm: newW, heightMm: newH, fontSizePt: newFontSize }
          : f
      );

      gestureFields.current = nextFields;
      onUpdateTemplateFields(nextFields);
    },
    [resizing, selectedFieldKey, template, onUpdateTemplateFields, effectiveScale, widthMm, heightMm]
  );

  const handleResizePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
      return;
    }
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (
      gestureFields.current &&
      JSON.stringify(gestureFields.current) !== JSON.stringify(gestureOriginal.current)
    ) {
      onCommitTemplateFields?.(gestureFields.current);
    }
    gestureFields.current = null;
    gestureOriginal.current = null;
    activePointerIdRef.current = null;
    setResizing(null);
  };

  return {
    hoveredFieldKey,
    setHoveredFieldKey,
    activeDraggingKey,
    isResizing: resizing !== null,
    activeGuides,
    cancelActiveGesture,
    handlePointerCancel,
    handlePointerDownBox,
    handlePointerMoveBox,
    handlePointerUpBox,
    handleResizePointerDown,
    handleResizePointerMove,
    handleResizePointerUp,
  };
}
