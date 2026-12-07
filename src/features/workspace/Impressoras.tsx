import { useState } from 'react';
import { Field, PageHeader } from './WorkspaceUi';
import styles from './Workspace.module.css';

export function Impressoras({ printerName, hasTemplate, onSave, onCalibrate, onTest }: {
  printerName: string;
  hasTemplate: boolean;
  onSave: (name: string) => void;
  onCalibrate: () => void;
  onTest: () => void;
}) {
  const [draft, setDraft] = useState(printerName);
  const name = printerName.trim();
  return (
    <>
      <PageHeader title="Impressoras" description="Cadastre a referência da sua impressora e ajuste a calibração de mídia.">
        <button type="submit" className={styles.primary} form="printer-config" disabled={draft.trim() === name}>Salvar impressora</button>
      </PageHeader>
      <div className={styles.body}>
        <div className={styles.cards}>
          <section className={styles.card}><small>Impressoras cadastradas</small><strong className={styles.stat}>{name ? '1 dispositivo' : '0 dispositivos'}</strong></section>
          <section className={styles.card}><small>Seleção do dispositivo</small><strong className={styles.stat}>Sistema</strong></section>
          <section className={styles.card}><small>Estado e suprimentos</small><strong className={styles.stat}>Driver</strong></section>
        </div>
        <section className={styles.card}>
          <div className={styles.row}>
            <div><h2>{name || 'Impressora do sistema'}</h2><p className={styles.muted}>Escolha o dispositivo efetivo no diálogo de impressão.</p></div>
            <div className={styles.actions}>
              <button type="button" disabled={!hasTemplate} onClick={onCalibrate}>Calibrar mídia</button>
              <button type="button" disabled={!hasTemplate} onClick={onTest}>Página de teste</button>
            </div>
          </div>
          <form id="printer-config" className={styles.fields} onSubmit={(event) => { event.preventDefault(); onSave(draft.trim()); }}>
            <Field label="Nome da impressora de referência" value={draft} maxLength={100} onChange={(event) => setDraft(event.target.value)} />
          </form>
          {!hasTemplate && <small>Selecione um modelo para calibrar ou imprimir uma etiqueta de teste.</small>}
          <small>Busca na rede e protocolos diretos são administrados pelo sistema de impressão.</small>
        </section>
      </div>
    </>
  );
}
