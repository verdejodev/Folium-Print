import { useRef, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { DURATION, SPRING_INDICATOR } from '../../styles/motionTokens';
import { jobStatus, type PrintJob } from './printJobs';
import { PageHeader } from './WorkspaceUi';
import styles from './Workspace.module.css';

const filters = {
  all: { label: 'Todos', matches: () => true },
  active: { label: 'Em andamento', matches: (job: PrintJob) => job.status === 'queued' || job.status === 'opening' },
  opened: { label: 'Diálogo aberto', matches: (job: PrintJob) => job.status === 'opened' },
  errors: { label: 'Com erro', matches: (job: PrintJob) => job.status === 'error' },
};

export function FilaDeImpressao({ jobs, paused, onPause, onClear, onCancel, onPrioritize, onRetry, onPreparePrint }: {
  jobs: PrintJob[];
  paused: boolean;
  onPause: () => void;
  onClear: () => void;
  onCancel: (id: string) => void;
  onPrioritize: (id: string) => void;
  onRetry: (job: PrintJob) => void;
  onPreparePrint: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const allFilter = useRef<HTMLButtonElement>(null);
  const [filter, setFilter] = useState<keyof typeof filters>('all');
  const opening = jobs.find((job) => job.status === 'opening');
  const shown = jobs.filter(filters[filter].matches).slice().reverse();

  return (
    <>
      <PageHeader title="Fila de Impressão" description="Acompanhe os envios desta sessão, pause a fila ou reimprima uma tiragem.">
        <div className={styles.actions}>
          <button type="button" onClick={onPause}>{paused ? 'Retomar fila' : 'Pausar fila'}</button>
          <button type="button" disabled={!jobs.some((job) => ['opened', 'cancelled'].includes(job.status))} onClick={onClear}>Limpar finalizados</button>
        </div>
      </PageHeader>
      <div className={styles.body}>
        {opening && <section className={styles.card} aria-live="polite">
          <div className={styles.row}><h2>Abrindo diálogo · {opening.template.name}</h2><strong className={styles.accent}>{opening.quantity} etiquetas</strong></div>
          <progress aria-label="Preparando diálogo de impressão" />
        </section>}
        {paused && <p role="status" className={styles.muted}>Fila pausada. Trabalhos pendentes aguardam a retomada.</p>}
        {jobs.length > 0 && (
          <LayoutGroup id="queue-filters">
            <div className={styles.filters} role="group" aria-label="Filtrar trabalhos">
              {(Object.keys(filters) as Array<keyof typeof filters>).map((key) => {
                const isPressed = filter === key;
                return (
                  <button type="button" key={key} ref={key === 'all' ? allFilter : undefined} aria-pressed={isPressed} onClick={() => setFilter(key)}>
                    {isPressed && (
                      <motion.span
                        layoutId={reduceMotion ? undefined : 'queue-filter-active'}
                        className={styles.filterActivePill}
                        aria-hidden="true"
                        transition={reduceMotion ? { duration: DURATION.instant } : SPRING_INDICATOR}
                      />
                    )}
                    {filters[key].label} ({jobs.filter(filters[key].matches).length})
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        )}
        {shown.length > 0 ? <section className={styles.tableCard}>
          <div className={styles.tableScroll} role="region" aria-label="Trabalhos de impressão" tabIndex={0}>
            <table className={styles.table}>
              <thead><tr>{['Trabalho / Modelo', 'Impressora configurada', 'Qtd.', 'Horário', 'Status', 'Ação'].map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
              <tbody>
                {shown.map((job) => (
                  <tr key={job.id}>
                    <th scope="row">{job.template.name}</th>
                    <td>{job.printerName || 'Impressora do sistema'}</td>
                    <td>{job.quantity}</td>
                    <td>{new Date(job.time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</td>
                    <td>{jobStatus[job.status]}</td>
                    <td>
                      {job.status === 'queued' && <div className={styles.actions}>
                        <button type="button" onClick={() => onPrioritize(job.id)}>Priorizar</button>
                        <button type="button" onClick={() => onCancel(job.id)}>Cancelar</button>
                      </div>}
                      {(job.status === 'opened' || job.status === 'error') && (
                        <button type="button" className={styles.link} onClick={() => onRetry(job)}>{job.status === 'error' ? 'Tentar novamente' : 'Reimprimir'}</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section> : (
          <section className={styles.card}>
            <h2>{jobs.length ? 'Nenhum trabalho neste filtro' : 'Nenhum trabalho nesta sessão'}</h2>
            <div className={styles.actions}>
              {jobs.length ? <button type="button" onClick={() => { setFilter('all'); allFilter.current?.focus(); }}>Ver todos</button>
                : <button type="button" className={styles.primary} onClick={onPreparePrint}>Preparar impressão</button>}
            </div>
          </section>
        )}
        <p className={styles.muted}>A fila registra a abertura do diálogo. A impressão física é confirmada pelo sistema ou pela impressora.</p>
      </div>
    </>
  );
}
