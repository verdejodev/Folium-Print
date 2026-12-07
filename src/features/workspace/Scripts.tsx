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
  const script = scripts.find((item) => item.id === selected);

  function addScript() {
    const id = createSafeId('script');
    onChange([...scripts, { id, name: 'novo-script.js', code: '' }]);
    setSelected(id);
  }

  function updateScript(patch: Partial<WorkspaceScript>) {
    onChange(scripts.map((item) => item.id === selected ? { ...item, ...patch } : item));
  }

  return (
    <>
      <PageHeader title="Scripts e Automação" description="Edite rascunhos locais e teste o cálculo de dígito verificador SSCC.">
        <button type="button" className={styles.primary} onClick={addScript}>+ Novo script</button>
      </PageHeader>
      <div className={styles.scriptsLayout}>
        <aside className={styles.card} aria-label="Scripts do projeto">
          <h2>Scripts do projeto ({scripts.length})</h2>
          <div className={styles.tabs}>
            {scripts.map((item) => <button type="button" key={item.id} aria-current={selected === item.id} onClick={() => setSelected(item.id)}>{item.name || 'Sem nome'}</button>)}
          </div>
          {!scripts.length && <small>Nenhum rascunho nesta sessão.</small>}
        </aside>
        <div className={styles.stack}>
          <section className={styles.codeCard} aria-label="Editor de código">
            <header>
              {script ? <input aria-label="Nome do script" value={script.name}
                onChange={(event) => updateScript({ name: event.target.value })} /> : 'Editor de código'}
            </header>
            <textarea aria-label="Código do script" spellCheck={false} value={script?.code ?? ''} disabled={!script}
              placeholder={script ? '// Escreva seu script' : 'Crie um script para começar.'}
              onChange={(event) => updateScript({ code: event.target.value })} />
          </section>
          <section className={styles.card}>
            <h2>Console de saída</h2>
            <p className={styles.muted}>O teste usa o cálculo SSCC integrado. Os rascunhos de código não são executados pelo aplicativo.</p>
            <form className={styles.actions} onSubmit={(event) => {
              event.preventDefault();
              setOutput(/^\d{17}$/.test(testBase) ? `(00)${testBase}${modulo10(testBase)}` : 'Informe os 17 dígitos antes do verificador.');
            }}>
              <Field label="Base SSCC (17 dígitos)" value={testBase} inputMode="numeric" maxLength={17} onChange={(event) => setTestBase(event.target.value)} />
              <button type="submit">Executar teste</button>
            </form>
            {output && <output className={styles.output}>{output}</output>}
          </section>
        </div>
      </div>
    </>
  );
}
