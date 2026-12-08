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
  onChooseModel?: () => void;
}

export function FonteDeDados({ source, template, mapping, onSource, onMap, onApply, onChooseModel }: FonteDeDadosProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<'connection' | 'mapping' | null>(null);
  const [selected, setSelected] = useState(0);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const fields = template?.fields.filter((field) => field.type !== 'svg') ?? [];
  const canApply = Boolean(source && fields.some((field) => mapping[field.key]));

  const normalizedQuery = query.trim().toLowerCase();
  const filteredRows = source
    ? source.rows
        .map((row, index) => ({ row, index }))
        .filter(({ row }) =>
          !normalizedQuery || row.some((cell) => cell.toLowerCase().includes(normalizedQuery))
        )
    : [];
  const shownRows = filteredRows.slice(0, 100);

  async function load(file: File) {
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('Escolha um CSV de até 10 MB.');
      const csv = parseCsv(await file.text(), file.name);
      onSource(csv);
      setSelected(0);
      setQuery('');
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
      <PageHeader title="Fontes de Dados" description="Conecte um arquivo CSV local para preencher etiquetas em lote.">
        <button type="button" className={styles.primary} onClick={() => setDialog('connection')}>+ Importar CSV</button>
      </PageHeader>
      <input type="file" accept=".csv,text/csv" ref={input} hidden onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (file) void load(file);
      }} />
      <div className={styles.body}>
        <section className={styles.card}>
          <div className={styles.row}>
            <div>
              <small>CSV / PLANILHA LOCAL</small>
              <h2>{source?.name ?? 'Arquivo CSV local'}</h2>
              <small>
                {source
                  ? `${source.rows.length.toLocaleString('pt-BR')} ${source.rows.length === 1 ? 'registro' : 'registros'} · ${source.columns.length.toLocaleString('pt-BR')} ${source.columns.length === 1 ? 'coluna' : 'colunas'} · processamento 100% no dispositivo`
                  : 'Importe uma planilha .csv (separada por vírgula ou ponto e vírgula) para vincular colunas aos campos da etiqueta.'}
              </small>
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.button} onClick={() => input.current?.click()}>
                {source ? 'Trocar arquivo CSV' : 'Selecionar CSV'}
              </button>
              {!template && onChooseModel && (
                <button type="button" className={styles.button} onClick={onChooseModel}>
                  Escolher modelo
                </button>
              )}
            </div>
          </div>
        </section>

        {error && <p role="alert" className={styles.error}>{error}</p>}

        <section className={styles.tableCard}>
          <div className={styles.row}>
            <h2>{source ? `Registros — ${source.name}` : 'Registros'}</h2>
            <div className={styles.actions}>
              {source && (
                <input
                  type="search"
                  enterKeyHint="search"
                  aria-label="Filtrar registros do CSV"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar registro..."
                  className="fp-input"
                  style={{ width: 'min(100%, 220px)', flex: '1 1 180px', maxWidth: '240px', minHeight: '36px' }}
                />
              )}
              <button type="button" disabled={!source || !fields.length} onClick={() => setDialog('mapping')}>
                Mapear colunas para etiqueta
              </button>
              <button type="button" className={styles.primary} disabled={!canApply} onClick={applyRow}>
                Aplicar registro e ir para Imprimir
              </button>
            </div>
          </div>
          {!source && <p className={styles.empty}>Importe um CSV para mapear colunas e visualizar registros.</p>}
          {source && !fields.length && (
            <p className={styles.empty}>
              Abra um modelo com campos de dados para mapear as colunas.
              {onChooseModel && (
                <>
                  {' '}
                  <button type="button" className={styles.link} onClick={onChooseModel}>
                    Escolher modelo →
                  </button>
                </>
              )}
            </p>
          )}
          {source && fields.length > 0 && !canApply && (
            <p className={styles.empty}>Mapeie ao menos uma coluna para aplicar registros ou imprimir em lote.</p>
          )}
          {source && (
            <div className={styles.tableScroll} role="region" aria-label="Registros do CSV" tabIndex={0}>
              <table className={styles.table}>
                <thead><tr><th scope="col">Registro</th>{source.columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
                <tbody>
                  {shownRows.map(({ row, index }) => (
                    <tr key={index} data-selected={selected === index}>
                      <th scope="row">
                        <label><input type="radio" name="csv-row" checked={selected === index}
                          onChange={() => setSelected(index)} aria-label={`Selecionar registro ${index + 1}`} /> {index + 1}</label>
                      </th>
                      {row.map((value, column) => <td key={column} title={value}>{value}</td>)}
                    </tr>
                  ))}
                  {shownRows.length === 0 && (
                    <tr>
                      <td colSpan={source.columns.length + 1}>Nenhum registro encontrado para &ldquo;{query}&rdquo;.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          {source && filteredRows.length > 100 && (
            <p className={styles.empty}>Exibindo os primeiros 100 de {filteredRows.length.toLocaleString('pt-BR')} registros filtrados. O intervalo completo está disponível em Imprimir.</p>
          )}
        </section>
      </div>
      <WorkspaceDialog title="Importar CSV" description="Selecione um arquivo CSV local (até 10 MB)."
        open={dialog === 'connection'} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <div className={styles.actions} style={{ marginTop: '12px' }}>
          <button type="button" className={styles.primary} onClick={() => input.current?.click()}>Selecionar CSV</button>
        </div>
      </WorkspaceDialog>
      <WorkspaceDialog title="Mapear colunas" description={template ? `Modelo: ${template.name}` : 'Vincule colunas do CSV aos campos'}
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
        <div className={styles.actions} style={{ marginTop: '16px', justifyContent: 'flex-end' }}>
          <button type="button" className={styles.primary} onClick={() => setDialog(null)}>Concluir mapeamento</button>
        </div>
      </WorkspaceDialog>
    </>
  );
}
