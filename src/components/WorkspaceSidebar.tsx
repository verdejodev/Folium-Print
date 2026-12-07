import { useState } from 'react';
import type { WorkspacePage } from '../router/workspacePages';
import collapseIcon from '../assets/home/collapse.svg';
import dataIcon from '../assets/home/data.svg';
import editorIcon from '../assets/home/editor.svg';
import gs1Icon from '../assets/home/gs1.svg';
import homeIcon from '../assets/home/home.svg';
import logo from '../assets/home/logo.svg';
import printIcon from '../assets/home/print.svg';
import printQueueIcon from '../assets/home/print-queue.svg';
import printersIcon from '../assets/home/printers.svg';
import rfidIcon from '../assets/home/rfid.svg';
import scriptsIcon from '../assets/home/scripts.svg';
import settingsIcon from '../assets/home/settings.svg';
import styles from './HomeV2.module.css';

const items = [
  ['home', 'Início', homeIcon],
  ['editor', 'Editor de etiquetas', editorIcon],
  ['print', 'Imprimir', printIcon],
  ['data', 'Fonte de dados', dataIcon],
  ['printers', 'Impressoras', printersIcon],
  ['queue', 'Fila de Impressão', printQueueIcon],
  ['scripts', 'Scripts', scriptsIcon],
  ['gs1', 'Assistente GS1-128', gs1Icon],
  ['rfid', 'Assistente RFID', rfidIcon],
] as const;

interface WorkspaceSidebarProps {
  page: WorkspacePage;
  printerName: string;
  onNavigate: (page: WorkspacePage) => void;
}

export function WorkspaceSidebar({ page, printerName, onNavigate }: WorkspaceSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  function navigate(destination: WorkspacePage) {
    setMobileOpen(false);
    onNavigate(destination);
  }

  function renderItem(destination: WorkspacePage, label: string, icon: string) {
    return (
      <button key={destination} type="button" className={styles.navItem} title={label}
        aria-current={page === destination ? 'page' : undefined} onClick={() => navigate(destination)}>
        <img src={icon} alt="" />
        <span className={styles.navLabel}>{label}</span>
      </button>
    );
  }

  return (
    <aside className={styles.sidebar} data-collapsed={collapsed} data-mobile-open={mobileOpen} aria-label="Navegação do Folium Print">
      <div className={styles.brand}>
        <img className={styles.logo} src={logo} width={116} height={42} alt="Folium Print" />
        <button type="button" className={`${styles.toggle} ${styles.desktopToggle}`}
          aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          onClick={() => setCollapsed(!collapsed)}>
          <img src={collapseIcon} width={28} height={28} alt="" />
        </button>
        <button type="button" className={`${styles.toggle} ${styles.mobileToggle}`}
          aria-label={mobileOpen ? 'Fechar navegação' : 'Abrir navegação'}
          aria-expanded={mobileOpen} aria-controls="workspace-navigation"
          onClick={() => setMobileOpen(!mobileOpen)}>
          <img src={collapseIcon} width={28} height={28} alt="" />
        </button>
      </div>

      <div className={styles.sidebarContent} id="workspace-navigation">
        <nav className={styles.navigation} aria-label="Espaço de trabalho">
          <p className={styles.sectionLabel}>Espaço de trabalho</p>
          {items.map(([destination, label, icon]) => renderItem(destination, label, icon))}
        </nav>
        <div className={styles.sidebarBottom}>
          <button type="button" className={styles.printer} title={printerName.trim() || 'Definir impressora'}
            onClick={() => navigate('printers')}>
            <span className={styles.statusDot} aria-hidden="true" />
            <span className={styles.navLabel}>
              <strong>{printerName.trim() || 'Impressora'}</strong>
              <span>{printerName.trim() ? 'Configuração de impressão' : 'Definir impressora'}</span>
            </span>
          </button>
          {renderItem('settings', 'Configurações', settingsIcon)}
        </div>
      </div>
    </aside>
  );
}
