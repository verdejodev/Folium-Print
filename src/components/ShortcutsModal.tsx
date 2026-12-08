import React from 'react';
import { Dialog } from 'radix-ui';
import { X, Keyboard } from 'lucide-react';
import styles from './ShortcutsModal.module.css';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: ['Ctrl / ⌘', 'H'], label: 'Alternar entre Início e Editor' },
  { keys: ['Ctrl / ⌘', 'E'], label: 'Alternar modo Design / Preencher dados (no Editor)' },
  { keys: ['Ctrl / ⌘', 'P'], label: 'Preparar impressão ou enviar a tiragem atual' },
  { keys: ['Ctrl / ⌘', 'Enter'], label: 'Preparar impressão ou enviar a tiragem atual' },
  { keys: ['Ctrl / ⌘', 'B'], label: 'Alternar painel Camadas ou alternar peso da fonte (Regular / Negrito / Extra)' },
  { keys: ['Ctrl / ⌘', 'I'], label: 'Mostrar / ocultar painel de Propriedades' },
  { keys: ['Ctrl / ⌘', 'Shift', 'F'], label: 'Alternar Modo Foco no Editor' },
  { keys: ['Ctrl / ⌘', 'Z / Y'], label: 'Desfazer / Refazer alteração de layout no canvas' },
  { keys: ['Ctrl / ⌘', 'D'], label: 'Duplicar elemento selecionado no canvas' },
  { keys: ['Setas', 'Shift'], label: 'Mover elemento selecionado (1 mm ou 0,5 mm com Shift)' },
  { keys: ['Delete'], label: 'Excluir elemento selecionado no canvas' },
  { keys: ['F1 / ?'], label: 'Abrir esta janela de atalhos' },
  { keys: ['Esc'], label: 'Fechar janelas modais ou cancelar edição inline' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className={`fp-dialog-overlay ${styles.shortcutsOverlay}`} />
        <Dialog.Content className={`fp-dialog-content ${styles.shortcutsContent}`}>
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

            <Dialog.Description className="sr-only">
              Lista de atalhos de teclado globais e de manipulação de elementos no editor de etiquetas.
            </Dialog.Description>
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
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
