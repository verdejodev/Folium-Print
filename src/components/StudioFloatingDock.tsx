import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DropdownMenu, Tooltip } from 'radix-ui';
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
  Plus,
  ChevronDown,
} from 'lucide-react';
import { FieldType, TemplateField } from '../types/template';
import { formatShortcut } from '../utils/platform';
import { DURATION, EASE_OUT } from '../styles/motionTokens';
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

const tools: Array<{
  type: FieldType;
  label: string;
  shortLabel: string;
  Icon: typeof Type;
  defaults?: Partial<TemplateField>;
}> = [
  { type: 'text', label: 'Texto', shortLabel: 'Texto', Icon: Type },
  { type: 'textarea', label: 'Parágrafo multilinha', shortLabel: 'Parágrafo', Icon: FileText },
  { type: 'barcode', label: 'Código de barras', shortLabel: 'Código de barras', Icon: Barcode,
    defaults: { barcodeFormat: 'CODE128', defaultValue: '123456789' } },
  { type: 'qrcode', label: 'QR Code', shortLabel: 'QR Code', Icon: QrCode,
    defaults: { defaultValue: 'https://folium.print' } },
  { type: 'date', label: 'Data dinâmica', shortLabel: 'Data', Icon: Calendar,
    defaults: { isAutoDate: true, dateFormat: 'DD/MM/YYYY', defaultValue: 'today' } },
  { type: 'svg', label: 'Ícone ou logotipo SVG', shortLabel: 'SVG', Icon: ImageIcon,
    defaults: {
      svgContent: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="10" width="80" height="80" rx="10" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="50" cy="50" r="22" fill="currentColor"/></svg>',
      svgFill: '#000000',
    } },
];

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
  const reduceMotion = useReducedMotion();

  return (
    <div role="group" aria-label="Ferramentas de edição" className={styles.dock}>
      <div className={styles.inlineTools} role="group" aria-label="Adicionar elemento">
        {tools.map(({ type, label, shortLabel, Icon, defaults }) => (
          <button key={type} type="button" className={`btn-tactile ${styles.dockBtn}`}
            aria-label={`Adicionar ${label}`} onClick={() => onAddField(type, defaults)}>
            <Icon size={15} aria-hidden="true" />
            {shortLabel}
          </button>
        ))}
      </div>
      <div className={styles.addMenu}>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger className={`btn-tactile ${styles.dockBtn}`}>
            <Plus size={15} aria-hidden="true" /> Adicionar <ChevronDown size={13} aria-hidden="true" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className={styles.menu} align="start" sideOffset={6}>
              {tools.map(({ type, label, Icon, defaults }) => (
                <DropdownMenu.Item key={type} className={styles.menuItem} onSelect={() => onAddField(type, defaults)}>
                  <Icon size={15} aria-hidden="true" /> {label}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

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

      <AnimatePresence initial={false}>
        {selectedField && (
          <motion.div
            key="selected-field-actions"
            className={styles.selectionGroup}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            transition={{ duration: DURATION.snappy, ease: EASE_OUT }}
          >
            <div className={styles.divider} aria-hidden="true" />

            {onToggleLockSelected && (
              <DockTooltip label={selectedField.locked ? 'Desbloquear elemento selecionado' : 'Bloquear posição do elemento'}>
                <button
                  type="button"
                  aria-pressed={Boolean(selectedField.locked)}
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
