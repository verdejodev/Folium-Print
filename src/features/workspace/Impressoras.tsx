import { useState } from 'react';
import { Field, PageHeader } from './WorkspaceUi';
import styles from './Workspace.module.css';

const PRINTER_PRESETS = ['Zebra ZD220', 'Elgin L42 Pro', 'Argox OS-214 Plus', 'Bematech MP-4200', 'Térmica 80mm', 'Laser / Jato A4'];

export function Impressoras({ printerName, hasTemplate, onSave, onCalibrate, onTest }: {
  printerName: string;
  hasTemplate: boolean;
  onSave: (name: string) => void;
  onCalibrate: () => void;
  onTest: () => void;
}) {
  const [draftState, setDraftState] = useState({ synced: printerName, value: printerName });
  const draft = draftState.synced === printerName ? draftState.value : printerName;
  const setDraft = (value: string) => setDraftState({ synced: printerName, value });
  const name = printerName.trim();

  return (
    <>
      <PageHeader title="Impressoras" description="Cadastre a referência da sua impressora e ajuste a calibração de mídia.">
        <button type="submit" className={styles.primary} form="printer-config" disabled={draft.trim() === name}>Salvar impressora</button>
      </PageHeader>
      <div className={styles.deviceLayout}>
        <section className={styles.card}>
          <div className={styles.row}>
            <div><h2>{name || 'Impressora do sistema'}</h2><p className={styles.muted}>O nome fica salvo neste dispositivo. Escolha a fila e o driver no diálogo do sistema.</p></div>
            <div className={styles.actions}>
              <button type="button" disabled={!hasTemplate} onClick={onCalibrate}>Calibrar mídia</button>
              <button type="button" disabled={!hasTemplate} onClick={onTest}>Página de teste</button>
            </div>
          </div>
          {!hasTemplate && <small>Selecione um modelo antes de calibrar ou imprimir uma etiqueta de teste.</small>}
          <form id="printer-config" className={styles.fields} onSubmit={(event) => { event.preventDefault(); onSave(draft.trim()); }}>
            <Field label="Nome da impressora de referência" value={draft} maxLength={100} placeholder="ex: Zebra ZD220, Elgin L42 Pro..."
              onChange={(event) => setDraft(event.target.value)} />
          </form>
          <div className={styles.stack}>
            <small>Modelos comuns</small>
            <div className={styles.actions} role="group" aria-label="Sugestões de modelos de impressora">
              {PRINTER_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={draft.trim().toLowerCase() === preset.toLowerCase()}
                  onClick={() => {
                    setDraft(preset);
                    onSave(preset);
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </section>
        <div className={styles.devicePhoto} aria-hidden="true" />
      </div>
    </>
  );
}
