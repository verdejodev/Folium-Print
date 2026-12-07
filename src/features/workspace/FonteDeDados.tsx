import { useRef, useState } from 'react';
import type { Template, TemplateFormData } from '../../types/template';
import { parseCsv, type CsvSource } from './csvSource';
import { PageHeader, WorkspaceDialog } from './WorkspaceUi';
import styles from './Workspace.module.css';

interface FonteDeDadosProps {
  source: CsvSource | null;
  template: Template | null;
  mapping: Record<string, string>;
  onSource: (source: CsvSource) => void;
  onMap: (mapping: Record<string, string>) => void;
  onApply: (data: TemplateFormData) => void;
}

export function FonteDeDados({ source, template, mapping, onSource, onMap, onApply }: FonteDeDadosProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<'connection' | 'mapping' | null>(null);
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState('');
  const fields = template?.fields.filter((field) => field.type !== 'svg') ?? [];
  const canApply = Boolean(source && fields.some((field) => mapping[field.key]));

  async function load(file: File) {
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('Escolha um CSV de até 10 MB.');
      const csv = parseCsv(await file.text(), file.name);
      onSource(csv);
      setSelected(0);
      setDialog(null);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível abrir o CSV.');
    }
  }

  function applyRow() {
    const row = source?.rows[selected];
    if (!source || !row) return;
    const values = fields.flatMap((field) => {
      const column = source.columns.indexOf(mapping[field.key]);
      return column === -1 ? [] : [[field.key, row[column]]];
    });
    onApply(Object.fromEntries(values));
  }

  return (
    <>
      <PageHeader title="Fontes de Dados" description="Conecte um arquivo CSV para preencher etiquetas dinamicamente.">
        <button type="button" className={styles.primary} onClick={() => setDialog('connection')}>+ Nova conexão</button>
      </PageHeader>
      <input type="file" accept=".csv,text/csv" ref={input} hidden onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (file) void load(file);
      }} />
      <div className={styles.body}>
        <div className={styles.cards}>
          <section className={styles.card}>
            <div className={styles.row}><small>CSV / PLANILHA</small><small>{source ? 'Carregado' : 'Disponível'}</small></div>
            <h2>{source?.name ?? 'Arquivo CSV local'}</h2>
            <small>{source ? `${source.rows.length} registros · ${source.columns.length} colunas` : 'Importe uma planilha em formato CSV.'}</small>
            <button type="button" className={styles.link} onClick={() => input.current?.click()}>{source ? 'Trocar arquivo' : 'Selecionar CSV'}</button>
          </section>
          <section className={styles.card}>
            <small>POSTGRESQL</small><h2>Banco SQL</h2><small>Conexão indisponível nesta versão.</small>
          </section>
          <section className={styles.card}>
            <small>API REST JSON</small><h2>API REST</h2><small>Conexão indisponível nesta versão.</small>
          </section>
        </div>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <section className={styles.tableCard}>
          <div className={styles.row}>
            <h2>{source ? `Registros — ${source.name}` : 'Registros'}</h2>
            <div className={styles.actions}>
              <button type="button" disabled={!source || !fields.length} onClick={() => setDialog('mapping')}>Mapear colunas para etiqueta</button>
              <button type="button" disabled={!canApply} onClick={applyRow}>Usar registro selecionado</button>
            </div>
          </div>
          {source ? (
            <div className={styles.tableScroll} role="region" aria-label="Registros do CSV" tabIndex={0}>
              <table className={styles.table}>
                <thead><tr><th scope="col">Registro</th>{source.columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
                <tbody>
                  {source.rows.slice(0, 100).map((row, index) => (
                    <tr key={index} data-selected={selected === index}>
                      <th scope="row">
                        <label><input type="radio" name="csv-row" checked={selected === index}
                          onChange={() => setSelected(index)} aria-label={`Selecionar registro ${index + 1}`} /> {index + 1}</label>
                      </th>
                      {row.map((value, column) => <td key={column}>{value}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className={styles.empty}>Importe um CSV para visualizar seus registros.</p>}
          {source && source.rows.length > 100 && <p className={styles.empty}>Exibindo os primeiros 100 registros. O intervalo completo está disponível em Imprimir.</p>}
          {source && !fields.length && <p className={styles.empty}>Abra um modelo com campos de dados para mapear as colunas.</p>}
        </section>
      </div>
      <WorkspaceDialog title="Nova conexão" description="Selecione um arquivo CSV local."
        open={dialog === 'connection'} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <button type="button" className={styles.primary} onClick={() => input.current?.click()}>Selecionar CSV</button>
      </WorkspaceDialog>
      <WorkspaceDialog title="Mapear colunas" description={template?.name ?? ''}
        open={dialog === 'mapping'} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <div className={styles.fields}>
          {fields.map((field) => (
            <label key={field.key} className={styles.field}>
              <span>{field.label}</span>
              <select value={mapping[field.key] ?? ''} onChange={(event) => onMap({ ...mapping, [field.key]: event.target.value })}>
                <option value="">Sem vínculo</option>
                {source?.columns.map((column) => <option key={column}>{column}</option>)}
              </select>
            </label>
          ))}
        </div>
      </WorkspaceDialog>
    </>
  );
}
