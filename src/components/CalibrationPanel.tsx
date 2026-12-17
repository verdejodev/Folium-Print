import React, { useState, useId } from 'react';
import { CalibrationOffset } from '../types/template';
import { Sliders, ChevronDown, RotateCcw, HelpCircle, Printer, X } from 'lucide-react';
import styles from '../styles/inspector.module.css';

const COMMON_PRINTER_MODELS = [
  'Zebra ZD220',
  'Elgin L42 Pro',
  'Argox OS-214 Plus',
  'Bematech MP-4200',
  'Epson TM-T20',
];

interface CalibrationPanelProps {
  offset: CalibrationOffset;
  onChangeOffset: (newOffset: CalibrationOffset) => void;
  templateName: string;
  printerName?: string;
  onChangePrinterName?: (name: string) => void;
}

export const CalibrationPanel: React.FC<CalibrationPanelProps> = ({
  offset,
  onChangeOffset,
  templateName,
  printerName = '',
  onChangePrinterName,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const bodyId = useId();
  const offsetXId = useId();
  const offsetYId = useId();
  const printerNameId = useId();

  const handleReset = () => onChangeOffset({ offsetX: 0, offsetY: 0 });
  const hasOffset = offset.offsetX !== 0 || offset.offsetY !== 0;
  const nudgeOffset = (axis: 'offsetX' | 'offsetY', delta: number) => {
    const next = Math.max(-15, Math.min(15, Math.round((offset[axis] + delta) * 2) / 2));
    onChangeOffset({ ...offset, [axis]: next });
  };
  const setCollapsibleRef = React.useCallback((el: HTMLDivElement | null) => {
    if (el) el.inert = !isOpen;
  }, [isOpen]);

  return (
    <div style={{ border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xs)', background: 'var(--surface-card)', overflow: 'hidden' }}>
      <div style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={bodyId}
          onClick={() => setIsOpen(!isOpen)}
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', textAlign: 'left', gap: '8px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Sliders size={14} strokeWidth={1.8} style={{ color: 'var(--foreground-muted)' }} aria-hidden="true" />
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--foreground-primary)' }}>
              Calibração Mecânica (Offset mm)
            </span>
            {hasOffset && (
              <span className="fp-badge fp-badge--accent">
                X:{offset.offsetX > 0 ? `+${offset.offsetX}` : offset.offsetX} Y:{offset.offsetY > 0 ? `+${offset.offsetY}` : offset.offsetY} mm
              </span>
            )}
          </div>
          <ChevronDown
            size={14}
            strokeWidth={1.8}
            className={styles.accordionChevron}
            data-open={isOpen}
            aria-hidden="true"
          />
        </button>

        {hasOffset && (
          <button
            type="button"
            onClick={handleReset}
            className="btn-tactile"
            style={{ padding: '4px', borderRadius: '4px', color: 'var(--foreground-muted)' }}
            title="Resetar calibração para 0,0 mm"
            aria-label="Resetar calibração para 0,0 mm"
          >
            <RotateCcw size={12} strokeWidth={1.8} aria-hidden="true" />
          </button>
        )}
      </div>

      <div ref={setCollapsibleRef} id={bodyId} className={styles.collapsible} data-open={isOpen} aria-hidden={!isOpen}>
        <div className={styles.collapsibleInner}>
          <div style={{ padding: '12px', borderTop: '1px solid var(--border-default)', background: 'var(--surface-elevated)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <p className={styles.helperText} style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
            <HelpCircle size={14} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>
              Compensa tração mecânica do rolete da impressora para <strong>{templateName}</strong>. Salvo localmente.
            </span>
          </p>

          <div className={styles.offsetProof} aria-hidden="true">
            <svg width="100" height="100" viewBox="-25 -25 50 50" fill="none">
              <path d="M-20 0H20 M0 -20V20" stroke="currentColor" strokeWidth=".5" strokeDasharray="1 1" />
              <circle r="2" stroke="currentColor" strokeWidth=".6" />
              <path d="M-3 0H3 M0 -3V3" stroke="var(--brand-accent)" strokeWidth="1.2"
                transform={`translate(${offset.offsetX} ${offset.offsetY})`} />
            </svg>
            <span>X → direita<br />Y ↓ baixo</span>
          </div>
          <div className={styles.offsetAxes}>
            <div className={styles.fieldRow}>
              <div className={styles.fieldHead}>
                <label htmlFor={offsetXId} style={{ fontSize: '11px', color: 'var(--foreground-secondary)', fontWeight: 500 }}>
                  Offset X:
                </label>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 600 }}>
                  {offset.offsetX > 0 ? `+${offset.offsetX}` : offset.offsetX} mm
                </span>
              </div>
              <input
                id={offsetXId}
                type="range"
                min={-15}
                max={15}
                step={0.5}
                value={offset.offsetX}
                onChange={(e) => onChangeOffset({ ...offset, offsetX: parseFloat(e.target.value) })}
                style={{ width: '100%', accentColor: 'var(--brand-accent)', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--foreground-muted)' }}>
                <button type="button" onClick={() => nudgeOffset('offsetX', -0.5)} className="fp-btn fp-btn--secondary" style={{ minHeight: '32px', padding: '2px 6px', fontSize: '11px' }} aria-label="Diminuir Offset X em 0,5 mm">-0.5</button>
                <span>-15..+15</span>
                <button type="button" onClick={() => nudgeOffset('offsetX', 0.5)} className="fp-btn fp-btn--secondary" style={{ minHeight: '32px', padding: '2px 6px', fontSize: '11px' }} aria-label="Aumentar Offset X em 0,5 mm">+0.5</button>
              </div>
            </div>

            <div className={styles.fieldRow}>
              <div className={styles.fieldHead}>
                <label htmlFor={offsetYId} style={{ fontSize: '11px', color: 'var(--foreground-secondary)', fontWeight: 500 }}>
                  Offset Y:
                </label>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 600 }}>
                  {offset.offsetY > 0 ? `+${offset.offsetY}` : offset.offsetY} mm
                </span>
              </div>
              <input
                id={offsetYId}
                type="range"
                min={-15}
                max={15}
                step={0.5}
                value={offset.offsetY}
                onChange={(e) => onChangeOffset({ ...offset, offsetY: parseFloat(e.target.value) })}
                style={{ width: '100%', accentColor: 'var(--brand-accent)', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--foreground-muted)' }}>
                <button type="button" onClick={() => nudgeOffset('offsetY', -0.5)} className="fp-btn fp-btn--secondary" style={{ minHeight: '32px', padding: '2px 6px', fontSize: '11px' }} aria-label="Diminuir Offset Y em 0,5 mm">-0.5</button>
                <span>-15..+15</span>
                <button type="button" onClick={() => nudgeOffset('offsetY', 0.5)} className="fp-btn fp-btn--secondary" style={{ minHeight: '32px', padding: '2px 6px', fontSize: '11px' }} aria-label="Aumentar Offset Y em 0,5 mm">+0.5</button>
              </div>
            </div>
          </div>

          <div style={{ paddingTop: '10px', borderTop: '1px solid var(--border-default)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div className={styles.fieldHead}>
              <label htmlFor={printerNameId} className={styles.fieldLabel} style={{ fontWeight: 600 }}>
                <Printer size={14} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
                <span>Dispositivo &amp; Impressora</span>
              </label>
              {printerName && (
                <button
                  type="button"
                  onClick={() => onChangePrinterName?.('')}
                  className="btn-tactile fp-btn fp-btn--ghost"
                  style={{ padding: '4px 8px', fontSize: '11px' }}
                  title="Restaurar nome padrão"
                >
                  <X size={11} aria-hidden="true" />
                  <span>Limpar</span>
                </button>
              )}
            </div>

            <input
              id={printerNameId}
              type="text"
              value={printerName}
              onChange={(e) => onChangePrinterName?.(e.target.value)}
              placeholder="ex: Zebra ZD220, Elgin L42 Pro..."
              className="fp-input"
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '11px', color: 'var(--foreground-muted)' }}>Sugestões de marcas:</span>
              <div role="group" aria-label="Sugestões de marcas de impressora" style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                {COMMON_PRINTER_MODELS.map((model) => {
                  const isSelected = printerName.toLowerCase() === model.toLowerCase();
                  return (
                    <button
                      key={model}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onChangePrinterName?.(model)}
                      className={`btn-tactile fp-btn ${isSelected ? 'fp-btn--accent' : 'fp-btn--secondary'}`}
                      style={{ padding: '4px 8px', fontSize: '11px' }}
                    >
                      {model}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className={styles.helperText}>
              Nome salvo localmente para referência do perfil da impressora.
            </p>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
};
