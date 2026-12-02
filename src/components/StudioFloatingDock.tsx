import React from 'react';
import { Tooltip } from 'radix-ui';
import {
  Type,
  FileText,
  Barcode,
  QrCode,
  Calendar,
  Image as ImageIcon,
  Undo2,
  Redo2,
  Copy,
  Trash2,
  Lock,
  Unlock,
} from 'lucide-react';
import { FieldType, TemplateField } from '../types/template';
import { formatShortcut } from '../utils/platform';
import styles from './StudioFloatingDock.module.css';

interface StudioFloatingDockProps {
  onAddField: (type: FieldType, extra?: Partial<TemplateField>) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  selectedField: TemplateField | null;
  onDuplicateSelected?: () => void;
  onDeleteSelected?: () => void;
  onToggleLockSelected?: () => void;
}

const DockTooltip: React.FC<{ label: string; children: React.ReactElement }> = ({ label, children }) => (
  <Tooltip.Root>
    <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Content className="fp-tooltip" sideOffset={8}>
        {label}
      </Tooltip.Content>
    </Tooltip.Portal>
  </Tooltip.Root>
);

export const StudioFloatingDock: React.FC<StudioFloatingDockProps> = ({
  onAddField,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  selectedField,
  onDuplicateSelected,
  onDeleteSelected,
  onToggleLockSelected,
}) => {
  return (
    <div
      role="toolbar"
      aria-label="Ferramentas de Criação e Design"
      className={`${styles.dock} surface-glass`}
    >
      <DockTooltip label="Adicionar Texto (T)">
        <button
          type="button"
          onClick={() => onAddField('text')}
          className={`btn-tactile ${styles.dockBtn}`}
          aria-label="Adicionar Texto"
        >
          <Type size={14} strokeWidth={2} aria-hidden="true" />
          <span className={styles.label}>Texto</span>
        </button>
      </DockTooltip>

      <DockTooltip label="Adicionar Parágrafo Multilinha">
        <button
          type="button"
          onClick={() => onAddField('textarea')}
          className={`btn-tactile ${styles.dockBtn}`}
          aria-label="Adicionar Parágrafo Multilinha"
        >
          <FileText size={14} strokeWidth={2} aria-hidden="true" />
          <span className={styles.label}>Parágrafo</span>
        </button>
      </DockTooltip>

      <DockTooltip label="Adicionar Código de Barras (B)">
        <button
          type="button"
          onClick={() => onAddField('barcode', { barcodeFormat: 'CODE128', defaultValue: '123456789' })}
          className={`btn-tactile ${styles.dockBtn}`}
          aria-label="Adicionar Código de Barras"
        >
          <Barcode size={14} strokeWidth={2} aria-hidden="true" />
          <span className={styles.label}>Código</span>
        </button>
      </DockTooltip>

      <DockTooltip label="Adicionar QR Code (Q)">
        <button
          type="button"
          onClick={() => onAddField('qrcode', { defaultValue: 'https://folium.print' })}
          className={`btn-tactile ${styles.dockBtn}`}
          aria-label="Adicionar QR Code"
        >
          <QrCode size={14} strokeWidth={2} aria-hidden="true" />
          <span className={styles.label}>QR Code</span>
        </button>
      </DockTooltip>

      <DockTooltip label="Adicionar Data Dinâmica (D)">
        <button
          type="button"
          onClick={() => onAddField('date', { isAutoDate: true, dateFormat: 'DD/MM/YYYY', defaultValue: 'today' })}
          className={`btn-tactile ${styles.dockBtn}`}
          aria-label="Adicionar Data Dinâmica"
        >
          <Calendar size={14} strokeWidth={2} aria-hidden="true" />
          <span className={styles.label}>Data</span>
        </button>
      </DockTooltip>

      <DockTooltip label="Adicionar Ícone ou Logotipo SVG">
        <button
          type="button"
          onClick={() =>
            onAddField('svg', {
              svgContent:
                '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="10" width="80" height="80" rx="10" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="50" cy="50" r="22" fill="currentColor"/></svg>',
              svgFill: '#000000',
            })
          }
          className={`btn-tactile ${styles.dockBtn}`}
          aria-label="Adicionar Ícone ou Logotipo SVG"
        >
          <ImageIcon size={14} strokeWidth={2} aria-hidden="true" />
          <span className={styles.label}>SVG</span>
        </button>
      </DockTooltip>

      <div className={styles.divider} aria-hidden="true" />

      <DockTooltip label={`Desfazer (${formatShortcut('Z')})`}>
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className={`btn-tactile ${styles.dockIconBtn}`}
          aria-label="Desfazer alteração"
        >
          <Undo2 size={14} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </DockTooltip>

      <DockTooltip label={`Refazer (${formatShortcut('Y')})`}>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className={`btn-tactile ${styles.dockIconBtn}`}
          aria-label="Refazer alteração"
        >
          <Redo2 size={14} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </DockTooltip>

      {selectedField && (
        <>
          <div className={styles.divider} aria-hidden="true" />

          {onToggleLockSelected && (
            <DockTooltip label={selectedField.locked ? 'Desbloquear elemento selecionado' : 'Bloquear posição do elemento'}>
              <button
                type="button"
                onClick={onToggleLockSelected}
                className={`btn-tactile ${styles.dockIconBtn} ${selectedField.locked ? styles.dockIconBtnLocked : ''}`}
                aria-label={selectedField.locked ? 'Desbloquear elemento' : 'Bloquear elemento'}
              >
                {selectedField.locked ? (
                  <Lock size={14} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Unlock size={14} strokeWidth={1.8} aria-hidden="true" />
                )}
              </button>
            </DockTooltip>
          )}

          {onDuplicateSelected && (
            <DockTooltip label={`Duplicar elemento selecionado (${formatShortcut('D')})`}>
              <button
                type="button"
                onClick={onDuplicateSelected}
                className={`btn-tactile ${styles.dockIconBtn}`}
                aria-label="Duplicar elemento"
              >
                <Copy size={14} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </DockTooltip>
          )}

          {onDeleteSelected && (
            <DockTooltip label="Excluir elemento selecionado (Delete)">
              <button
                type="button"
                onClick={onDeleteSelected}
                className={`btn-tactile ${styles.dockIconBtn} ${styles.dockIconBtnDanger}`}
                aria-label="Excluir elemento"
              >
                <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </DockTooltip>
          )}
        </>
      )}
    </div>
  );
};
