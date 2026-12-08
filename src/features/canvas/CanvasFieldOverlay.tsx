import React from 'react';
import { Lock } from 'lucide-react';
import { Template, TemplateField } from '../../types/template';
import { ResizeHandle } from './useFieldManipulation';
import styles from './CanvasFieldOverlay.module.css';

interface CanvasFieldOverlayProps {
  template: Template;
  studioMode: 'print' | 'design';
  selectedFieldKey: string | null;
  hoveredFieldKey: string | null;
  activeDraggingKey: string | null;
  isResizing: boolean;
  editingInlineKey: string | null;
  inlineValue: string;
  inlineInputRef: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  activeGuides: { x?: number; y?: number };
  onSelectField: (key: string | null) => void;
  onDoubleClickBox: (field: TemplateField) => void;
  onChangeInlineValue: (val: string) => void;
  onCommitInlineEdit: () => void;
  onCancelInlineEdit: () => void;
  onPointerDownBox: (e: React.PointerEvent<HTMLDivElement>, field: TemplateField) => void;
  onPointerMoveBox: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUpBox: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerCancel?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onHoverField: (key: string | null) => void;
  onResizePointerDown: (
    e: React.PointerEvent<HTMLDivElement>,
    handle: ResizeHandle,
    field: TemplateField
  ) => void;
  onResizePointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onResizePointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
}

const RESIZE_HANDLES: { handle: ResizeHandle; className: string }[] = [
  { handle: 'nw', className: styles.handleNw },
  { handle: 'n', className: styles.handleN },
  { handle: 'ne', className: styles.handleNe },
  { handle: 'e', className: styles.handleE },
  { handle: 'se', className: styles.handleSe },
  { handle: 's', className: styles.handleS },
  { handle: 'sw', className: styles.handleSw },
  { handle: 'w', className: styles.handleW },
];

export const CanvasFieldOverlay: React.FC<CanvasFieldOverlayProps> = ({
  template,
  studioMode,
  selectedFieldKey,
  hoveredFieldKey,
  activeDraggingKey,
  isResizing,
  editingInlineKey,
  inlineValue,
  inlineInputRef,
  activeGuides,
  onSelectField,
  onDoubleClickBox,
  onChangeInlineValue,
  onCommitInlineEdit,
  onCancelInlineEdit,
  onPointerDownBox,
  onPointerMoveBox,
  onPointerUpBox,
  onPointerCancel,
  onHoverField,
  onResizePointerDown,
  onResizePointerMove,
  onResizePointerUp,
}) => {
  return (
    <>
      <div
        className={styles.overlay}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onSelectField(null);
            if (editingInlineKey) onCommitInlineEdit();
          }
        }}
      >
        <div className={styles.safeMargin} title="Margem técnica de segurança de 2mm" />

        {template.fields.map((field) => {
          const isSelected = selectedFieldKey === field.key;
          const isDraggingThis = activeDraggingKey === field.key;
          const isResizingThis = isResizing && isSelected;
          const isHoveredThis = hoveredFieldKey === field.key && !activeDraggingKey && !isResizing;
          const isEditingInline = editingInlineKey === field.key;
          const fx = field.xMm ?? 0;
          const fy = field.yMm ?? 0;
          const fw = field.widthMm ?? 30;
          const fh = field.heightMm ?? 8;

          let stateClass = studioMode === 'design' ? styles.fieldBoxDesign : styles.fieldBoxIdle;
          if (isSelected || isDraggingThis) {
            stateClass = field.locked ? styles.fieldBoxSelectedLocked : styles.fieldBoxSelected;
          } else if (isHoveredThis) {
            stateClass = field.locked ? styles.fieldBoxHoveredLocked : styles.fieldBoxHovered;
          }

          return (
            <div
              key={field.key}
              data-editor-field-key={studioMode === 'design' ? field.key : undefined}
              role={studioMode === 'design' ? 'button' : undefined}
              tabIndex={studioMode === 'design' && !isEditingInline ? 0 : -1}
              aria-label={`Elemento ${field.label}${field.locked ? ', bloqueado' : ''}`}
              aria-pressed={studioMode === 'design' ? isSelected : undefined}
              onFocus={() => {
                if (studioMode === 'design') onSelectField(field.key);
              }}
              onKeyDown={(e) => {
                if (studioMode === 'design' && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectField(field.key);
                  if (e.key === 'Enter') onDoubleClickBox(field);
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectField(field.key);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onDoubleClickBox(field);
              }}
              onPointerDown={(e) => onPointerDownBox(e, field)}
              onPointerMove={onPointerMoveBox}
              onPointerUp={onPointerUpBox}
              onPointerCancel={onPointerCancel ?? onPointerUpBox}
              onLostPointerCapture={onPointerCancel}
              onPointerEnter={() => onHoverField(field.key)}
              onPointerLeave={() => {
                if (!activeDraggingKey) onHoverField(null);
              }}
              style={{
                position: 'absolute',
                left: `${fx}mm`,
                top: `${fy}mm`,
                width: `${fw}mm`,
                height: `${fh}mm`,
                cursor: field.locked ? 'default' : isDraggingThis ? 'grabbing' : 'grab',
              }}
              title={
                field.locked
                  ? `Caixa bloqueada: "${field.label}"`
                  : studioMode === 'design'
                  ? `Duplo clique para editar texto inline • Arrastar "${field.label}" (${fx.toFixed(1)}mm, ${fy.toFixed(1)}mm)`
                  : `Elemento "${field.label}"`
              }
              className={`${styles.fieldBox} ${stateClass}`}
            >
              {isEditingInline && (
                <div
                  className={styles.inlineWrap}
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  {field.type === 'textarea' ? (
                    <textarea
                      ref={inlineInputRef as React.RefObject<HTMLTextAreaElement>}
                      value={inlineValue}
                      onChange={(e) => onChangeInlineValue(e.target.value)}
                      onBlur={onCommitInlineEdit}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                          e.preventDefault();
                          onCommitInlineEdit();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          e.stopPropagation();
                          onCancelInlineEdit();
                        }
                      }}
                      style={{
                        fontSize: `${field.fontSizePt || 8.5}pt`,
                        textAlign: field.textAlign || 'left',
                      }}
                      className={styles.inlineTextarea}
                    />
                  ) : (
                    <input
                      ref={inlineInputRef as React.RefObject<HTMLInputElement>}
                      type="text"
                      value={inlineValue}
                      onChange={(e) => onChangeInlineValue(e.target.value)}
                      onBlur={onCommitInlineEdit}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          onCommitInlineEdit();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          e.stopPropagation();
                          onCancelInlineEdit();
                        }
                      }}
                      style={{
                        fontSize: `${field.fontSizePt || 8.5}pt`,
                        textAlign: field.textAlign || 'left',
                      }}
                      className={styles.inlineInput}
                    />
                  )}
                </div>
              )}

              {(isSelected || isDraggingThis || isResizingThis) && !isEditingInline && (
                <div
                  className={`badge-tooltip-popover ${styles.dimPopover} ${
                    fy < 7 ? styles.dimPopoverBottom : styles.dimPopoverTop
                  }`}
                >
                  {field.locked && (
                    <Lock size={10} style={{ color: 'var(--feedback-error)' }} aria-hidden="true" />
                  )}
                  <span>
                    {fw.toFixed(1)} × {fh.toFixed(1)} mm
                  </span>
                  <span className={styles.dimPopoverCoords}>
                    ({fx.toFixed(1)}, {fy.toFixed(1)})
                  </span>
                </div>
              )}

              {isSelected &&
                !field.locked &&
                !isEditingInline &&
                RESIZE_HANDLES.map(({ handle, className }) => (
                  <div
                    key={handle}
                    aria-hidden="true"
                    onPointerDown={(e) => onResizePointerDown(e, handle, field)}
                    onPointerMove={onResizePointerMove}
                    onPointerUp={onResizePointerUp}
                    onPointerCancel={onPointerCancel ?? onResizePointerUp}
                    onLostPointerCapture={onPointerCancel}
                    className={`${styles.handle} ${className}`}
                  />
                ))}
            </div>
          );
        })}
      </div>

      {activeDraggingKey && (
        <div className={styles.guidesLayer}>
          {typeof activeGuides.x === 'number' && (
            <div style={{ left: `${activeGuides.x}mm` }} className={styles.guideX} />
          )}
          {typeof activeGuides.y === 'number' && (
            <div style={{ top: `${activeGuides.y}mm` }} className={styles.guideY} />
          )}
        </div>
      )}
    </>
  );
};
