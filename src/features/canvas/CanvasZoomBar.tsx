import React from 'react';
import { ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { Template } from '../../types/template';
import { ZoomMode } from './useCanvasZoom';
import styles from './CanvasZoomBar.module.css';

interface CanvasZoomBarProps {
  template: Template;
  totalThermalCopies: number;
  effectivePreviewIndex: number;
  onChangePreviewIndex: (nextIndex: number) => void;
  zoomMode: ZoomMode;
  onChangeZoomMode: (mode: ZoomMode) => void;
}

export const CanvasZoomBar: React.FC<CanvasZoomBarProps> = ({
  template,
  totalThermalCopies,
  effectivePreviewIndex,
  onChangePreviewIndex,
  zoomMode,
  onChangeZoomMode,
}) => {
  return (
    <div className={styles.wrap}>
      <div role="toolbar" aria-label="Controles de Visualização e Zoom" className={`${styles.bar} surface-glass`}>
        <div className={styles.dimLabel}>
          <span>
            {template.dimensions.widthMm} × {template.dimensions.heightMm} mm
          </span>
        </div>

        {!template.grid && totalThermalCopies > 1 && (
          <div className={styles.copiesGroup}>
            <button
              type="button"
              onClick={() => onChangePreviewIndex(Math.max(1, effectivePreviewIndex - 1))}
              disabled={effectivePreviewIndex <= 1}
              className={`btn-tactile ${styles.copyArrowBtn}`}
              title="Cópia anterior"
              aria-label="Cópia térmica anterior"
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <div className={styles.copyText}>
              <Copy size={12} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} aria-hidden="true" />
              <span>
                {effectivePreviewIndex} de {totalThermalCopies}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                onChangePreviewIndex(Math.min(totalThermalCopies, effectivePreviewIndex + 1))
              }
              disabled={effectivePreviewIndex >= totalThermalCopies}
              className={`btn-tactile ${styles.copyArrowBtn}`}
              title="Próxima cópia"
              aria-label="Próxima cópia térmica"
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className={styles.zoomModes}>
          {(['fit', '100', '150', '200'] as ZoomMode[]).map((mode) => {
            const isActive = zoomMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeZoomMode(mode)}
                aria-pressed={isActive}
                className={`${styles.zoomBtn} ${isActive ? styles.zoomBtnActive : ''}`}
              >
                {mode === 'fit' ? 'Ajustar' : `${mode}%`}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
