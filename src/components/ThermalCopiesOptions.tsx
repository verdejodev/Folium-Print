import React, { useId } from 'react';
import { Copy } from 'lucide-react';
import styles from '../styles/inspector.module.css';

interface ThermalCopiesOptionsProps {
  copies: number;
  hideSingleCopy: boolean;
  onChangeCopies: (copies: number) => void;
  onChangeHideSingleCopy: (hide: boolean) => void;
}

export const ThermalCopiesOptions: React.FC<ThermalCopiesOptionsProps> = ({
  copies,
  hideSingleCopy,
  onChangeCopies,
  onChangeHideSingleCopy,
}) => {
  const copiesInputId = useId();
  return (
    <div className={styles.card} style={{ userSelect: 'none' }}>
      <div className={styles.sectionHead}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--foreground-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Copy size={14} strokeWidth={1.8} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
          <span>Cópias e Numeração de Volume</span>
        </span>
        <span className="fp-badge">
          {copies} {copies === 1 ? 'cópia' : 'cópias'}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div className={styles.fieldRow}>
          <label htmlFor={copiesInputId} style={{ fontSize: '11px', color: 'var(--foreground-secondary)', fontWeight: 500 }}>
            Quantidade de Cópias (Páginas):
          </label>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              height: '32px',
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border-default)',
              borderRadius: '7px',
              overflow: 'hidden',
            }}
          >
            <button
              type="button"
              onClick={() => onChangeCopies(Math.max(1, copies - 1))}
              disabled={copies <= 1}
              className="btn-tactile"
              style={{
                height: '100%',
                width: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--foreground-secondary)',
                borderRight: '1px solid var(--border-default)',
                fontWeight: 600,
                opacity: copies <= 1 ? 0.35 : 1,
              }}
              title="Diminuir cópias"
              aria-label="Diminuir quantidade de cópias"
            >
              -
            </button>
            <input
              id={copiesInputId}
              type="number"
              min={1}
              max={999}
              value={copies}
              onChange={(e) => onChangeCopies(Math.max(1, Math.min(999, Number(e.target.value) || 1)))}
              className="clean-number-input"
              style={{
                flex: 1,
                height: '100%',
                textAlign: 'center',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                fontWeight: 600,
                background: 'transparent',
                border: 0,
                outline: 'none',
              }}
            />
            <button
              type="button"
              onClick={() => onChangeCopies(Math.min(999, copies + 1))}
              className="btn-tactile"
              style={{
                height: '100%',
                width: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--foreground-secondary)',
                borderLeft: '1px solid var(--border-default)',
                fontWeight: 600,
              }}
              title="Aumentar cópias"
              aria-label="Aumentar quantidade de cópias"
            >
              +
            </button>
          </div>
        </div>

        <div className={styles.segmented} style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))' }}>
          {[1, 2, 3, 5, 10, 20].map((qty) => {
            const isSelected = copies === qty;
            return (
              <button
                key={qty}
                type="button"
                onClick={() => onChangeCopies(qty)}
                style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', height: '24px' }}
                className={`btn-tactile ${styles.segBtn} ${isSelected ? styles.segBtnActive : ''}`}
              >
                {qty}
              </button>
            );
          })}
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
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
      </div>
    </div>
  );
};
