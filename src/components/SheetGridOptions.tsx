import React, { useId } from 'react';
import { TemplateGrid } from '../types/template';
import { LayoutGrid, RotateCcw } from 'lucide-react';
import styles from '../styles/inspector.module.css';

interface SheetGridOptionsProps {
  grid: TemplateGrid;
  copies: number;
  startPosition: number;
  hideSingleCopy?: boolean;
  showCopies?: boolean;
  onChangeCopies: (copies: number) => void;
  onChangeStartPosition: (start: number) => void;
  onChangeHideSingleCopy?: (hide: boolean) => void;
}

export const SheetGridOptions: React.FC<SheetGridOptionsProps> = ({
  grid,
  copies,
  startPosition,
  hideSingleCopy = true,
  showCopies = true,
  onChangeCopies,
  onChangeStartPosition,
  onChangeHideSingleCopy,
}) => {
  const copiesId = useId();
  const startPosId = useId();
  const totalSlots = grid.rows * grid.cols;
  const endPosition = Math.min(totalSlots, startPosition + copies);
  const overflowSlots = Math.max(0, startPosition + copies - totalSlots);

  return (
    <div className={styles.card}>
      <div className={styles.sectionHead}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--foreground-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <LayoutGrid size={14} strokeWidth={1.8} style={{ color: 'var(--foreground-muted)' }} aria-hidden="true" />
          <span>Configuração da Folha ({totalSlots} etiquetas)</span>
        </span>
        <button
          type="button"
          onClick={() => {
            onChangeStartPosition(0);
            onChangeCopies(totalSlots);
          }}
          className="btn-tactile fp-btn fp-btn--ghost"
          style={{ padding: '4px 8px', fontSize: '11px' }}
          title="Resetar para folha cheia"
        >
          <RotateCcw size={11} strokeWidth={1.8} aria-hidden="true" />
          <span>Folha Cheia</span>
        </button>
      </div>

      <div className={showCopies ? styles.grid2 : styles.fieldRow}>
        {showCopies && (
          <div className={styles.fieldRow}>
            <label htmlFor={copiesId} style={{ fontSize: '11px', color: 'var(--foreground-secondary)' }}>
              Qtd. de Cópias: <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--foreground-primary)' }}>{copies}</strong>
            </label>
            <input
              id={copiesId}
              type="number"
              min={1}
              max={totalSlots}
              value={copies}
              onChange={(e) => {
                if (e.target.value === '') return;
                const parsed = Number(e.target.value);
                if (Number.isFinite(parsed)) onChangeCopies(Math.max(1, Math.min(totalSlots, Math.round(parsed))));
              }}
              onBlur={(e) => {
                const parsed = Number(e.target.value);
                onChangeCopies(Number.isFinite(parsed) && parsed >= 1 ? Math.min(totalSlots, Math.round(parsed)) : 1);
              }}
              className="fp-input"
            />
          </div>
        )}
        <div className={styles.fieldRow}>
          <label htmlFor={startPosId} style={{ fontSize: '11px', color: 'var(--foreground-secondary)' }}>
            Posição Inicial: <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--foreground-primary)' }}>#{startPosition + 1}</strong>
          </label>
          <input
            id={startPosId}
            type="number"
            min={1}
            max={totalSlots}
            value={startPosition + 1}
            onChange={(e) => {
              if (e.target.value === '') return;
              const parsed = Number(e.target.value);
              if (Number.isFinite(parsed)) {
                onChangeStartPosition(Math.max(0, Math.min(totalSlots - 1, Math.round(parsed) - 1)));
              }
            }}
            onBlur={(e) => {
              const parsed = Number(e.target.value);
              const pos = Number.isFinite(parsed) && parsed >= 1 ? Math.min(totalSlots - 1, Math.round(parsed) - 1) : 0;
              onChangeStartPosition(pos);
            }}
            className="fp-input"
          />
        </div>
      </div>

      <div>
        <div style={{ fontSize: '11px', color: 'var(--foreground-muted)', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)' }}>
          <span>Mapa da folha (selecione o início):</span>
          <span>
            {Math.min(copies, totalSlots - startPosition)} de {totalSlots}
          </span>
        </div>
        <div
          style={{
            display: 'grid',
            gap: '3px',
            padding: '4px',
            background: 'var(--surface-subtle)',
            borderRadius: '6px',
            border: '1px solid var(--border-default)',
            gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${grid.rows}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: totalSlots }, (_, i) => {
            const isFilled = i >= startPosition && i < endPosition;
            const isFirst = i === startPosition;

            return (
              <button
                key={i}
                type="button"
                onClick={() => onChangeStartPosition(i)}
                aria-label={`Selecionar etiqueta #${i + 1} como posição inicial`}
                aria-pressed={isFirst}
                title={`Etiqueta #${i + 1} ${isFilled ? '(Será impressa)' : '(Em branco/usada)'}`}
                className={styles.sheetMapBtn}
                style={{
                  background: isFirst
                    ? 'var(--color-primary)'
                    : isFilled
                    ? 'var(--accent-soft-bg)'
                    : 'var(--surface-card)',
                  border: isFirst
                    ? '1px solid var(--color-primary)'
                    : isFilled
                    ? '1px solid var(--accent-soft-border)'
                    : '1px solid var(--border-default)',
                }}
              />
            );
          })}
        </div>
        {overflowSlots > 0 && (
          <p className={styles.helperText} style={{ marginTop: '6px', color: 'var(--feedback-warning)' }} role="status">
            A folha comporta apenas {totalSlots - startPosition} etiqueta(s) a partir da posição #{startPosition + 1}; {overflowSlots} cópia(s) ficarão de fora.
          </p>
        )}
      </div>

      {onChangeHideSingleCopy && (
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '6px', borderTop: '1px solid var(--border-subtle)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={hideSingleCopy}
            onChange={(e) => onChangeHideSingleCopy(e.target.checked)}
            style={{ width: '14px', height: '14px', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
          />
          <span style={{ fontSize: '11px', color: 'var(--foreground-secondary)', lineHeight: 1.3 }}>
            Ocultar identificador de volume se for apenas 1 cópia
          </span>
        </label>
      )}
    </div>
  );
};
