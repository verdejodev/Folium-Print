import React, { useId } from 'react';
import {
  Type,
  Barcode,
  QrCode,
  Calendar,
  Image as ImageIcon,
  FileText,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  Lock,
  Unlock,
  Copy,
  Trash2,
} from 'lucide-react';
import { DateFormat, TemplateField } from '../../types/template';
import { FontWeightControl } from '../../components/FontWeightControl';
import { DatePropertiesControl } from '../../components/DatePropertiesControl';
import { SvgPropertiesControl } from '../../components/SvgPropertiesControl';
import { sanitizeSvg } from '../../utils/sanitizeSvg';
import { formatShortcut } from '../../utils/platform';
import styles from '../../styles/inspector.module.css';

interface FieldPropertiesSectionProps {
  selectedField: TemplateField;
  onUpdateField: (key: string, updates: Partial<TemplateField>) => void;
  onRemoveField: (key: string) => void;
  onDuplicateField: (field: TemplateField) => void;
}

function getFieldIcon(type: string) {
  const iconStyle = { color: 'var(--accent-primary)' };
  switch (type) {
    case 'barcode':
      return <Barcode size={15} style={iconStyle} aria-hidden="true" />;
    case 'qrcode':
      return <QrCode size={15} style={iconStyle} aria-hidden="true" />;
    case 'date':
      return <Calendar size={15} style={iconStyle} aria-hidden="true" />;
    case 'svg':
      return <ImageIcon size={15} style={iconStyle} aria-hidden="true" />;
    case 'textarea':
      return <FileText size={15} style={iconStyle} aria-hidden="true" />;
    default:
      return <Type size={15} style={iconStyle} aria-hidden="true" />;
  }
}

function getFieldTypeName(type: string) {
  switch (type) {
    case 'barcode':
      return 'Código de Barras';
    case 'qrcode':
      return 'QR Code';
    case 'date':
      return 'Data Dinâmica';
    case 'svg':
      return 'Logotipo / Vetor SVG';
    case 'textarea':
      return 'Área de Texto Multilinha';
    case 'number':
      return 'Número';
    default:
      return 'Texto Simples';
  }
}

const NumericDraftInput: React.FC<{
  id: string;
  value: number;
  min: number;
  max?: number;
  step: string;
  onCommit: (next: number) => void;
  className?: string;
  style?: React.CSSProperties;
}> = ({ id, value, min, max, step, onCommit, className = 'fp-input clean-number-input', style }) => {
  const [editingText, setEditingText] = React.useState<string | null>(null);

  const clampVal = (num: number) => {
    const floored = Math.max(min, num);
    return max !== undefined ? Math.min(max, floored) : floored;
  };

  return (
    <input
      id={id}
      type="number"
      step={step}
      min={min}
      max={max}
      value={editingText !== null ? editingText : String(value)}
      onFocus={() => setEditingText(String(value))}
      onChange={(e) => {
        const raw = e.target.value;
        setEditingText(raw);
        const parsed = parseFloat(raw);
        if (Number.isFinite(parsed) && parsed >= min && (max === undefined || parsed <= max)) {
          onCommit(parsed);
        }
      }}
      onBlur={(e) => {
        const parsed = parseFloat(e.target.value);
        onCommit(Number.isFinite(parsed) ? clampVal(parsed) : value);
        setEditingText(null);
      }}
      className={className}
      style={style}
    />
  );
};

export const FieldPropertiesSection: React.FC<FieldPropertiesSectionProps> = ({
  selectedField,
  onUpdateField,
  onRemoveField,
  onDuplicateField,
}) => {
  const geometryId = useId();
  const xMmId = useId();
  const yMmId = useId();
  const widthMmId = useId();
  const heightMmId = useId();
  const fontSizeId = useId();
  const fontSizeNumId = useId();
  const barcodeDefaultId = useId();
  const qrDefaultId = useId();
  const textDefaultId = useId();
  const textareaDefaultId = useId();

  const isNumeric = selectedField.type === 'number';
  const isText = selectedField.type === 'text' || selectedField.type === 'textarea' || selectedField.type === 'date' || isNumeric;
  const fontSize = selectedField.fontSizePt || (selectedField.type === 'barcode' ? 8 : 8.5);
  const fontSizeControl = (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
      <label htmlFor={fontSizeId} style={{ fontSize: '12px', color: 'var(--foreground-secondary)' }}>
        Tamanho da Fonte
      </label>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <input
          id={fontSizeId}
          type="range"
          min="5"
          max="72"
          step="0.5"
          value={fontSize}
          onChange={(e) =>
            onUpdateField(selectedField.key, { fontSizePt: parseFloat(e.target.value) })
          }
          style={{ width: '80px', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
        />
        <NumericDraftInput
          id={fontSizeNumId}
          value={fontSize}
          min={5}
          max={72}
          step="0.5"
          onCommit={(next) => onUpdateField(selectedField.key, { fontSizePt: next })}
          style={{ width: '54px', height: '28px', padding: '0 6px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '11px' }}
        />
        <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--foreground-muted)' }}>pt</span>
      </div>
    </div>
  );

  return (
    <>
      <div className={styles.cardSubtle}>
        <div className={styles.sectionHead}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <div
              style={{
                padding: '5px',
                borderRadius: '6px',
                background: 'var(--surface-card)',
                border: '1px solid var(--border-default)',
                boxShadow: 'var(--shadow-xs)',
                display: 'flex',
              }}
            >
              {getFieldIcon(selectedField.type)}
            </div>
            <div style={{ minWidth: 0 }}>
              <span style={{ fontSize: '11px', textTransform: 'uppercase', fontFamily: 'var(--font-mono)', letterSpacing: '0.05em', fontWeight: 600, color: 'var(--foreground-muted)', display: 'block' }}>
                {getFieldTypeName(selectedField.type)}
              </span>
              <input
                aria-label="Rótulo do elemento"
                type="text"
                value={selectedField.label}
                onChange={(e) => onUpdateField(selectedField.key, { label: e.target.value })}
                placeholder="Rótulo do elemento"
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--foreground-primary)',
                  background: 'transparent',
                  border: 0,
                  borderBottom: '1px dashed var(--border-strong)',
                  padding: '2px',
                  width: '100%',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
            <button
              type="button"
              aria-pressed={Boolean(selectedField.locked)}
              onClick={() => onUpdateField(selectedField.key, { locked: !selectedField.locked })}
              className="btn-tactile"
              style={{
                padding: '5px',
                borderRadius: '6px',
                border: selectedField.locked ? '1px solid var(--feedback-warning-border)' : '1px solid transparent',
                background: selectedField.locked ? 'var(--feedback-warning-bg)' : 'transparent',
                color: selectedField.locked ? 'var(--feedback-warning)' : 'var(--foreground-secondary)',
              }}
              title={selectedField.locked ? 'Desbloquear elemento' : 'Bloquear posição'}
              aria-label={selectedField.locked ? 'Desbloquear elemento' : 'Bloquear posição'}
            >
              {selectedField.locked ? <Lock size={14} aria-hidden="true" /> : <Unlock size={14} aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => onDuplicateField(selectedField)}
              className="btn-tactile fp-btn fp-btn--ghost"
              style={{ padding: '5px' }}
              title={`Duplicar elemento (${formatShortcut('D')})`}
              aria-label="Duplicar elemento"
            >
              <Copy size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onRemoveField(selectedField.key)}
              className="btn-tactile fp-btn fp-btn--ghost"
              style={{ padding: '5px', color: 'var(--feedback-error)' }}
              title="Excluir elemento (Delete)"
              aria-label="Excluir elemento"
            >
              <Trash2 size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {selectedField.type === 'barcode' && (
        <div className={styles.section}>
          <span className={styles.sectionTitle}>Configurações do Código de Barras</span>
          <div className={styles.cardSubtle}>
            <div className={styles.fieldRow}>
              <label htmlFor={barcodeDefaultId} style={{ fontSize: '11px', color: 'var(--foreground-muted)' }}>
                Valor Padrão Inicial
              </label>
              <input
                id={barcodeDefaultId}
                type="text"
                value={String(selectedField.defaultValue ?? '')}
                onChange={(e) => onUpdateField(selectedField.key, { defaultValue: e.target.value })}
                placeholder="Ex: 7891234567890"
                className="fp-input"
                style={{ fontFamily: 'var(--font-mono)' }}
              />
            </div>
            <div className={styles.fieldRow}>
              <span style={{ fontSize: '11px', color: 'var(--foreground-muted)' }}>Padrão Simbólico</span>
              <div role="group" aria-label="Padrão simbólico do código de barras" className={styles.grid2}>
                {(['CODE128', 'EAN13', 'GS1-128'] as const).map((fmt) => {
                  const active = (selectedField.barcodeFormat || 'CODE128') === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateField(selectedField.key, { barcodeFormat: fmt })}
                      className={`btn-tactile fp-btn ${active ? 'fp-btn--accent' : 'fp-btn--secondary'}`}
                    >
                      {fmt === 'CODE128' ? 'Code 128 (Alfa)' : fmt === 'EAN13' ? 'EAN-13 (Varejo)' : 'GS1-128'}
                    </button>
                  );
                })}
              </div>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="checkbox"
                checked={selectedField.barcodeDisplayValue !== false}
                onChange={(event) => onUpdateField(selectedField.key, { barcodeDisplayValue: event.target.checked })}
              />
              Exibir texto legível (HRI)
            </label>

          </div>
        </div>
      )}

      {selectedField.type === 'qrcode' && (
        <div className={styles.section}>
          <span className={styles.sectionTitle}>Configurações do QR Code</span>
          <div className={styles.cardSubtle}>
            <label htmlFor={qrDefaultId} style={{ fontSize: '11px', color: 'var(--foreground-muted)' }}>
              Conteúdo ou URL Padrão
            </label>
            <input
              id={qrDefaultId}
              type="text"
              value={String(selectedField.defaultValue ?? '')}
              onChange={(e) => onUpdateField(selectedField.key, { defaultValue: e.target.value })}
              placeholder="https://..."
              className="fp-input"
              style={{ fontFamily: 'var(--font-mono)' }}
            />
          </div>
        </div>
      )}

      {selectedField.type === 'date' && (
        <DatePropertiesControl
          dateFormat={selectedField.dateFormat || 'DD/MM/YYYY'}
          onChangeDateFormat={(format: DateFormat) =>
            onUpdateField(selectedField.key, { dateFormat: format })
          }
          datePrefix={selectedField.datePrefix || ''}
          onChangeDatePrefix={(prefix: string) =>
            onUpdateField(selectedField.key, { datePrefix: prefix })
          }
          isAutoDate={selectedField.isAutoDate ?? true}
          onChangeIsAutoDate={(auto: boolean) =>
            onUpdateField(selectedField.key, { isAutoDate: auto })
          }
        />
      )}

      {selectedField.type === 'svg' && (
        <SvgPropertiesControl
          svgContent={selectedField.svgContent || ''}
          onChangeSvgContent={(content: string) =>
            onUpdateField(selectedField.key, { svgContent: sanitizeSvg(content) })
          }
          fill={selectedField.svgFill || '#000000'}
          onChangeFill={(fill: string) => onUpdateField(selectedField.key, { svgFill: fill })}
          stroke={selectedField.svgStroke || ''}
          onChangeStroke={(stroke: string) => onUpdateField(selectedField.key, { svgStroke: stroke })}
          strokeWidth={selectedField.svgStrokeWidth || 0}
          onChangeStrokeWidth={(w: number) => onUpdateField(selectedField.key, { svgStrokeWidth: w })}
          rotation={selectedField.svgRotation || 0}
          onChangeRotation={(rot: 0 | 90 | 180 | 270) =>
            onUpdateField(selectedField.key, { svgRotation: rot })
          }
          flipH={selectedField.svgFlipH ?? false}
          onChangeFlipH={(flip: boolean) => onUpdateField(selectedField.key, { svgFlipH: flip })}
          flipV={selectedField.svgFlipV ?? false}
          onChangeFlipV={(flip: boolean) => onUpdateField(selectedField.key, { svgFlipV: flip })}
          onFileUpload={(e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (evt) => {
              const content = evt.target?.result as string;
              if (content) {
                onUpdateField(selectedField.key, { svgContent: sanitizeSvg(content) });
              }
            };
            reader.readAsText(file);
          }}
        />
      )}

      {(selectedField.type === 'text' || isNumeric) && (
        <div className={styles.section}>
          <label htmlFor={textDefaultId} className={styles.sectionTitle}>
            Valor Inicial
          </label>
          <div className={styles.cardSubtle}>
            <input
              id={textDefaultId}
              type={isNumeric ? 'number' : 'text'}
              min={isNumeric ? selectedField.min : undefined}
              max={isNumeric ? selectedField.max : undefined}
              step={isNumeric ? selectedField.step ?? 'any' : undefined}
              value={String(selectedField.defaultValue ?? '')}
              onChange={(event) => {
                if (!isNumeric) {
                  onUpdateField(selectedField.key, { defaultValue: event.target.value });
                  return;
                }
                if (event.target.value === '') {
                  onUpdateField(selectedField.key, { defaultValue: '' });
                  return;
                }
                const num = event.target.valueAsNumber;
                if (Number.isFinite(num)) {
                  onUpdateField(selectedField.key, { defaultValue: num });
                }
              }}
              placeholder={isNumeric ? undefined : 'Texto padrão da etiqueta'}
              className="fp-input"
            />
          </div>
        </div>
      )}

      {selectedField.type === 'textarea' && (
        <div className={styles.section}>
          <label htmlFor={textareaDefaultId} className={styles.sectionTitle}>
            Texto Inicial Multilinha
          </label>
          <div className={styles.cardSubtle}>
            <textarea
              id={textareaDefaultId}
              rows={3}
              value={String(selectedField.defaultValue ?? '')}
              onChange={(e) => onUpdateField(selectedField.key, { defaultValue: e.target.value })}
              placeholder="Texto padrão com quebras de linha..."
              className="fp-textarea"
            />
          </div>
        </div>
      )}
      <div className={styles.section} role="group" aria-labelledby={geometryId}>
        <span id={geometryId} className={styles.sectionTitle}>Posição e dimensões (mm)</span>
        <div className={`${styles.cardSubtle} ${styles.grid2}`}>
          {[
            { id: xMmId, label: 'X (horizontal)', value: selectedField.xMm ?? 0, min: 0, step: '0.5', key: 'xMm' as const },
            { id: yMmId, label: 'Y (vertical)', value: selectedField.yMm ?? 0, min: 0, step: '0.5', key: 'yMm' as const },
            { id: widthMmId, label: 'Largura', value: selectedField.widthMm ?? 30, min: 4, step: '1', key: 'widthMm' as const },
            { id: heightMmId, label: 'Altura', value: selectedField.heightMm ?? 8, min: 3, step: '1', key: 'heightMm' as const },
          ].map((dim) => (
            <div key={dim.id} className={styles.fieldRow}>
              <label htmlFor={dim.id} style={{ fontSize: '11px', color: 'var(--foreground-muted)' }}>
                {dim.label}
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <NumericDraftInput
                  id={dim.id}
                  step={dim.step}
                  min={dim.min}
                  value={dim.value}
                  onCommit={(next) => onUpdateField(selectedField.key, { [dim.key]: next })}
                  style={{ fontFamily: 'var(--font-mono)', paddingRight: '28px' }}
                />
                <span style={{ position: 'absolute', right: '8px', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--foreground-muted)', pointerEvents: 'none' }}>
                  mm
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {isText && (
        <div className={styles.section}>
          <span className={styles.sectionTitle}>Tipografia e Alinhamento</span>
          <div className={styles.cardSubtle}>
            {fontSizeControl}

            <div className={styles.fieldRow}>
              <span style={{ fontSize: '11px', color: 'var(--foreground-muted)' }}>Peso Tipográfico</span>
              <FontWeightControl
                value={selectedField.fontWeight || 'normal'}
                onChange={(w) => onUpdateField(selectedField.key, { fontWeight: w })}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '12px', color: 'var(--foreground-secondary)' }}>Alinhamento</span>
              <div role="group" aria-label="Alinhamento horizontal" className={styles.segmented}>
                {(
                  [
                    { align: 'left', title: 'Alinhar à Esquerda', Icon: AlignLeft },
                    { align: 'center', title: 'Centralizar Texto', Icon: AlignCenter },
                    { align: 'right', title: 'Alinhar à Direita', Icon: AlignRight },
                  ] as const
                ).map(({ align, title, Icon }) => {
                  const active = (selectedField.textAlign || 'left') === align;
                  return (
                    <button
                      key={align}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateField(selectedField.key, { textAlign: align })}
                      className={`btn-tactile ${styles.segBtn} ${active ? styles.segBtnActive : ''}`}
                      style={active ? { color: 'var(--accent-primary)' } : undefined}
                      title={title}
                      aria-label={title}
                    >
                      <Icon size={14} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '12px', color: 'var(--foreground-secondary)' }}>Alinhamento Vertical</span>
              <div role="group" aria-label="Alinhamento vertical" className={styles.segmented}>
                {(
                  [
                    { align: 'top', title: 'Alinhar ao Topo', Icon: AlignVerticalJustifyStart },
                    { align: 'middle', title: 'Alinhar ao Meio', Icon: AlignVerticalJustifyCenter },
                    { align: 'bottom', title: 'Alinhar à Base', Icon: AlignVerticalJustifyEnd },
                  ] as const
                ).map(({ align, title, Icon }) => {
                  const active = (selectedField.verticalAlign || 'top') === align;
                  return (
                    <button
                      key={align}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateField(selectedField.key, { verticalAlign: align })}
                      className={`btn-tactile ${styles.segBtn} ${active ? styles.segBtnActive : ''}`}
                      style={active ? { color: 'var(--accent-primary)' } : undefined}
                      title={title}
                      aria-label={title}
                    >
                      <Icon size={14} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>

          </div>
        </div>
      )}

      {selectedField.type === 'barcode' && selectedField.barcodeDisplayValue !== false && (
        <section className={styles.section} aria-label="Tipografia do texto legível">
          <span className={styles.sectionTitle}>Texto legível</span>
          <div className={styles.cardSubtle}>{fontSizeControl}</div>
        </section>
      )}

      {selectedField.type !== 'svg' && (
        <div className={styles.section}>
          <span className={styles.sectionTitle}>Exibição</span>
          <div className={styles.cardSubtle}>
            {(isText || selectedField.type === 'qrcode') && (
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', color: 'var(--foreground-secondary)' }}>
                <input
                  type="checkbox"
                  checked={selectedField.showLabel ?? false}
                  onChange={(e) => onUpdateField(selectedField.key, { showLabel: e.target.checked })}
                  style={{ width: '14px', height: '14px', accentColor: 'var(--accent-primary)' }}
                />
                <span>Exibir rótulo</span>
              </label>
            )}
            {selectedField.type === 'qrcode' && selectedField.showLabel && fontSizeControl}
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', color: 'var(--foreground-secondary)' }}>
              <input
                type="checkbox"
                checked={selectedField.showBorder ?? false}
                onChange={(e) => onUpdateField(selectedField.key, { showBorder: e.target.checked })}
                style={{ width: '14px', height: '14px', accentColor: 'var(--accent-primary)' }}
              />
              <span>Borda delimitadora de corte</span>
            </label>
          </div>
        </div>
      )}
    </>
  );
};
