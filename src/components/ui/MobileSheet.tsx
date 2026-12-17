import React from 'react';
import { Drawer } from 'vaul';
import { X } from 'lucide-react';
import styles from './MobileSheet.module.css';

interface MobileSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  id?: string;
  children: React.ReactNode;
}

export function MobileSheet({ open, onClose, title, id, children }: MobileSheetProps) {
  return (
    <Drawer.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      shouldScaleBackground={false}
    >
      <Drawer.Portal>
        <Drawer.Overlay className={styles.overlay} />
        <Drawer.Content id={id} className={styles.content} aria-label={title}>
          <div className={styles.handleWrap}>
            <Drawer.Handle className={styles.handle} />
          </div>
          <div className={styles.header}>
            <Drawer.Title className={styles.title}>{title}</Drawer.Title>
            <button
              type="button"
              className={styles.closeBtn}
              aria-label={`Fechar ${title.toLowerCase()}`}
              onClick={onClose}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <div className={styles.body} data-vaul-no-drag>
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
