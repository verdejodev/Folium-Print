import React from 'react';
import { Dialog } from 'radix-ui';
import { motion } from 'motion/react';
import { X, Keyboard } from 'lucide-react';
import styles from './ShortcutsModal.module.css';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: ['Ctrl / ⌘', 'H'], label: 'Alternar Menu de Início / Dashboard' },
  { keys: ['Ctrl / ⌘', 'E'], label: 'Alternar modo Impressão / Design' },
  { keys: ['Ctrl / ⌘', 'P'], label: 'Disparar impressão imediata calibrada' },
  { keys: ['Ctrl / ⌘', 'W'], label: 'Fechar modelo ou arquivo aberto' },
  { keys: ['Ctrl / ⌘', 'B'], label: 'Alternar peso do texto (R ➔ B ➔ EB) ou barra lateral' },
  { keys: ['Ctrl / ⌘', 'I'], label: 'Mostrar / Ocultar inspetor de ajustes' },
  { keys: ['Ctrl / ⌘', 'Shift', 'F'], label: 'Alternar Modo Foco (ocultar barras)' },
  { keys: ['Ctrl / ⌘', 'Enter'], label: 'Confirmar dados e disparar impressão' },
  { keys: ['Ctrl / ⌘', 'T'], label: 'Alternar para o próximo modelo de impressão' },
  { keys: ['F1 / ?'], label: 'Abrir esta janela de atalhos' },
  { keys: ['Esc'], label: 'Fechar janelas modais / Cancelar ações' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fp-dialog-overlay" />
        <div className="fp-dialog-positioner">
          <Dialog.Content asChild>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className={`fp-dialog-content ${styles.shortcutsContent}`}
            >
              <div className={styles.header}>
                <div className={styles.titleWrap}>
                  <Keyboard size={16} strokeWidth={1.8} style={{ color: 'var(--foreground-muted)' }} aria-hidden="true" />
                  <Dialog.Title className={styles.title}>Atalhos Operacionais de Teclado</Dialog.Title>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className={`btn-tactile ${styles.closeBtn}`}
                    title="Fechar (Esc)"
                    aria-label="Fechar janela de atalhos (Esc)"
                  >
                    <X size={14} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </div>

              <div className={styles.body}>
                {SHORTCUTS.map((sc, idx) => (
                  <div key={idx} className={styles.row}>
                    <span className={styles.rowLabel}>{sc.label}</span>
                    <div className={styles.keys}>
                      {sc.keys.map((k, kIdx) => (
                        <React.Fragment key={k}>
                          {kIdx > 0 && <span className={styles.plus}>+</span>}
                          <kbd className="fp-kbd">{k}</kbd>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className={styles.footer}>
                <Dialog.Close asChild>
                  <button type="button" className="btn-tactile fp-btn fp-btn--primary">
                    Entendido
                  </button>
                </Dialog.Close>
              </div>
            </motion.div>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
