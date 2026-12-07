import { useState, type ReactNode } from 'react';
import type { Template } from '../../types/template';
import type { CsvSource } from './csvSource';
import { Field, PageHeader, Toggle } from './WorkspaceUi';
import styles from './Workspace.module.css';

interface ImprimirProps {
  template: Template | null;
  printerName: string;
  source: CsvSource | null;
  useSource: boolean;
  copies: number;
  count: number;
  disabled: boolean;
  onUseSource: (value: boolean) => void;
  onCopies: (copies: number) => void;
  onChooseModel: () => void;
  onPrinters: () => void;
  onData: () => void;
  onAdjustMedia: () => void;
  onPrint: (options: { copies: number; start: number; end: number; test?: boolean }) => void;
  renderPreview: (index: number | null) => ReactNode;
}

export function Imprimir({
  template, printerName, source, useSource, copies, count, disabled, onUseSource, onCopies,
  onChooseModel, onPrinters, onData, onAdjustMedia, onPrint, renderPreview,
}: ImprimirProps) {
  const [first, setFirst] = useState(1);
  const [last, setLast] = useState<number | null>(null);
  const [cursor, setCursor] = useState(1);
  const records = useSource ? source?.rows.length ?? 1 : 1;
  const start = Math.min(records, first);
  const end = Math.min(records, Math.max(start, last ?? records));
  const current = Math.min(end, Math.max(start, cursor));
  const capacity = template?.grid ? template.grid.rows * template.grid.cols : 999;
  const total = useSource ? (end - start + 1) * copies : count;
  const exceedsLimit = total > 1000;

  return (
    <>
      <PageHeader title="Imprimir Etiquetas" description="Configure a tiragem, revise a pré-visualização e envie para a impressora.">
        <button type="button" className={styles.button} onClick={onPrinters}>{printerName || 'Impressora do sistema'}</button>
      </PageHeader>
      <div className={styles.printLayout}>
        <div className={styles.stack}>
          <section className={styles.card}>
            <div className={styles.row}>
              <h2>Modelo e Fonte de Dados</h2>
              <button type="button" className={styles.link} onClick={onChooseModel}>{template ? 'Trocar modelo' : 'Escolher modelo'} →</button>
            </div>
            <div className={styles.row}>
              <div>
                <h3>{template?.name ?? 'Nenhum modelo selecionado'}</h3>
                {template && <small>{template.dimensions.widthMm} × {template.dimensions.heightMm} mm · {template.category === 'thermal' ? 'Mídia térmica' : 'Folha'}</small>}
              </div>
              {source && <button type="button" className={styles.link} onClick={onData}>{source.name}</button>}
            </div>
            {source && <Toggle label="Usar registros do CSV" checked={useSource} onChange={onUseSource} />}
          </section>
          <section className={styles.card}>
            <div className={styles.row}>
              <h2>Parâmetros da Tiragem</h2>
              <button type="button" className={styles.link} disabled={!template} onClick={onAdjustMedia}>Ajustar mídia</button>
            </div>
            <div className={styles.fields}>
              <Field label={useSource ? 'Cópias por registro' : 'Cópias'} type="number" min={1} max={capacity} value={copies}
                onChange={(event) => onCopies(Math.min(capacity, Math.max(1, Math.floor(Number(event.target.value) || 1))))} />
              {useSource && <>
                <Field label="Primeiro registro" type="number" min={1} max={end} value={start}
                  onChange={(event) => setFirst(Math.max(1, Math.floor(Number(event.target.value) || 1)))} />
                <Field label="Último registro" type="number" min={start} max={records} value={end}
                  onChange={(event) => setLast(Math.max(1, Math.floor(Number(event.target.value) || 1)))} />
              </>}
            </div>
            <p className={styles.muted}>Velocidade e escurecimento são ajustados no driver da impressora.</p>
            <div className={styles.row}><small>Total estimado na tiragem</small><strong>{total} {total === 1 ? 'etiqueta' : 'etiquetas'}</strong></div>
            {exceedsLimit && <p role="status" className={styles.error}>Reduza a tiragem para até 1.000 etiquetas por trabalho.</p>}
          </section>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} disabled={!template || disabled || exceedsLimit || total < 1}
              onClick={() => onPrint({ copies, start, end })}>Imprimir {total} {total === 1 ? 'etiqueta' : 'etiquetas'}</button>
            <button type="button" disabled={!template || disabled}
              onClick={() => onPrint({ copies: 1, start: current, end: current, test: true })}>Imprimir 1 de teste</button>
          </div>
        </div>

        <section className={styles.card}>
          <div className={styles.row}>
            <h2>Pré-visualização ao vivo</h2>
            {useSource && <div className={styles.actions}>
              <button type="button" aria-label="Registro anterior" disabled={current <= start} onClick={() => setCursor(current - 1)}>←</button>
              <span>Registro {current} de {records}</span>
              <button type="button" aria-label="Próximo registro" disabled={current >= end} onClick={() => setCursor(current + 1)}>→</button>
            </div>}
          </div>
          <div className={styles.printPreview}>{renderPreview(useSource ? current - 1 : null)}</div>
          {useSource && template?.grid && <small>Cada registro começa em uma nova folha.</small>}
        </section>
      </div>
    </>
  );
}
