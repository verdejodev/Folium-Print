import { useId, useState, type ReactNode, type RefObject } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { Template } from '../../types/template';
import { DURATION, EASE_OUT } from '../../styles/motionTokens';
import type { CsvSource } from './csvSource';
import { Field, PageHeader, Toggle } from './WorkspaceUi';
import styles from './Workspace.module.css';

export type PrintAdjustment = 'media' | 'calibration' | 'colors' | 'crop';

interface ImprimirProps {
  template: Template | null;
  printerName: string;
  source: CsvSource | null;
  useSource: boolean;
  canUseSource: boolean;
  submitFormRef: RefObject<HTMLFormElement>;
  copies: number;
  count: number;
  disabled: boolean;
  onUseSource: (value: boolean) => void;
  onCopies: (copies: number) => void;
  onChooseModel: () => void;
  onPrinters: () => void;
  onData: () => void;
  adjustment: PrintAdjustment | null;
  onAdjustment: (adjustment: PrintAdjustment | null) => void;
  mediaSettings: ReactNode;
  calibrationSettings: ReactNode;
  colorSettings?: ReactNode;
  cropMarksSettings?: ReactNode;
  onPrint: (options: { copies: number; start: number; end: number; test?: boolean }) => void;
  renderPreview: (index: number | null) => ReactNode;
}

export function Imprimir({
  template, printerName, source, useSource, canUseSource, submitFormRef, copies, count, disabled, onUseSource, onCopies,
  onChooseModel, onPrinters, onData, adjustment, onAdjustment, mediaSettings, calibrationSettings, colorSettings, cropMarksSettings, onPrint, renderPreview,
}: ImprimirProps) {
  const reduceMotion = useReducedMotion();
  const adjustmentId = useId();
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
  const canSubmit = Boolean(template && !disabled && Number.isFinite(total) && total >= 1 && !exceedsLimit);
  const header = (
    <PageHeader title="Imprimir etiquetas" description="Configure a tiragem, revise a pré-visualização e envie para a impressora.">
      <button type="button" className={styles.button} onClick={onPrinters}>{printerName || 'Impressora do sistema'}</button>
    </PageHeader>
  );

  if (!template) {
    return (
      <>
        {header}
        <div className={styles.body}>
          <section className={styles.card}>
            <h2>Nenhum modelo selecionado</h2>
            <p>Escolha ou importe um modelo para ver a prévia e configurar a tiragem.</p>
            <div className={styles.actions}><button type="button" className={styles.primary} onClick={onChooseModel}>Escolher modelo</button></div>
          </section>
        </div>
      </>
    );
  }

  return (
    <>
      {header}
      <div className={styles.printLayout}>
        <div className={styles.stack}>
          <section className={styles.card}>
            <div className={styles.row}>
              <h2>Modelo e Fonte de Dados</h2>
              <button type="button" className={styles.link} onClick={onChooseModel}>Trocar modelo →</button>
            </div>
            <div className={styles.row}>
              <div>
                <h3>{template.name}</h3>
                <small>{template.dimensions.widthMm} × {template.dimensions.heightMm} mm · {template.category === 'thermal' ? 'Mídia térmica' : 'Folha'}</small>
              </div>
              <button type="button" className={styles.link} onClick={onData}>
                Configurar CSV
              </button>
            </div>
            {source && <small>{source.name}</small>}
            {canUseSource && <Toggle label="Usar registros do CSV" checked={useSource} onChange={onUseSource} />}
            {source && !canUseSource && <small>Mapeie pelo menos uma coluna para usar os registros nesta tiragem.</small>}
          </section>
          <section className={styles.card}>
            <div className={styles.row}>
              <h2>Parâmetros da Tiragem</h2>
            </div>
            <div className={styles.fields}>
              <Field label={useSource ? 'Cópias por registro' : 'Cópias'} type="number" min={1} max={capacity} value={copies}
                onChange={(event) => {
                  if (event.target.value === '') return;
                  const parsed = Math.floor(Number(event.target.value));
                  if (Number.isFinite(parsed) && parsed >= 1) onCopies(Math.min(capacity, parsed));
                }}
                onBlur={(event) => {
                  const parsed = Math.floor(Number(event.target.value));
                  onCopies(Number.isFinite(parsed) && parsed >= 1 ? Math.min(capacity, parsed) : 1);
                }}
              />
              {useSource && <>
                <Field label="Primeiro registro" type="number" min={1} max={end} value={start}
                  onChange={(event) => {
                    if (event.target.value === '') return;
                    const parsed = Math.floor(Number(event.target.value));
                    if (Number.isFinite(parsed) && parsed >= 1) setFirst(parsed);
                  }}
                  onBlur={(event) => {
                    const parsed = Math.floor(Number(event.target.value));
                    setFirst(Number.isFinite(parsed) && parsed >= 1 ? parsed : 1);
                  }}
                />
                <Field label="Último registro" type="number" min={start} max={records} value={end}
                  onChange={(event) => {
                    if (event.target.value === '') return;
                    const parsed = Math.floor(Number(event.target.value));
                    if (Number.isFinite(parsed) && parsed >= 1) setLast(parsed);
                  }}
                  onBlur={(event) => {
                    const parsed = Math.floor(Number(event.target.value));
                    setLast(Number.isFinite(parsed) && parsed >= 1 ? parsed : records);
                  }}
                />
              </>}
            </div>
            <p className={styles.muted}>Velocidade e escurecimento são ajustados no driver da impressora.</p>
            <div className={styles.row}><small>Total estimado na tiragem</small><strong>{total} {total === 1 ? 'etiqueta' : 'etiquetas'}</strong></div>
            {exceedsLimit && <p role="status" className={styles.error}>Reduza a tiragem para até 1.000 etiquetas por trabalho.</p>}
          </section>
          <form ref={submitFormRef} className={styles.actions} onSubmit={(event) => {
            event.preventDefault();
            if (canSubmit) onPrint({ copies, start, end });
          }}>
            <button type="submit" className={styles.primary} disabled={!canSubmit}>
              {disabled ? 'Preparando impressão...' : `Imprimir ${total} ${total === 1 ? 'etiqueta' : 'etiquetas'}`}
            </button>
            <button type="button" disabled={disabled}
              onClick={() => onPrint({ copies: 1, start: current, end: current, test: true })}>Imprimir 1 de teste</button>
          </form>
          <section className={styles.card} aria-label="Ajustes da impressão">
            <div className={styles.actions}>
              <button type="button" aria-expanded={adjustment === 'media'}
                aria-controls={adjustment === 'media' ? adjustmentId : undefined}
                onClick={() => onAdjustment(adjustment === 'media' ? null : 'media')}>Ajustar mídia</button>
              <button type="button" aria-expanded={adjustment === 'calibration'}
                aria-controls={adjustment === 'calibration' ? adjustmentId : undefined}
                onClick={() => onAdjustment(adjustment === 'calibration' ? null : 'calibration')}>Calibrar</button>
              {colorSettings && (
                <button type="button" aria-expanded={adjustment === 'colors'}
                  aria-controls={adjustment === 'colors' ? adjustmentId : undefined}
                  onClick={() => onAdjustment(adjustment === 'colors' ? null : 'colors')}>Cores</button>
              )}
              {cropMarksSettings && (
                <button type="button" aria-expanded={adjustment === 'crop'}
                  aria-controls={adjustment === 'crop' ? adjustmentId : undefined}
                  onClick={() => onAdjustment(adjustment === 'crop' ? null : 'crop')}>Marcas de corte</button>
              )}
            </div>
            {adjustment && (
              <motion.div
                key={adjustment}
                id={adjustmentId}
                className={styles.printAdjustments}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION.snappy, ease: EASE_OUT }}
              >
                {adjustment === 'media'
                  ? mediaSettings
                  : adjustment === 'calibration'
                  ? calibrationSettings
                  : adjustment === 'colors'
                  ? colorSettings
                  : cropMarksSettings}
              </motion.div>
            )}
          </section>
        </div>

        <section className={`${styles.card} ${styles.previewCard}`}>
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
