import { useState } from 'react';
import { BarcodeSvg } from '../../components/CodeRenderer';
import { applicationIdentifiers, encodeEpc, encodeGs1, isValidIdentifier, type ApplicationIdentifier, type EpcScheme } from './identifiers';
import { Field, PageHeader } from './WorkspaceUi';
import styles from './Workspace.module.css';

type AiEntry = { ai: ApplicationIdentifier; value: string };
const aiOptions = Object.keys(applicationIdentifiers) as ApplicationIdentifier[];

export function AssistenteGS1128({ onInsert }: { onInsert: (value: string) => void }) {
  const [entries, setEntries] = useState<AiEntry[]>([
    { ai: '01', value: '' }, { ai: '10', value: '' }, { ai: '17', value: '' },
  ]);
  const [next, setNext] = useState<ApplicationIdentifier>('00');
  const remaining = aiOptions.filter((ai) => !entries.some((entry) => entry.ai === ai));
  const toAdd = remaining.includes(next) ? next : remaining[0];
  const value = entries.filter((entry) => entry.value).map((entry) => `(${entry.ai})${entry.value}`).join('');
  const result = encodeGs1(value);

  return (
    <>
      <PageHeader title="Assistente GS1-128" description="Monte o código com identificadores de aplicação e visualize os separadores FNC1.">
        <button type="button" className={styles.primary} disabled={!result} onClick={() => onInsert(value)}>Inserir no editor →</button>
      </PageHeader>
      <div className={styles.split}>
        <section className={styles.card}>
          <div className={styles.row}><h2>Identificadores de aplicação (AIs)</h2></div>
          {entries.map(({ ai, value: data }) => (
            <div className={styles.row} key={ai}>
              <span className={styles.tag}>({ai})</span>
              <div style={{ flex: '1 1 180px' }}>
                <Field label={applicationIdentifiers[ai].name} value={data} maxLength={20}
                  onChange={(event) => setEntries(entries.map((entry) => entry.ai === ai ? { ...entry, value: event.target.value } : entry))} />
                {data && <small className={isValidIdentifier(ai, data) ? undefined : styles.error}>{isValidIdentifier(ai, data) ? 'Formato válido' : 'Valor inválido'}</small>}
              </div>
              <button type="button" className={styles.button} aria-label={`Remover AI ${ai}`}
                onClick={() => setEntries(entries.filter((entry) => entry.ai !== ai))}>Remover</button>
            </div>
          ))}
          {toAdd && (
            <div className={styles.row}>
              <label className={styles.field}>
                <span>Novo identificador</span>
                <select value={toAdd} onChange={(event) => setNext(event.target.value as ApplicationIdentifier)}>
                  {remaining.map((ai) => <option key={ai} value={ai}>({ai}) {applicationIdentifiers[ai].name}</option>)}
                </select>
              </label>
              <button type="button" className={styles.button} onClick={() => setEntries([...entries, { ai: toAdd, value: '' }])}>+ Adicionar AI</button>
            </div>
          )}
        </section>
        <section className={styles.card}>
          <h2>Pré-visualização GS1-128</h2>
          {result ? (
            <>
              <div className={styles.barcode}><BarcodeSvg value={value} format="GS1-128" height={100} /></div>
              <div><small>String bruta com FNC1 e separador GS</small><output className={styles.output}>[FNC1]{result.data.split('\x1d').join('[GS]')}</output></div>
            </>
          ) : (
            <p className={styles.muted}>
              Informe um identificador principal válido. Para usar a contagem (37), inclua também o SSCC (00) e o GTIN contido (02).
            </p>
          )}
        </section>
      </div>
    </>
  );
}

export function AssistenteRFID({ onInsert }: { onInsert: (value: string) => void }) {
  const [scheme, setScheme] = useState<EpcScheme | 'hex'>('sgtin-96');
  const [prefix, setPrefix] = useState('');
  const [reference, setReference] = useState('');
  const [serial, setSerial] = useState('1');
  const [filter, setFilter] = useState(0);
  const [rawHex, setRawHex] = useState('');
  const normalizedHex = rawHex.replace(/\s/g, '').toUpperCase();
  const result = scheme === 'hex'
    ? (/^[0-9A-F]{24}$/.test(normalizedHex) ? { hex: normalizedHex, uri: '' } : null)
    : encodeEpc(scheme, prefix, reference, serial, scheme === 'grai-96' ? 0 : filter);

  return (
    <>
      <PageHeader title="Assistente RFID (UHF Gen2)" description="Calcule um código EPC de 96 bits para a etiqueta.">
        <button type="button" className={styles.primary} disabled={!result} onClick={() => { if (result) onInsert(result.hex); }}>Aplicar à etiqueta →</button>
      </PageHeader>
      <div className={styles.split}>
        <div className={styles.stack}>
          <section className={styles.card}>
            <h2>Esquema de codificação EPC</h2>
            <div className={styles.filters}>
              {(['sgtin-96', 'sscc-96', 'grai-96', 'hex'] as const).map((item) => (
                <button key={item} type="button" aria-pressed={scheme === item} onClick={() => { setScheme(item); setFilter(0); }}>{item === 'hex' ? 'Hexadecimal livre' : item.toUpperCase()}</button>
              ))}
            </div>
            {scheme === 'hex' ? (
              <Field label="Hexadecimal EPC (24 caracteres)" value={rawHex} maxLength={48} onChange={(event) => setRawHex(event.target.value)} />
            ) : (
              <div className={styles.fields}>
                <Field label="Prefixo GS1 da empresa" inputMode="numeric" maxLength={12} value={prefix} onChange={(event) => setPrefix(event.target.value)} />
                <Field label={scheme === 'sscc-96' ? 'Extensão e referência serial' : scheme === 'grai-96' ? 'Tipo de ativo' : 'Indicador e referência do item'}
                  inputMode="numeric" maxLength={11} value={reference} onChange={(event) => setReference(event.target.value)} />
                {scheme !== 'grai-96' && <label className={styles.field}>
                  <span>Valor de filtro</span>
                  <select value={filter} onChange={(event) => setFilter(Number(event.target.value))}>
                    {(scheme === 'sscc-96' ? [0, 2] : [0, 1, 2, 4, 6, 7]).map((value) => <option key={value}>{value}</option>)}
                  </select>
                </label>}
                {scheme !== 'sscc-96' && <Field label="Número serial" inputMode="numeric" maxLength={12} value={serial} onChange={(event) => setSerial(event.target.value)} />}
              </div>
            )}
          </section>
          <section className={styles.card}>
            <h2>Antena e gravação RF</h2>
            <p className={styles.muted}>A potência da antena, a gravação e a verificação da tag são configuradas no equipamento RFID.</p>
          </section>
        </div>
        <section className={styles.card}>
          <div className={styles.row}><h2>Memória EPC (96 bits)</h2><span className={styles.tag}>EPC Class 1 Gen2</span></div>
          <div className={styles.inlay} aria-hidden="true"><span /><strong>EPC 96b</strong><span /></div>
          <div><small>Hexadecimal codificado</small><output className={styles.output}>{result?.hex.match(/.{4}/g)?.join(' ') ?? 'Preencha os campos do EPC.'}</output></div>
          {result?.uri && <div><small>URI EPC</small><output className={styles.output}>{result.uri}</output></div>}
        </section>
      </div>
    </>
  );
}
