import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import {
  Template,
  TemplateField,
  FieldType,
  CalibrationOffset,
  TemplateFormData,
  ColorAdjustments,
  CropMarkSettings,
} from '../types/template';
import { generateCropMarksSvg } from '../utils/cropMarksGenerator';
import { sanitizeSvg } from '../utils/sanitizeSvg';
import { buildColorFilterCss } from '../domain/printing/colorFilter';
import { Layers, Plus, Home } from 'lucide-react';
import { StudioFloatingDock } from './StudioFloatingDock';
import { useCanvasZoom } from '../features/canvas/useCanvasZoom';
import { useFieldManipulation } from '../features/canvas/useFieldManipulation';
import { useDesignCanvasShortcuts } from '../features/canvas/useDesignCanvasShortcuts';
import { CanvasFieldOverlay } from '../features/canvas/CanvasFieldOverlay';
import { CanvasZoomBar } from '../features/canvas/CanvasZoomBar';
import styles from './StudioCanvas.module.css';

interface StudioCanvasProps {
  template: Template | null;
  formData: TemplateFormData;
  offset: CalibrationOffset;
  colorAdjustments?: ColorAdjustments;
  cropMarks?: CropMarkSettings;
  onCreateTemplate?: () => void;
  onOpenHome?: () => void;
  onUpdateTemplateFields?: (fields: TemplateField[]) => void;
  onCommitTemplateFields?: (fields: TemplateField[]) => void;
  studioMode?: 'print' | 'design';
  selectedFieldKey?: string | null;
  onSelectFieldKey?: (key: string | null) => void;
  onAddField?: (type: FieldType, extra?: Partial<TemplateField>) => void;
  onRemoveField?: (key: string) => void;
  onDuplicateField?: (field: TemplateField) => void;
  onToggleLockField?: (key: string) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onInlineEditCommit?: (key: string, newText: string) => void;
}

export type { ZoomMode } from '../features/canvas/useCanvasZoom';

export const StudioCanvas: React.FC<StudioCanvasProps> = ({
  template,
  formData,
  offset,
  colorAdjustments,
  cropMarks,
  onCreateTemplate,
  onOpenHome,
  onUpdateTemplateFields,
  onCommitTemplateFields,
  studioMode = 'print',
  selectedFieldKey: controlledSelectedFieldKey,
  onSelectFieldKey,
  onAddField,
  onRemoveField,
  onDuplicateField,
  onToggleLockField,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onInlineEditCommit,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [copyTracker, setCopyTracker] = useState<{ templateId: string | null; index: number }>({
    templateId: template?.id ?? null,
    index: 1,
  });
  const [internalSelectedKey, setInternalSelectedKey] = useState<string | null>(null);
  const selectedFieldKey =
    controlledSelectedFieldKey !== undefined ? controlledSelectedFieldKey : internalSelectedKey;

  const handleSelectField = useCallback(
    (key: string | null) => {
      if (onSelectFieldKey) onSelectFieldKey(key);
      else setInternalSelectedKey(key);
    },
    [onSelectFieldKey]
  );

  const [inlineSession, setInlineSession] = useState<{
    templateId: string | null;
    mode: 'print' | 'design';
    key: string | null;
    value: string;
  }>({ templateId: template?.id ?? null, mode: studioMode, key: null, value: '' });
  const inlineInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  const editingInlineKey =
    inlineSession.templateId === (template?.id ?? null) && inlineSession.mode === studioMode
      ? inlineSession.key
      : null;
  const inlineValue = editingInlineKey ? inlineSession.value : '';

  const selectedField = useMemo(() => {
    if (!template || !selectedFieldKey) return null;
    return template.fields.find((f) => f.key === selectedFieldKey) || null;
  }, [template, selectedFieldKey]);

  const totalThermalCopies = Number(formData._thermalCopies ?? 1);
  const rawPreviewIndex =
    copyTracker.templateId === (template?.id ?? null) ? copyTracker.index : 1;
  const effectivePreviewIndex = Math.min(
    Math.max(1, rawPreviewIndex),
    Math.max(1, totalThermalCopies)
  );

  const widthMm = template?.dimensions.widthMm ?? 100;
  const heightMm = template?.dimensions.heightMm ?? 50;

  const { zoomMode, setZoomMode, effectiveScale } = useCanvasZoom(
    scrollContainerRef,
    widthMm,
    heightMm,
    Boolean(template)
  );

  const colorFilter = useMemo(
    () => (colorAdjustments ? buildColorFilterCss(colorAdjustments) : 'none'),
    [colorAdjustments]
  );

  const cropMarksSvg = useMemo(() => {
    if (!cropMarks?.enabled || !template) return '';
    return sanitizeSvg(
      generateCropMarksSvg({
        widthMm: template.dimensions.widthMm,
        heightMm: template.dimensions.heightMm,
        grid: template.grid,
        settings: cropMarks,
      })
    );
  }, [template, cropMarks]);

  const manipulation = useFieldManipulation({
    template,
    effectiveScale,
    widthMm,
    heightMm,
    selectedFieldKey,
    onSelectField: handleSelectField,
    onUpdateTemplateFields,
    onCommitTemplateFields,
  });

  const handleDoubleClickBox = (field: TemplateField) => {
    if (studioMode !== 'design' || field.type === 'svg') return;
    const currentVal =
      formData[field.key] !== undefined ? formData[field.key] : (field.defaultValue ?? '');
    setInlineSession({
      templateId: template?.id ?? null,
      mode: studioMode,
      key: field.key,
      value: String(currentVal),
    });
  };

  const handleCommitInlineEdit = useCallback(() => {
    if (!editingInlineKey) return;
    if (onInlineEditCommit) {
      onInlineEditCommit(editingInlineKey, inlineValue);
    } else if (onUpdateTemplateFields && template) {
      const nextFields = template.fields.map((f) =>
        f.key === editingInlineKey ? { ...f, defaultValue: inlineValue } : f
      );
      onUpdateTemplateFields(nextFields);
    }
    setInlineSession((prev) => ({ ...prev, key: null }));
  }, [editingInlineKey, inlineValue, onInlineEditCommit, onUpdateTemplateFields, template]);

  useEffect(() => {
    if (editingInlineKey && inlineInputRef.current) {
      inlineInputRef.current.focus();
      inlineInputRef.current.select();
    }
  }, [editingInlineKey]);

  useDesignCanvasShortcuts({
    studioMode,
    template,
    widthMm,
    heightMm,
    selectedFieldKey,
    selectedField,
    editingInlineKey,
    isGestureActive: Boolean(manipulation.activeDraggingKey || manipulation.isResizing),
    canUndo,
    canRedo,
    onUndo,
    onRedo,
    onDuplicateField,
    onRemoveField,
    onSelectField: handleSelectField,
    onCancelGesture: manipulation.cancelActiveGesture,
    onCancelInlineEdit: () => setInlineSession((prev) => ({ ...prev, key: null })),
    onUpdateTemplateFields,
    onCommitTemplateFields,
  });

  return (
    <div
      role="region"
      aria-label="Área de visualização da folha de impressão"
      className={`${styles.region} studio-canvas-bg`}
    >
      {studioMode === 'design' && template && onAddField && (
        <div className={styles.dockWrap}>
          <StudioFloatingDock
            onAddField={onAddField}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={onUndo || (() => {})}
            onRedo={onRedo || (() => {})}
            selectedField={selectedField}
            onDuplicateSelected={
              selectedField && onDuplicateField ? () => onDuplicateField(selectedField) : undefined
            }
            onDeleteSelected={
              selectedField && onRemoveField ? () => onRemoveField(selectedField.key) : undefined
            }
            onToggleLockSelected={
              selectedField && onToggleLockField
                ? () => onToggleLockField(selectedField.key)
                : undefined
            }
          />
        </div>
      )}

      <div
        ref={scrollContainerRef}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            handleSelectField(null);
            if (editingInlineKey) handleCommitInlineEdit();
          }
        }}
        className={styles.scrollArea}
      >
        {template ? (
          <div style={{ transform: `scale(${effectiveScale})`, transformOrigin: 'center center' }} className={styles.scaleStage}>
            <div
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  handleSelectField(null);
                  if (editingInlineKey) handleCommitInlineEdit();
                }
              }}
              style={{
                width: `${widthMm}mm`,
                height: `${heightMm}mm`,
                filter: colorFilter,
              }}
              className={`${styles.paperSheet} paper-shadow`}
            >
              <div className={styles.renderLayer}>
                {template.render({
                  data: formData,
                  offset,
                  isPreview: true,
                  copyIndex: effectivePreviewIndex,
                  copyTotal: totalThermalCopies,
                  hideSingleCopy: formData._hideSingleCopy !== false,
                })}
              </div>

              {onUpdateTemplateFields && !template.grid && (
                <CanvasFieldOverlay
                  template={template}
                  studioMode={studioMode}
                  selectedFieldKey={selectedFieldKey}
                  hoveredFieldKey={manipulation.hoveredFieldKey}
                  activeDraggingKey={manipulation.activeDraggingKey}
                  isResizing={manipulation.isResizing}
                  editingInlineKey={editingInlineKey}
                  inlineValue={inlineValue}
                  inlineInputRef={inlineInputRef}
                  activeGuides={manipulation.activeGuides}
                  onSelectField={handleSelectField}
                  onDoubleClickBox={handleDoubleClickBox}
                  onChangeInlineValue={(value) =>
                    setInlineSession((prev) => ({ ...prev, value }))
                  }
                  onCommitInlineEdit={handleCommitInlineEdit}
                  onCancelInlineEdit={() =>
                    setInlineSession((prev) => ({ ...prev, key: null }))
                  }
                  onPointerDownBox={manipulation.handlePointerDownBox}
                  onPointerMoveBox={manipulation.handlePointerMoveBox}
                  onPointerUpBox={manipulation.handlePointerUpBox}
                  onHoverField={manipulation.setHoveredFieldKey}
                  onResizePointerDown={manipulation.handleResizePointerDown}
                  onResizePointerMove={manipulation.handleResizePointerMove}
                  onResizePointerUp={manipulation.handleResizePointerUp}
                />
              )}

              {cropMarksSvg && (
                <div
                  className={styles.cropMarksLayer}
                  dangerouslySetInnerHTML={{ __html: cropMarksSvg }}
                />
              )}
            </div>
          </div>
        ) : (
          <div className={`${styles.emptyCard} surface-glass`}>
            <div className={styles.emptyIcon}>
              <Layers size={20} aria-hidden="true" />
            </div>
            <div>
              <h3 className={styles.emptyTitle}>Nenhum modelo selecionado</h3>
              <p className={styles.emptyDesc}>
                Selecione um modelo na barra lateral à esquerda ou crie uma etiqueta personalizada para começar.
              </p>
            </div>
            <div className={styles.emptyActions}>
              {onOpenHome && (
                <button type="button" onClick={onOpenHome} className="btn-tactile fp-btn fp-btn--primary">
                  <Home size={14} aria-hidden="true" />
                  <span>Ir para o Início</span>
                </button>
              )}
              {onCreateTemplate && (
                <button type="button" onClick={onCreateTemplate} className="btn-tactile fp-btn fp-btn--secondary">
                  <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
                  <span>Criar Novo Modelo</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {template && (
        <CanvasZoomBar
          template={template}
          totalThermalCopies={totalThermalCopies}
          effectivePreviewIndex={effectivePreviewIndex}
          onChangePreviewIndex={(index) =>
            setCopyTracker({ templateId: template.id, index })
          }
          zoomMode={zoomMode}
          onChangeZoomMode={setZoomMode}
        />
      )}
    </div>
  );
};
