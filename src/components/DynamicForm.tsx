import React from 'react';
import { TemplateField, TemplateFormData, FontWeightOption } from '../types/template';
import { getTodayIso, getTodayFormatted } from '../utils/dateUtils';
import { FontWeightControl } from './FontWeightControl';
import { cycleFontWeight } from '../utils/fontUtils';
import {
  Barcode,
  QrCode,
  Calendar,
  Hash,
  Type,
  X,
  Wand2,
  RotateCcw,
  AlignLeft,
  CalendarCheck,
} from 'lucide-react';
import styles from '../styles/inspector.module.css';

interface DynamicFormProps {
  fields: TemplateField[];
  formData: TemplateFormData;
  defaultFontWeight?: FontWeightOption;
  onChangeField: (key: string, value: string | number | boolean) => void;
  onChangeFieldWeight?: (key: string, weight: FontWeightOption) => void;
  firstInputRef?: React.RefObject<HTMLInputElement>;
  onClearAll?: () => void;
}

const isMultilineField = (field: TemplateField) => {
  if (field.type === 'textarea') return true;
  const key = field.key.toLowerCase();
  const label = field.label.toLowerCase();
  const multilineKeywords = [
    'endereco',
    'endereço',
    'obs',
    'observacao',
    'observação',
    'descricao',
    'descrição',
    'nota',
    'notas',
    'mensagem',
    'detalhes',
    'texto_longo',
  ];
  return multilineKeywords.some((k) => key.includes(k) || label.includes(k));
};

const generateSampleData = (field: TemplateField) => {
  if (field.type === 'barcode') {
    if (field.barcodeFormat === 'EAN13') {
      const base12 = Array.from({ length: 12 }, () => Math.floor(Math.random() * 10)).join('');
      let sum = 0;
      for (let i = 0; i < 12; i++) {
        sum += parseInt(base12[i], 10) * (i % 2 === 0 ? 1 : 3);
      }
      const check = (10 - (sum % 10)) % 10;
      return `${base12}${check}`;
    }
    const rand = Math.floor(100000 + Math.random() * 900000);
    return `FOL-${rand}`;
  }
  if (field.type === 'qrcode') {
    const randomId = Math.random().toString(36).substring(2, 9).toUpperCase();
    return `https://folium.app/item/${randomId}`;
  }
  if (field.type === 'date' || field.isAutoDate) {
    return getTodayIso();
  }
  return '';
};

export const DynamicForm: React.FC<DynamicFormProps> = ({
  fields,
  formData,
  defaultFontWeight = 'normal',
  onChangeField,
  onChangeFieldWeight,
  firstInputRef,
  onClearAll,
}) => {
  const editableFields = React.useMemo(() => fields.filter((f) => !f.locked), [fields]);
  const [confirmClear, setConfirmClear] = React.useState(false);

  React.useEffect(() => {
    if (!confirmClear) return;
    const timer = setTimeout(() => setConfirmClear(false), 3000);
    return () => clearTimeout(timer);
  }, [confirmClear]);

  const getFieldIcon = (type: string, isMultiline: boolean) => {
    const iconStyle = { color: 'var(--foreground-muted)', flexShrink: 0 };
    if (isMultiline) return <AlignLeft size={13} strokeWidth={1.8} style={iconStyle} aria-hidden="true" />;
    switch (type) {
      case 'barcode':
        return <Barcode size={13} strokeWidth={1.8} style={iconStyle} aria-hidden="true" />;
      case 'qrcode':
        return <QrCode size={13} strokeWidth={1.8} style={iconStyle} aria-hidden="true" />;
      case 'date':
        return <Calendar size={13} strokeWidth={1.8} style={iconStyle} aria-hidden="true" />;
      case 'number':
        return <Hash size={13} strokeWidth={1.8} style={iconStyle} aria-hidden="true" />;
      default:
        return <Type size={13} strokeWidth={1.8} style={iconStyle} aria-hidden="true" />;
    }
  };

  const handleClearAllFields = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    if (onClearAll) {
      onClearAll();
      return;
    }
    editableFields.forEach((f) => onChangeField(f.key, ''));
  };

  return (
    <div className={styles.section}>
      <div className={styles.sectionHead}>
        <span className={styles.sectionTitle}>Campos da Etiqueta ({editableFields.length})</span>

        {editableFields.length > 0 && (
          <button
            type="button"
            onClick={handleClearAllFields}
            className={`btn-tactile fp-btn ${confirmClear ? 'fp-btn--danger' : 'fp-btn--ghost'}`}
            style={{ padding: '4px 8px', fontSize: '11px' }}
            title={confirmClear ? 'Clique novamente para limpar todos os campos' : 'Limpar o conteúdo dos campos editáveis'}
          >
            <RotateCcw size={11} aria-hidden="true" />
            <span>{confirmClear ? 'Confirmar limpeza' : 'Limpar Campos'}</span>
          </button>
        )}
      </div>

      {editableFields.length === 0 ? (
        <div
          className={styles.cardSubtle}
          style={{ textAlign: 'center', borderStyle: 'dashed', padding: '16px' }}
        >
          <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--foreground-primary)' }}>
            Todos os campos deste modelo são fixos.
          </p>
          <p className={styles.helperText}>
            Nenhum dado variável precisa ser preenchido para impressão.
          </p>
        </div>
      ) : (
        <div className={styles.card}>
          {editableFields.map((field, idx) => {
            const fieldLabel = field.label?.trim() || `Campo ${idx + 1}`;
            const value = formData[field.key] ?? '';
            const hasValue = String(value).length > 0;
            const isFirst = idx === 0;
            const isMultiline = isMultilineField(field);
            const isDateInput = !isMultiline && field.type === 'date';

            return (
              <div key={field.key} className={styles.fieldRow}>
                <div className={styles.fieldHead}>
                  <label htmlFor={`field-${field.key}`} className={styles.fieldLabel}>
                    {getFieldIcon(field.type, isMultiline)}
                    <span>{fieldLabel}</span>
                    {field.required && (
                      <span className={styles.fieldRequired} title="Campo obrigatório">
                        *
                      </span>
                    )}
                  </label>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                    {(field.type === 'barcode' || field.type === 'qrcode') && (
                      <button
                        type="button"
                        onClick={() => {
                          const sample = generateSampleData(field);
                          if (sample) onChangeField(field.key, sample);
                        }}
                        className="btn-tactile fp-btn fp-btn--ghost"
                        style={{ padding: '2px 6px', fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}
                        title="Gerar dado aleatório válido para teste"
                      >
                        <Wand2 size={10} aria-hidden="true" />
                        <span>Gerar</span>
                      </button>
                    )}

                    {field.type !== 'barcode' && field.type !== 'qrcode' && field.type !== 'svg' && (
                      /\{(?:copia|cópia|volume|total|volumes)\}/i.test(String(value || '')) ? (
                        <span
                          className="fp-badge"
                          title="Identificador dinâmico ativo neste campo"
                        >
                          <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'var(--feedback-success)' }} />
                          <span>{'{copia}/{total}'}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const current = String(value || '');
                            const token = '{copia}/{total}';
                            onChangeField(field.key, current ? `${current} ${token}` : token);
                          }}
                          className="btn-tactile fp-btn fp-btn--ghost"
                          style={{ padding: '2px 6px', fontSize: '11px', fontFamily: 'var(--font-mono)' }}
                          title="Inserir identificador automático de volume ({copia}/{total})"
                        >
                          <span>+{'{copia}/{total}'}</span>
                        </button>
                      )
                    )}

                    {field.barcodeFormat && (
                      <span className="fp-badge fp-badge--accent">{field.barcodeFormat}</span>
                    )}

                    {(field.type === 'date' || field.isAutoDate) && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeField(
                            field.key,
                            field.type === 'date'
                              ? getTodayIso()
                              : getTodayFormatted(field.dateFormat, field.datePrefix)
                          );
                        }}
                        className="btn-tactile fp-btn fp-btn--ghost"
                        style={{ padding: '2px 6px', fontSize: '10px' }}
                        title="Preencher com a data de hoje"
                      >
                        <CalendarCheck size={11} aria-hidden="true" />
                        <span>Hoje</span>
                      </button>
                    )}

                    {field.type !== 'barcode' && field.type !== 'qrcode' && field.type !== 'svg' && onChangeFieldWeight && (
                      <FontWeightControl
                        value={field.fontWeight || defaultFontWeight}
                        onChange={(w) => onChangeFieldWeight(field.key, w)}
                        size="sm"
                        ariaLabel={`Peso da fonte para ${fieldLabel}`}
                      />
                    )}
                  </div>
                </div>

                <div style={{ position: 'relative', width: '100%' }}>
                  {isMultiline ? (
                    <textarea
                      ref={isFirst ? (firstInputRef as unknown as React.RefObject<HTMLTextAreaElement>) : undefined}
                      id={`field-${field.key}`}
                      rows={2}
                      value={typeof value === 'boolean' ? '' : value}
                      onChange={(e) => {
                        onChangeField(field.key, e.target.value);
                        e.target.style.height = 'auto';
                        e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                      }}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b' && onChangeFieldWeight) {
                          e.preventDefault();
                          const cur = field.fontWeight || defaultFontWeight;
                          onChangeFieldWeight(field.key, cycleFontWeight(cur));
                        }
                      }}
                      placeholder={field.placeholder || `Informe ${fieldLabel.toLowerCase()}`}
                      required={field.required}
                      aria-required={field.required}
                      aria-describedby={field.helperText ? `helper-${field.key}` : undefined}
                      className="fp-textarea"
                      style={{ paddingRight: '32px', resize: 'none' }}
                    />
                  ) : (
                    <input
                      ref={isFirst ? firstInputRef : undefined}
                      id={`field-${field.key}`}
                      type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                      value={typeof value === 'boolean' ? '' : value}
                      onChange={(e) => onChangeField(field.key, e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b' && onChangeFieldWeight) {
                          e.preventDefault();
                          const cur = field.fontWeight || defaultFontWeight;
                          onChangeFieldWeight(field.key, cycleFontWeight(cur));
                        }
                      }}
                      placeholder={field.placeholder || `Informe ${fieldLabel.toLowerCase()}`}
                      required={field.required}
                      aria-required={field.required}
                      aria-describedby={field.helperText ? `helper-${field.key}` : undefined}
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      className="fp-input"
                      style={{ paddingRight: isDateInput ? '10px' : '32px' }}
                    />
                  )}

                  {hasValue && !isDateInput && (
                    <button
                      type="button"
                      onClick={() => {
                        onChangeField(field.key, '');
                        document.getElementById(`field-${field.key}`)?.focus();
                      }}
                      style={{
                        position: 'absolute',
                        right: '4px',
                        top: isMultiline ? '6px' : '50%',
                        transform: isMultiline ? 'none' : 'translateY(-50%)',
                        minWidth: '24px',
                        minHeight: '24px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '4px',
                        borderRadius: '4px',
                        color: 'var(--foreground-muted)',
                      }}
                      title="Limpar campo"
                      aria-label={`Limpar ${fieldLabel}`}
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  )}
                </div>

                {(field.helperText || (isMultiline && hasValue)) && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
                    {field.helperText ? (
                      <p id={`helper-${field.key}`} className={styles.helperText}>
                        {field.helperText}
                      </p>
                    ) : (
                      <span />
                    )}
                    {isMultiline && hasValue && (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--foreground-muted)' }}>
                        {String(value).length} carac.
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
