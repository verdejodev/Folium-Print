import React from 'react';
import { PaperSelection, PaperType } from '../types/template';
import { FileText, Layers, Info, Check } from 'lucide-react';
import styles from '../styles/inspector.module.css';

export type { PaperSelection };

interface PaperMediaPanelProps {
  selection: PaperSelection;
  onChangeSelection: (selection: PaperSelection) => void;
  documentDimensions: { widthMm: number; heightMm: number };
  isThermal?: boolean;
}

const PAPER_TYPES: { id: PaperType; name: string; desc: string }[] = [
  { id: 'offset', name: 'Offset / Sulfite', desc: 'Textura porosa e fosca, excelente absorção de tinta' },
  { id: 'couche-fosco', name: 'Couché Fosco', desc: 'Revestimento acetinado antirreflexo, toque sedoso' },
  { id: 'couche-brilho', name: 'Couché Brilho', desc: 'Superfície espelhada, máxima vivacidade de cor' },
  { id: 'kraft', name: 'Kraft Rústico', desc: 'Pardo ecológico resistente com apelo artesanal' },
  { id: 'adesivo-couche', name: 'Adesivo Couché', desc: 'Base autocolante de alta fixação para rótulos' },
  { id: 'adesivo-vinil', name: 'Adesivo Vinil', desc: 'Plástico impermeável resistente a umidade' },
  { id: 'termico', name: 'Térmico Direto', desc: 'Sensível ao calor mecânico, sem necessidade de ribbon/tinta' },
];

const WEIGHT_OPTIONS = [75, 90, 120, 150, 180, 240, 300];

export const PaperMediaPanel: React.FC<PaperMediaPanelProps> = ({
  selection,
  onChangeSelection,
  documentDimensions,
  isThermal = false,
}) => {
  const handleTypeChange = (paperType: PaperType) => {
    onChangeSelection({ ...selection, paperType });
  };

  const handleWeightChange = (weightGsm: number) => {
    onChangeSelection({ ...selection, weightGsm });
  };

  const getOperationalHint = (): string => {
    if (selection.weightGsm >= 240) {
      return 'Papel pesado (240g+): configure a bandeja manual (Bypass) da impressora e selecione a mídia "Cartão / Espesso" no driver.';
    }
    if (selection.paperType === 'adesivo-couche' || selection.paperType === 'adesivo-vinil') {
      return 'Adesivo autocolante: verifique a pressão da guilhotina e limpe a lâmina periodicamente para evitar acúmulo de cola.';
    }
    if (selection.paperType === 'couche-brilho') {
      return 'Couché Brilho: requer tempo de secagem estendido em jato de tinta; excelente em impressoras laser/offset digital.';
    }
    if (selection.paperType === 'termico') {
      return 'Papel Térmico: evite exposição direta à luz solar ou fontes de calor para preservar a legibilidade.';
    }
    return 'Gramatura padrão: compatível com tração automática de gaveta principal da impressora.';
  };

  return (
    <div className={styles.section}>
      <h2 className={styles.sectionTitle}>
        <FileText size={14} strokeWidth={2} aria-hidden="true" />
        <span>Papel, Mídia &amp; Substrato</span>
      </h2>

      <div
        className={styles.cardSubtle}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px' }}
      >
        <div>
          <span style={{ fontSize: '11px', color: 'var(--foreground-muted)', display: 'block' }}>
            Tamanho do Gabarito Atual
          </span>
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--foreground-primary)' }}>
            {documentDimensions.widthMm} × {documentDimensions.heightMm} mm
          </span>
        </div>
        <span className="fp-badge">
          {documentDimensions.widthMm === 210 && documentDimensions.heightMm === 297
            ? 'Padrão A4'
            : documentDimensions.widthMm === 297 && documentDimensions.heightMm === 420
            ? 'Padrão A3'
            : documentDimensions.widthMm === 320 && documentDimensions.heightMm === 450
            ? 'Gráfico SRA3'
            : 'Personalizado'}
        </span>
      </div>

      <div className={styles.fieldRow}>
        <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--foreground-secondary)' }}>
          Tipo de Substrato / Papel (Guia para Driver)
        </span>
        {isThermal && (
          <p className={styles.helperText} role="status">
            Modelo térmico: o substrato permanece definido como Térmico Direto para compatibilidade com bobinas.
          </p>
        )}
        <div role="group" aria-label="Tipo de Substrato" style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '196px', overflowY: 'auto', paddingRight: '2px' }}>
          {PAPER_TYPES.map((type) => {
            const isSelected = selection.paperType === type.id;
            const isDisabled = isThermal && type.id !== 'termico';
            return (
              <button
                key={type.id}
                type="button"
                aria-pressed={isSelected}
                disabled={isDisabled}
                onClick={() => handleTypeChange(type.id)}
                className="btn-tactile"
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: isSelected ? '1px solid var(--accent-soft-border)' : '1px solid var(--border-default)',
                  background: isSelected ? 'var(--accent-soft-bg)' : 'var(--surface-card)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  opacity: isDisabled ? 0.45 : 1,
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--foreground-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>{type.name}</span>
                  {isSelected && <Check size={13} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--foreground-muted)', lineHeight: 1.35 }}>
                  {type.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.fieldRow}>
        <div className={styles.fieldHead}>
          <span className={styles.fieldLabel} style={{ color: 'var(--foreground-secondary)' }}>
            <Layers size={13} style={{ color: 'var(--foreground-muted)' }} aria-hidden="true" />
            <span>Gramatura / Espessura</span>
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 600 }}>
            {selection.weightGsm} g/m²
          </span>
        </div>
        <div role="group" aria-label="Gramatura do papel" className={styles.grid4}>
          {WEIGHT_OPTIONS.map((weight) => (
            <button
              key={weight}
              type="button"
              aria-pressed={selection.weightGsm === weight}
              onClick={() => handleWeightChange(weight)}
              className={`btn-tactile fp-btn ${selection.weightGsm === weight ? 'fp-btn--primary' : 'fp-btn--secondary'}`}
              style={{ fontSize: '11px', padding: '5px 4px' }}
            >
              {weight}g
            </button>
          ))}
        </div>
      </div>

      <div
        className={styles.cardSubtle}
        style={{ flexDirection: 'row', alignItems: 'flex-start', gap: '8px', padding: '10px' }}
      >
        <Info size={15} style={{ color: 'var(--accent-primary)', flexShrink: 0, marginTop: '1px' }} aria-hidden="true" />
        <div className={styles.helperText} style={{ color: 'var(--foreground-secondary)' }}>
          Configure o mesmo material no driver do sistema operacional. {getOperationalHint()}
        </div>
      </div>
    </div>
  );
};
