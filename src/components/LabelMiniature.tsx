import React from 'react';
import { Template } from '../types/template';
import styles from './LabelMiniature.module.css';

interface LabelMiniatureProps {
  template: Template;
  variant?: 'card' | 'sidebar';
}

/**
 * Miniatura geométrica proporcional às dimensões reais em milímetros do modelo.
 */
export const LabelMiniature: React.FC<LabelMiniatureProps> = ({
  template,
  variant = 'card',
}) => {
  const widthMm = Math.max(1, template.dimensions.widthMm || 80);
  const heightMm = Math.max(1, template.dimensions.heightMm || 50);
  const maxWidth = variant === 'sidebar' ? 28 : 48;
  const maxHeight = variant === 'sidebar' ? 24 : 38;
  const ratio = Math.min(maxWidth / widthMm, maxHeight / heightMm);
  const w = Math.max(variant === 'sidebar' ? 12 : 18, Math.round(widthMm * ratio));
  const h = Math.max(variant === 'sidebar' ? 10 : 14, Math.round(heightMm * ratio));

  if (variant === 'sidebar') {
    const gridCols = template.grid ? Math.min(Math.max(1, template.grid.cols), 4) : 1;
    const gridRows = template.grid ? Math.min(Math.max(1, template.grid.rows), 4) : 1;
    const cellCount = gridCols * gridRows;

    return (
      <div aria-hidden="true" className={styles.wrap} style={{ width: `${maxWidth}px`, height: `${maxHeight}px` }}>
        <div className={`${styles.paper} ${styles.paperSidebar}`} style={{ width: `${w}px`, height: `${h}px` }}>
          {template.grid ? (
            <div
              className={styles.grid}
              style={{
                gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
                gridTemplateRows: `repeat(${gridRows}, 1fr)`,
              }}
            >
              {Array.from({ length: cellCount }).map((_, i) => (
                <div key={i} className={styles.cellSidebar} />
              ))}
            </div>
          ) : (
            <div className={styles.lines}>
              <div className={styles.lineStrong} />
              <div className={styles.lineMuted} />
            </div>
          )}
        </div>
      </div>
    );
  }

  const gridCols = template.grid ? Math.min(Math.max(1, template.grid.cols), 4) : 1;
  const gridRows = template.grid ? Math.min(Math.max(1, template.grid.rows), 5) : 1;
  const cellCount = gridCols * gridRows;
  const showFooterStubs = h >= 22;

  return (
    <div aria-hidden="true" className={styles.wrap} style={{ width: '56px', height: '46px' }}>
      <div className={`${styles.paper} ${styles.paperCard}`} style={{ width: `${w}px`, height: `${h}px` }}>
        {template.grid ? (
          <div
            className={styles.grid}
            style={{
              gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
              gridTemplateRows: `repeat(${gridRows}, 1fr)`,
            }}
          >
            {Array.from({ length: cellCount }).map((_, i) => (
              <div key={i} className={styles.cellCard} />
            ))}
          </div>
        ) : (
          <>
            <div className={styles.lines}>
              <div className={styles.lineStrong} />
              <div className={styles.lineMuted} />
            </div>
            {showFooterStubs && (
              <div className={styles.cardBottom}>
                <div className={styles.bars}>
                  <div className={styles.barFull} />
                  <div className={styles.barMid} />
                  <div className={styles.barFull} />
                  <div className={styles.barWide} />
                  <div className={styles.barMid} />
                </div>
                <div className={styles.qrStub} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
