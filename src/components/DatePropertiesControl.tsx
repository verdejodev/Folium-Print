import React, { useId } from 'react';
import { Calendar, Tag } from 'lucide-react';
import { DateFormat } from '../types/template';
import { DATE_FORMAT_OPTIONS, formatDate } from '../utils/dateUtils';
import styles from '../styles/inspector.module.css';

interface DatePropertiesControlProps {
  dateFormat?: DateFormat;
  onChangeDateFormat: (format: DateFormat) => void;
  datePrefix?: string;
  onChangeDatePrefix: (prefix: string) => void;
  isAutoDate?: boolean;
  onChangeIsAutoDate: (auto: boolean) => void;
}

const COMMON_PREFIXES = ['Data: ', 'Fab: ', 'Val: ', 'Emissão: ', 'Lote: '];

export const DatePropertiesControl: React.FC<DatePropertiesControlProps> = ({
  dateFormat = 'DD/MM/YYYY',
  onChangeDateFormat,
  datePrefix = '',
  onChangeDatePrefix,
  isAutoDate = true,
  onChangeIsAutoDate,
}) => {
  const formatSelectId = useId();
  const prefixInputId = useId();

  const livePreview = React.useMemo(() => {
    return formatDate(new Date(), dateFormat, datePrefix);
  }, [dateFormat, datePrefix]);

  return (
    <div className={styles.cardSubtle}>
      <div className={styles.sectionHead}>
        <span className={styles.fieldLabel} style={{ fontWeight: 600 }}>
          <Calendar size={14} style={{ color: 'var(--foreground-muted)' }} aria-hidden="true" />
          <span>Configuração da Data</span>
        </span>
        <span className="fp-badge">{dateFormat}</span>
      </div>

      <div
        className={styles.card}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px' }}
      >
        <div>
          <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--foreground-muted)', display: 'block', fontWeight: 600 }}>
            Pré-visualização do Valor
          </span>
          <span style={{ fontSize: '12px', fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--foreground-primary)' }}>
            {livePreview}
          </span>
        </div>
        <span className="fp-badge">Hoje</span>
      </div>

      <div className={styles.fieldRow}>
        <label htmlFor={formatSelectId} style={{ fontSize: '11px', fontWeight: 500, color: 'var(--foreground-primary)' }}>
          Formato de Exibição
        </label>
        <select
          id={formatSelectId}
          value={dateFormat}
          onChange={(e) => onChangeDateFormat(e.target.value as DateFormat)}
          className="fp-select"
        >
          {DATE_FORMAT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label} — Ex: {opt.example}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.fieldRow}>
        <div className={styles.fieldHead}>
          <label htmlFor={prefixInputId} className={styles.fieldLabel}>
            <Tag size={12} style={{ color: 'var(--foreground-muted)' }} aria-hidden="true" />
            <span>Prefixo da Data (Opcional)</span>
          </label>
          {datePrefix && (
            <button
              type="button"
              onClick={() => onChangeDatePrefix('')}
              className="fp-btn fp-btn--ghost"
              style={{ padding: '2px 4px', fontSize: '10px' }}
            >
              Limpar
            </button>
          )}
        </div>
        <input
          id={prefixInputId}
          type="text"
          value={datePrefix}
          onChange={(e) => onChangeDatePrefix(e.target.value)}
          placeholder="ex: Fab: , Val: , Data: "
          className="fp-input"
          style={{ fontFamily: 'var(--font-mono)' }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap', paddingTop: '2px' }}>
          <span style={{ fontSize: '11px', color: 'var(--foreground-muted)' }}>Sugestões:</span>
          {COMMON_PREFIXES.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={datePrefix === p}
              onClick={() => onChangeDatePrefix(p)}
              className={`btn-tactile fp-btn ${datePrefix === p ? 'fp-btn--accent' : 'fp-btn--secondary'}`}
              style={{ padding: '4px 8px', fontSize: '11px', fontFamily: 'var(--font-mono)' }}
            >
              {p.trim()}
            </button>
          ))}
        </div>
      </div>

      <div style={{ paddingTop: '8px', borderTop: '1px solid var(--border-default)' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '11.5px', color: 'var(--foreground-primary)' }}>
          <input
            type="checkbox"
            checked={isAutoDate}
            onChange={(e) => onChangeIsAutoDate(e.target.checked)}
            style={{ width: '14px', height: '14px', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
          />
          <span style={{ fontWeight: 500 }}>Preencher com a data atual automaticamente</span>
        </label>
        <p className={styles.helperText} style={{ paddingLeft: '22px', marginTop: '2px' }}>
          No formulário de impressão, o operador ainda poderá alterar a data manualmente se necessário.
        </p>
      </div>
    </div>
  );
};
