import type { ReactNode } from 'react';
import type { FieldType, Template } from '../../types/template';
import styles from './Workspace.module.css';

interface EditorDeEtiquetasProps {
  template: Template | null;
  selectedFieldKey: string | null;
  mode: 'print' | 'design';
  showLayers: boolean;
  showInspector: boolean;
  isPrinting: boolean;
  onMode: (mode: 'print' | 'design') => void;
  onField: (key: string | null) => void;
  onAdd: (type: FieldType) => void;
  onToggleLayers: () => void;
  onToggleInspector: () => void;
  onOpenModels: () => void;
  onSave: () => void;
  onPrint: () => void;
  advanced: ReactNode;
  children: ReactNode;
}

const tools: Array<{ label: string; type: FieldType }> = [
  { label: 'Texto', type: 'text' },
  { label: 'Código de Barras', type: 'barcode' },
  { label: 'QR Code', type: 'qrcode' },
  { label: 'Imagem', type: 'svg' },
];

export function EditorDeEtiquetas({
  template, selectedFieldKey, mode, showLayers, showInspector, isPrinting,
  onMode, onField, onAdd, onToggleLayers, onToggleInspector, onOpenModels, onSave, onPrint,
  advanced, children,
}: EditorDeEtiquetasProps) {
  const selectedField = template?.fields.find((field) => field.key === selectedFieldKey);
  return (
    <>
      <header className={styles.editorToolbar}>
        <div className={styles.editorDetails}>
          <h1>{template?.name ?? 'Editor de etiquetas'}</h1>
          {template && <span className={styles.dimensions}>{template.dimensions.widthMm} × {template.dimensions.heightMm} mm</span>}
        </div>
        <div className={styles.tools} role="group" aria-label="Ferramentas da etiqueta">
          <button type="button" aria-pressed={!selectedField} disabled={!template} onClick={() => { onMode('design'); onField(null); }}>Selecionar</button>
          {tools.map(({ label, type }) => (
            <button key={type} type="button" aria-pressed={selectedField?.type === type} disabled={!template}
              onClick={() => {
                onMode('design');
                onAdd(type);
                if (type === 'svg' && !showInspector) onToggleInspector();
              }}>{label}</button>
          ))}
        </div>
        <div className={styles.actions}>
          <button type="button" aria-expanded={showLayers} onClick={onToggleLayers}>Camadas</button>
          <button type="button" aria-expanded={showInspector} onClick={onToggleInspector}>Propriedades</button>
          <button type="button" disabled={!template} onClick={onSave}>Salvar</button>
          <button type="button" className={styles.primary} disabled={!template || isPrinting} onClick={onPrint}>Imprimir</button>
        </div>
      </header>
      <details className={styles.editorOptions}>
        <summary>Mais opções do editor</summary>
        {advanced}
      </details>
      <div className={styles.editorLayout}>
        {showLayers && <aside className={styles.layers} aria-label="Camadas da etiqueta">
          <h2>Camadas da etiqueta</h2>
          <div className={styles.layerActions}>
            <button type="button" onClick={onOpenModels}>Abrir modelos</button>
          </div>
          {template ? (
            <ul>
              {template.fields.map((field) => (
                <li key={field.key}>
                  <button type="button" aria-pressed={selectedFieldKey === field.key} onClick={() => { onMode('design'); onField(field.key); }}>
                    {field.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className={styles.muted}>Abra ou crie uma etiqueta para editar suas camadas.</p>}
          {template && <>
            <h3>Variáveis dinâmicas</h3>
            <ul>
              {template.fields.filter((field) => field.type !== 'svg').map((field) => (
                <li key={field.key}><code className={styles.variable}>{`{{${field.key}}}`}</code></li>
              ))}
            </ul>
          </>}
          {mode === 'print' && template && <button type="button" onClick={() => onMode('design')}>Editar camadas</button>}
        </aside>}
        {children}
      </div>
    </>
  );
}
