import React, { useId } from 'react';
import {
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Upload,
  Trash2,
  Palette,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { applySvgAdjustments, getSvgTransformStyle, SVG_PRESET_COLORS } from '../utils/svgTransform';
import styles from '../styles/inspector.module.css';

interface SvgPropertiesControlProps {
  svgContent: string;
  onChangeSvgContent: (content: string) => void;
  fill?: string;
  onChangeFill: (fill: string) => void;
  stroke?: string;
  onChangeStroke: (stroke: string) => void;
  strokeWidth?: number;
  onChangeStrokeWidth: (width: number) => void;
  rotation?: 0 | 90 | 180 | 270;
  onChangeRotation: (rotation: 0 | 90 | 180 | 270) => void;
  flipH?: boolean;
  onChangeFlipH: (flip: boolean) => void;
  flipV?: boolean;
  onChangeFlipV: (flip: boolean) => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove?: () => void;
  label?: string;
  showPreview?: boolean;
}

export const SvgPropertiesControl: React.FC<SvgPropertiesControlProps> = ({
  svgContent,
  onChangeSvgContent,
  fill = '',
  onChangeFill,
  stroke = '',
  onChangeStroke,
  strokeWidth = 0,
  onChangeStrokeWidth,
  rotation = 0,
  onChangeRotation,
  flipH = false,
  onChangeFlipH,
  flipV = false,
  onChangeFlipV,
  onFileUpload,
  onRemove,
  label = 'Propriedades do SVG',
  showPreview = true,
}) => {
  const [showCode, setShowCode] = React.useState(false);
  const [confirmRemove, setConfirmRemove] = React.useState(false);
  const uploadInput = React.useRef<HTMLInputElement>(null);
  const strokeId = useId();
  const strokeWidthId = useId();
  const strokeTrimmed = stroke.trim();
  const invalidStroke = Boolean(strokeTrimmed) && !/^(none|#[0-9a-fA-F]{3,8}|currentColor)$/i.test(strokeTrimmed);

  React.useEffect(() => {
    if (!confirmRemove) return;
    const timer = setTimeout(() => setConfirmRemove(false), 3000);
    return () => clearTimeout(timer);
  }, [confirmRemove]);

  const previewSvg = React.useMemo(() => {
    return applySvgAdjustments(
      svgContent ||
        '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="40" fill="none" stroke="black" stroke-width="4"/></svg>',
      { fill, stroke, strokeWidth }
    );
  }, [svgContent, fill, stroke, strokeWidth]);

  const transformStyle = React.useMemo(() => {
    return getSvgTransformStyle({ rotation, flipH, flipV });
  }, [rotation, flipH, flipV]);

  const handleRotate = () => {
    const next: 0 | 90 | 180 | 270 = rotation === 0 ? 90 : rotation === 90 ? 180 : rotation === 180 ? 270 : 0;
    onChangeRotation(next);
  };

  return (
    <div className={styles.cardSubtle}>
      <div className={styles.sectionHead}>
        <span className={styles.fieldLabel} style={{ fontWeight: 600 }}>
          <Palette size={14} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
          <span>{label}</span>
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            onClick={() => uploadInput.current?.click()}
            aria-label="Importar arquivo SVG"
            className="btn-tactile fp-btn fp-btn--secondary"
            style={{
              padding: '4px 8px',
              fontSize: '11px',
              color: 'var(--accent-text)',
              borderColor: 'var(--accent-soft-border)',
            }}
          >
            <Upload size={12} aria-hidden="true" />
            <span>Importar SVG</span>
          </button>
          <input ref={uploadInput} type="file" accept=".svg,image/svg+xml" aria-label="Importar arquivo SVG" hidden onChange={(event) => {
            onFileUpload(event);
            event.currentTarget.value = '';
          }} />
          {onRemove && (
            <button
              type="button"
              onClick={() => {
                if (!confirmRemove) {
                  setConfirmRemove(true);
                  return;
                }
                setConfirmRemove(false);
                onRemove();
              }}
              className={`btn-tactile fp-btn ${confirmRemove ? 'fp-btn--danger' : 'fp-btn--secondary'}`}
              style={confirmRemove ? { padding: '4px 8px', fontSize: '11px' } : {
                padding: '4px 8px',
                color: 'var(--feedback-error)',
                borderColor: 'var(--feedback-error-border)',
              }}
              title={confirmRemove ? 'Clique novamente para confirmar a remoção' : 'Remover SVG'}
              aria-label={confirmRemove ? 'Confirmar remoção do SVG' : 'Remover SVG'}
            >
              <Trash2 size={12} aria-hidden="true" />
              {confirmRemove && <span>Confirmar</span>}
            </button>
          )}
        </div>
      </div>

      {showPreview && (
        <div
          className={styles.card}
          style={{ flexDirection: 'row', alignItems: 'center', gap: '10px', padding: '8px' }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              flexShrink: 0,
              background: 'var(--surface-subtle)',
              borderRadius: '4px',
              border: '1px solid var(--border-default)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '4px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
                ...transformStyle,
              }}
              dangerouslySetInnerHTML={{ __html: previewSvg }}
            />
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '11px', color: 'var(--foreground-muted)' }}>Transformações Rápidas</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleRotate}
                className="btn-tactile fp-btn fp-btn--secondary"
                style={{ padding: '4px 8px', fontSize: '11px' }}
                title="Girar 90 graus no sentido horário"
                aria-label="Girar 90 graus no sentido horário"
              >
                <RotateCw size={12} style={{ color: 'var(--foreground-muted)' }} aria-hidden="true" />
                <span>{rotation}°</span>
              </button>

              <button
                type="button"
                aria-pressed={flipH}
                onClick={() => onChangeFlipH(!flipH)}
                className={`btn-tactile fp-btn ${flipH ? 'fp-btn--accent' : 'fp-btn--secondary'}`}
                style={{ padding: '4px 8px', fontSize: '11px' }}
                title="Espelhar Horizontalmente"
                aria-label="Espelhar horizontalmente"
              >
                <FlipHorizontal size={12} aria-hidden="true" />
                <span>Flip H</span>
              </button>

              <button
                type="button"
                aria-pressed={flipV}
                onClick={() => onChangeFlipV(!flipV)}
                className={`btn-tactile fp-btn ${flipV ? 'fp-btn--accent' : 'fp-btn--secondary'}`}
                style={{ padding: '4px 8px', fontSize: '11px' }}
                title="Espelhar Verticalmente"
                aria-label="Espelhar verticalmente"
              >
                <FlipVertical size={12} aria-hidden="true" />
                <span>Flip V</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={styles.fieldRow}>
        <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--foreground-secondary)' }}>
          Cor de Preenchimento (Fill)
        </span>
        <div role="group" aria-label="Cores de preenchimento" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {SVG_PRESET_COLORS.map((c) => {
            const isSelected = fill === c.value || (!fill && c.value === '#000000');
            return (
              <button
                key={c.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onChangeFill(c.value)}
                className="btn-tactile"
                style={{
                  padding: '3px',
                  borderRadius: '999px',
                  border: isSelected ? '2px solid var(--accent-primary)' : '1px solid var(--border-strong)',
                  boxShadow: isSelected ? '0 0 0 2px var(--accent-soft-bg)' : 'none',
                }}
                title={c.label}
                aria-label={c.label}
              >
                <span
                  style={{
                    width: '16px',
                    height: '16px',
                    borderRadius: '999px',
                    display: 'block',
                    border: '1px solid rgba(20,20,19,0.12)',
                    backgroundColor: c.value === 'none' ? 'transparent' : c.value,
                    backgroundImage:
                      c.value === 'none'
                        ? 'linear-gradient(45deg, #ddd 25%, transparent 25%), linear-gradient(-45deg, #ddd 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ddd 75%), linear-gradient(-45deg, transparent 75%, #ddd 75%)'
                        : undefined,
                    backgroundSize: '4px 4px',
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.grid2} style={{ paddingTop: '6px', borderTop: '1px solid var(--border-default)' }}>
        <div className={styles.fieldRow}>
          <label htmlFor={strokeId} style={{ fontSize: '11px', fontWeight: 500, color: 'var(--foreground-secondary)' }}>
            Contorno (Stroke)
          </label>
          <input
            id={strokeId}
            type="text"
            value={stroke}
            aria-invalid={invalidStroke || undefined}
            onChange={(e) => onChangeStroke(e.target.value)}
            placeholder="ex: #000 ou none"
            className="fp-input"
            style={{ height: '28px', fontSize: '11px', fontFamily: 'var(--font-mono)' }}
          />
          {invalidStroke && (
            <span style={{ fontSize: '11px', color: 'var(--feedback-error)' }} role="status">
              Use hex (#000) ou none.
            </span>
          )}
        </div>

        <div className={styles.fieldRow}>
          <label htmlFor={strokeWidthId} style={{ fontSize: '11px', fontWeight: 500, color: 'var(--foreground-secondary)' }}>
            Espessura (viewBox)
          </label>
          <input
            id={strokeWidthId}
            type="number"
            min={0}
            max={10}
            step={0.5}
            value={strokeWidth}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              onChangeStrokeWidth(Number.isFinite(parsed) ? Math.max(0, Math.min(10, parsed)) : 0);
            }}
            className="fp-input"
            style={{ height: '28px', fontSize: '11px', fontFamily: 'var(--font-mono)' }}
          />
        </div>
      </div>

      <div style={{ paddingTop: '6px', borderTop: '1px solid var(--border-default)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
          <button
            type="button"
            aria-expanded={showCode}
            aria-label={showCode ? 'Ocultar código SVG' : 'Editar código SVG diretamente'}
            onClick={() => setShowCode(!showCode)}
            className="fp-btn fp-btn--ghost"
            style={{ padding: '4px 6px', fontSize: '11px', color: 'var(--accent-text)' }}
          >
            {showCode ? <Minimize2 size={12} aria-hidden="true" /> : <Maximize2 size={12} aria-hidden="true" />}
            <span>{showCode ? 'Ocultar Código SVG' : 'Editar Código SVG Diretamente'}</span>
          </button>
          <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--foreground-muted)' }}>
            {svgContent.length} bytes
          </span>
        </div>

        {showCode && (
          <textarea
            aria-label="Código fonte SVG"
            rows={4}
            value={svgContent}
            onChange={(e) => onChangeSvgContent(e.target.value)}
            placeholder="<svg ...>...</svg>"
            className="fp-textarea"
            style={{ fontSize: '11px', fontFamily: 'var(--font-mono)' }}
          />
        )}
      </div>
    </div>
  );
};
