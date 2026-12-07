import { useRef, type ComponentProps, type ReactNode } from 'react';
import { Dialog, Switch } from 'radix-ui';
import styles from './Workspace.module.css';

export function PageHeader({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <header className={styles.header}>
      <div><h1>{title}</h1><p>{description}</p></div>
      {children}
    </header>
  );
}

export function Field({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return <label className={styles.field}><span>{label}</span><input {...props} /></label>;
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className={styles.toggle}>
      <span>{label}</span>
      <Switch.Root className={styles.switch} aria-label={label} checked={checked} onCheckedChange={onChange}>
        <Switch.Thumb className={styles.thumb} />
      </Switch.Root>
    </div>
  );
}

export function WorkspaceDialog({ title, description, open, onOpenChange, children }: {
  title: string;
  description: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const previousFocus = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fp-dialog-overlay" />
        <div className="fp-dialog-positioner">
          <Dialog.Content
            className={`fp-dialog-content ${styles.dialog}`}
            onOpenAutoFocus={() => {
              previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (previousFocus.current?.isConnected) previousFocus.current.focus();
            }}
          >
            <div className={styles.row}>
              <Dialog.Title>{title}</Dialog.Title>
              <Dialog.Close className={styles.button}>Fechar</Dialog.Close>
            </div>
            <Dialog.Description className={styles.muted}>{description}</Dialog.Description>
            {children}
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
