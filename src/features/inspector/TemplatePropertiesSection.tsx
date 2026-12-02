import React, { useId, useRef, useState } from 'react';
import { Download, Layers, Upload } from 'lucide-react';
import { Template } from '../../types/template';
import { SvgPropertiesControl } from '../../components/SvgPropertiesControl';
import { ExportFormat } from '../../utils/templateFileIO';
import { sanitizeSvg } from '../../utils/sanitizeSvg';
import styles from '../../styles/inspector.module.css';

interface TemplatePropertiesSectionProps {
  currentTemplate: Template;
  onUpdateTemplateProps: (updates: Partial<Template>) => void;
  onExportTemplate?: (format: ExportFormat) => void;
  onImportFile: (file: File) => void;
}

export const TemplatePropertiesSection: React.FC<TemplatePropertiesSectionProps> = ({
  currentTemplate,
  onUpdateTemplateProps,
  onExportTemplate,
  onImportFile,
}) => {
  const [exportFormat, setExportFormat] = useState<ExportFormat>('json');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tplNameId = useId();
  const tplDescId = useId();
  const tplWidthId = useId();
  const tplHeightId = useId();

  return (
    <>
      <div className={styles.section}>
        <span className={styles.sectionTitle}>
          <Layers size={14} style={{ color: 'var(--foreground-muted)' }} aria-hidden="true" />
          <span>Identificação do Modelo</span>
        </span>
        <div className={styles.cardSubtle}>
          <div className={styles.fieldRow}>
            <label htmlFor={tplNameId} style={{ fontSize: '10px', color: 'var(--foreground-muted)' }}>
              Nome de Exibição
            </label>
            <input
              id={tplNameId}
              type="text"
              value={currentTemplate.name}
              onChange={(e) => onUpdateTemplateProps({ name: e.target.value })}
              className="fp-input"
              placeholder="Ex: Etiqueta de Envio 100x50"
            />
          </div>

          <div className={styles.fieldRow}>
            <label htmlFor={tplDescId} style={{ fontSize: '10px', color: 'var(--foreground-muted)' }}>
              Descrição Breve
            </label>
            <input
              id={tplDescId}
              type="text"
              value={currentTemplate.description || ''}
              onChange={(e) => onUpdateTemplateProps({ description: e.target.value })}
              className="fp-input"
              placeholder="Ex: Uso em impressoras térmicas Zebra / Elgin"
            />
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <span className={styles.sectionTitle}>Dimensões da Etiqueta (mm)</span>
        <div className={`${styles.cardSubtle} ${styles.grid2}`}>
          <div className={styles.fieldRow}>
            <label htmlFor={tplWidthId} style={{ fontSize: '10px', color: 'var(--foreground-muted)' }}>
              Largura
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                id={tplWidthId}
                type="number"
                step="1"
                min="20"
                max="300"
                value={currentTemplate.dimensions.widthMm}
                onChange={(e) =>
                  onUpdateTemplateProps({
                    dimensions: {
                      ...currentTemplate.dimensions,
                      widthMm: Math.max(20, parseFloat(e.target.value) || 20),
                    },
                  })
                }
                className="fp-input clean-number-input"
                style={{ fontFamily: 'var(--font-mono)', paddingRight: '28px' }}
              />
              <span style={{ position: 'absolute', right: '8px', fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--foreground-muted)', pointerEvents: 'none' }}>
                mm
              </span>
            </div>
          </div>

          <div className={styles.fieldRow}>
            <label htmlFor={tplHeightId} style={{ fontSize: '10px', color: 'var(--foreground-muted)' }}>
              Altura
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                id={tplHeightId}
                type="number"
                step="1"
                min="15"
                max="300"
                value={currentTemplate.dimensions.heightMm}
                onChange={(e) =>
                  onUpdateTemplateProps({
                    dimensions: {
                      ...currentTemplate.dimensions,
                      heightMm: Math.max(15, parseFloat(e.target.value) || 15),
                    },
                  })
                }
                className="fp-input clean-number-input"
                style={{ fontFamily: 'var(--font-mono)', paddingRight: '28px' }}
              />
              <span style={{ position: 'absolute', right: '8px', fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--foreground-muted)', pointerEvents: 'none' }}>
                mm
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <span className={styles.sectionTitle}>Logotipo / Fundo SVG</span>
        <SvgPropertiesControl
          label="Logotipo de Fundo"
          svgContent={currentTemplate.backgroundSvg || ''}
          onChangeSvgContent={(content: string) =>
            onUpdateTemplateProps({ backgroundSvg: sanitizeSvg(content) })
          }
          fill={currentTemplate.backgroundSvgFill || ''}
          onChangeFill={(fill: string) => onUpdateTemplateProps({ backgroundSvgFill: fill })}
          stroke={currentTemplate.backgroundSvgStroke || ''}
          onChangeStroke={(stroke: string) => onUpdateTemplateProps({ backgroundSvgStroke: stroke })}
          strokeWidth={currentTemplate.backgroundSvgStrokeWidth || 0}
          onChangeStrokeWidth={(w: number) => onUpdateTemplateProps({ backgroundSvgStrokeWidth: w })}
          rotation={currentTemplate.backgroundSvgRotation || 0}
          onChangeRotation={(rot: 0 | 90 | 180 | 270) =>
            onUpdateTemplateProps({ backgroundSvgRotation: rot })
          }
          flipH={currentTemplate.backgroundSvgFlipH ?? false}
          onChangeFlipH={(flip: boolean) => onUpdateTemplateProps({ backgroundSvgFlipH: flip })}
          flipV={currentTemplate.backgroundSvgFlipV ?? false}
          onChangeFlipV={(flip: boolean) => onUpdateTemplateProps({ backgroundSvgFlipV: flip })}
          onFileUpload={(e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (evt) => {
              const content = evt.target?.result as string;
              if (content) {
                onUpdateTemplateProps({ backgroundSvg: sanitizeSvg(content) });
              }
            };
            reader.readAsText(file);
          }}
          onRemove={
            currentTemplate.backgroundSvg
              ? () => onUpdateTemplateProps({ backgroundSvg: '' })
              : undefined
          }
        />
      </div>

      <div className={styles.section} style={{ paddingTop: '8px', borderTop: '1px solid var(--border-default)' }}>
        <span className={styles.sectionTitle}>Arquivos do Modelo</span>
        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: '12px', color: 'var(--foreground-secondary)' }}>
          <span>Formato de exportação</span>
          <select
            value={exportFormat}
            onChange={(event) => setExportFormat(event.target.value as ExportFormat)}
            className="fp-select"
            style={{ width: 'auto', minWidth: '140px' }}
          >
            <option value="json">JSON</option>
            <option value="folium">Folium</option>
            <option value="html">HTML para impressão</option>
          </select>
        </label>
        <div className={styles.grid2}>
          <button
            type="button"
            onClick={() => onExportTemplate?.(exportFormat)}
            className="btn-tactile fp-btn fp-btn--secondary"
          >
            <Download size={14} aria-hidden="true" />
            <span>Exportar</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-tactile fp-btn fp-btn--secondary"
          >
            <Upload size={14} aria-hidden="true" />
            <span>Importar</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.folium"
            aria-label="Importar arquivo de modelo JSON ou Folium"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportFile(file);
              if (fileInputRef.current) fileInputRef.current.value = '';
            }}
            style={{ display: 'none' }}
          />
        </div>
      </div>
    </>
  );
};
