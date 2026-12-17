import React from 'react';
import { Template } from '../types/template';
import styles from './LabelMiniature.module.css';

interface LabelMiniatureProps {
  template: Template;
  variant?: 'card' | 'sidebar' | 'gallery';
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
  const maxWidth = variant === 'sidebar' ? 28 : variant === 'gallery' ? 156 : 48;
  const maxHeight = variant === 'sidebar' ? 24 : variant === 'gallery' ? 104 : 38;
  const ratio = Math.min(maxWidth / widthMm, maxHeight / heightMm);
  const w = Math.max(variant === 'sidebar' ? 12 : variant === 'gallery' ? 44 : 18, Math.round(widthMm * ratio));
  const h = Math.max(variant === 'sidebar' ? 10 : variant === 'gallery' ? 32 : 14, Math.round(heightMm * ratio));

  // A galeria mostra a posição dos campos sem carregar SVGs ou valores pessoais.
  if (variant === 'gallery' && !template.grid && template.fields.some(field => field.xMm != null)) {
    return (
      <div aria-hidden="true" className={styles.wrap}>
        <svg className={styles.proof} width={w} height={h} viewBox={`0 0 ${widthMm} ${heightMm}`}>
          {template.fields.map(field => {
            const width = field.widthMm ?? widthMm;
            const height = field.heightMm ?? 6;
            const size = Math.min(height * .8, (field.fontSizePt ?? 12) * 25.4 / 72);
            return (
              <svg key={field.key} x={field.xMm ?? 0} y={field.yMm ?? 0} width={width} height={height} overflow="hidden">
                {field.type === 'barcode' ? (
                  <g fill="currentColor">
                    {Array.from({ length: 26 }, (_, i) => (
                      <rect key={i} x={i * width / 26} width={width * (i % 3 + 1) / 96} height={height} />
                    ))}
                  </g>
                ) : (
                  <text x={0} y={size} fontSize={size} fontWeight={field.fontWeight === 'normal' ? 400 : 650}>
                    {field.label}
                  </text>
                )}
              </svg>
            );
          })}
        </svg>
      </div>
    );
  }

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
  const wrapWidth = variant === 'gallery' ? 164 : 56;
  const wrapHeight = variant === 'gallery' ? 112 : 46;

  return (
    <div aria-hidden="true" className={styles.wrap} style={{ width: `${wrapWidth}px`, height: `${wrapHeight}px` }}>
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
