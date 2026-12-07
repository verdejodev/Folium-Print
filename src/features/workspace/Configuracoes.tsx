import { useState } from 'react';
import { PageHeader } from './WorkspaceUi';
import styles from './Workspace.module.css';

const topics = ['Geral e Unidades', 'Armazenamento e Modelos', 'Impressão e Drivers', 'Rede e API Local', 'Backup e Segurança', 'Sobre e Licença'];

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
    <><h2>Armazenamento e modelos</h2><p>Os modelos personalizados são salvos automaticamente no armazenamento local do aplicativo.</p><button type="button" className={styles.link} onClick={onPrivacy}>Gerenciar dados locais</button></>,
    <><h2>Impressão e drivers</h2><p>Selecione o driver no diálogo do sistema e calibre o deslocamento em milímetros por modelo.</p><button type="button" className={styles.link} onClick={onPrinters}>Abrir impressoras</button></>,
    <><h2>Rede e API local</h2><p>O editor e a geração de etiquetas funcionam no próprio dispositivo.</p></>,
    <><h2>Backup e segurança</h2><p>Exporte, importe ou revise os dados salvos neste dispositivo.</p><button type="button" className={styles.link} onClick={onPrivacy}>Abrir privacidade e backup</button></>,
    <><h2>Folium Print</h2><p>Editor de etiquetas e impressão em milímetros.</p><p>Licença AGPL v3.</p></>,
  ];

  return (
    <>
      <PageHeader title="Configurações" description="Consulte as preferências do Folium Print e gerencie os dados locais." />
      <div className={styles.settingsLayout}>
        <nav className={`${styles.card} ${styles.tabs}`} aria-label="Seções de configurações">
          {topics.map((topic, index) => <button type="button" key={topic} aria-current={index === activeTab} onClick={() => setActiveTab(index)}>{topic}</button>)}
        </nav>
        <section className={styles.card} aria-label={topics[activeTab]}>{panels[activeTab]}</section>
      </div>
    </>
  );
}
