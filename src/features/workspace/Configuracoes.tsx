import { useState } from 'react';
import { PageHeader } from './WorkspaceUi';
import styles from './Workspace.module.css';

const topics = ['Geral e Unidades', 'Dados locais e backup', 'Impressão e Drivers', 'Rede e API Local', 'Sobre e Licença'];

export function Configuracoes({ onPrivacy, onPrinters, onShortcuts }: {
  onPrivacy: () => void;
  onPrinters: () => void;
  onShortcuts: () => void;
}) {
  const [activeTab, setActiveTab] = useState(0);
  const panels = [
    <>
      <h2>Preferências gerais e unidades de medida</h2>
      <dl className={styles.fields}>
        <div><dt className={styles.muted}>Idioma da interface</dt><dd>Português (Brasil)</dd></div>
        <div><dt className={styles.muted}>Unidade de medida</dt><dd>Milímetros (mm)</dd></div>
        <div><dt className={styles.muted}>Aparência</dt><dd>Claro</dd></div>
      </dl>
      <button type="button" className={styles.link} onClick={onShortcuts}>Ver atalhos de teclado</button>
    </>,
    <><h2>Dados locais e backup</h2><p>Os modelos são salvos neste dispositivo. Exporte, importe ou revise os dados locais.</p><button type="button" className={styles.link} onClick={onPrivacy}>Gerenciar dados e backup</button></>,
    <><h2>Impressão e drivers</h2><p>Selecione o driver no diálogo do sistema e calibre o deslocamento em milímetros por modelo.</p><button type="button" className={styles.link} onClick={onPrinters}>Abrir impressoras</button></>,
    <><h2>Rede e API local</h2><p>O editor e a geração de etiquetas funcionam no próprio dispositivo.</p></>,
    <><h2>Folium Print</h2><p>Editor de etiquetas e impressão em milímetros.</p><p>Licença AGPL v3.</p></>,
  ];

  return (
    <>
      <PageHeader title="Configurações" description="Consulte as preferências do Folium Print e gerencie os dados locais." />
      <div className={styles.settingsLayout}>
        <nav className={`${styles.card} ${styles.tabs}`} role="tablist" aria-label="Seções de configurações" aria-orientation="vertical">
          {topics.map((topic, index) => (
            <button type="button" role="tab" key={topic}
              id={`settings-tab-${index}`}
              aria-controls="settings-panel"
              tabIndex={index === activeTab ? 0 : -1}
              onKeyDown={(event) => {
                const next = {
                  ArrowDown: (index + 1) % topics.length,
                  ArrowUp: (index + topics.length - 1) % topics.length,
                  Home: 0,
                  End: topics.length - 1,
                }[event.key];
                if (next === undefined) return;
                event.preventDefault();
                setActiveTab(next);
                document.getElementById(`settings-tab-${next}`)?.focus();
              }}
              aria-selected={index === activeTab} onClick={() => setActiveTab(index)}>
              {topic}
            </button>
          ))}
        </nav>
        <section className={styles.card} role="tabpanel" id="settings-panel" tabIndex={0} aria-labelledby={`settings-tab-${activeTab}`}>{panels[activeTab]}</section>
      </div>
    </>
  );
}
