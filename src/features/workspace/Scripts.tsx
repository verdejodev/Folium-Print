import { useState } from 'react';
import { modulo10 } from './identifiers';
import { createSafeId } from '../../domain/template/templateFactory';
import { Field, PageHeader } from './WorkspaceUi';
import styles from './Workspace.module.css';

export interface WorkspaceScript {
  id: string;
  name: string;
  code: string;
}

export function Scripts({ scripts, onChange }: { scripts: WorkspaceScript[]; onChange: (scripts: WorkspaceScript[]) => void }) {
  const [selected, setSelected] = useState(scripts[0]?.id ?? '');
  const [testBase, setTestBase] = useState('');
  const [output, setOutput] = useState('');
  const [copied, setCopied] = useState(false);
  const script = scripts.find((item) => item.id === selected) ?? scripts[0];

  function addScript() {
    const id = createSafeId('script');
    onChange([...scripts, { id, name: 'novo-rascunho.js', code: '' }]);
    setSelected(id);
  }

  function updateScript(patch: Partial<WorkspaceScript>) {
    if (!script) return;
    onChange(scripts.map((item) => (item.id === script.id ? { ...item, ...patch } : item)));
  }

  function removeSelectedScript() {
    if (!script) return;
    const remaining = scripts.filter((item) => item.id !== script.id);
    onChange(remaining);
    setSelected(remaining[0]?.id ?? '');
  }

  function copyOutput() {
    if (!output || !navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(output).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }, () => {});
  }

  return (
    <>
      <PageHeader title="Rascunhos e Utilitário SSCC" description="Salve anotações de script localmente no dispositivo e calcule o dígito verificador SSCC.">
        <button type="button" className={styles.primary} onClick={addScript}>+ Novo rascunho</button>
      </PageHeader>
      <div className={styles.scriptsLayout}>
        <aside className={styles.card} aria-label="Rascunhos salvos">
          <h2>Rascunhos ({scripts.length})</h2>
          <div className={styles.tabs} role="tablist" aria-label="Selecionar rascunho" aria-orientation="vertical">
            {scripts.map((item) => (
              <button
                type="button"
                role="tab"
                key={item.id}
                aria-selected={script?.id === item.id}
                onClick={() => setSelected(item.id)}
              >
                {item.name || 'Sem nome'}
              </button>
            ))}
          </div>
          {!scripts.length && <small>Nenhum rascunho salvo localmente.</small>}
        </aside>
        <div className={styles.stack}>
          <section className={styles.codeCard} aria-label="Editor de rascunho">
            <header className={styles.row}>
              {script ? (
                <>
                  <input
                    aria-label="Nome do rascunho"
                    value={script.name}
                    onChange={(event) => updateScript({ name: event.target.value })}
                  />
                  <button type="button" className={styles.button} onClick={removeSelectedScript}>
                    Excluir
                  </button>
                </>
              ) : (
                <span>Editor de rascunho</span>
              )}
            </header>
            <textarea
              aria-label="Conteúdo do rascunho"
              spellCheck={false}
              value={script?.code ?? ''}
              disabled={!script}
              placeholder={script ? '// Anote suas fórmulas ou regras aqui' : 'Crie um rascunho para começar.'}
              onChange={(event) => updateScript({ code: event.target.value })}
            />
          </section>
          <section className={styles.card}>
            <h2>Dígito verificador SSCC</h2>
            <p className={styles.muted}>Informe os 17 primeiros dígitos para calcular o verificador Módulo 10 integrado ao Folium Print.</p>
            <form className={styles.actions} onSubmit={(event) => {
              event.preventDefault();
              setCopied(false);
              setOutput(/^\d{17}$/.test(testBase) ? `(00)${testBase}${modulo10(testBase)}` : 'Informe os 17 dígitos numéricos antes do verificador.');
            }}>
              <Field label="Base SSCC (17 dígitos)" value={testBase} inputMode="numeric" maxLength={17} onChange={(event) => setTestBase(event.target.value)} />
              <button type="submit">Calcular dígito SSCC</button>
              {output && /^\(00\)/.test(output) && (
                <button type="button" onClick={copyOutput}>{copied ? 'Copiado!' : 'Copiar'}</button>
              )}
            </form>
            {output && <output className={styles.output}>{output}</output>}
          </section>
        </div>
      </div>
    </>
  );
}
