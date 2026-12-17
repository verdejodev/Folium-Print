import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useWorkspaceTheme } from '../hooks/useWorkspaceTheme';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { Dialog, Tooltip } from 'radix-ui';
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
  ['queue', 'Fila de impressão', printQueueIcon],
] as const;

const tools = [
  ['scripts', 'Scripts', scriptsIcon],
  ['gs1', 'Assistente GS1-128', gs1Icon],
  ['rfid', 'Assistente RFID', rfidIcon],
] as const;

interface WorkspaceSidebarProps {
  page: WorkspacePage;
  printerName: string;
  focusMode?: boolean;
  onNavigate: (page: WorkspacePage) => void;
}

function getSidebarLayout() {
  if (window.innerWidth < 768) return 'mobile';
  if (window.innerWidth < 1200) return 'compact';
  return 'wide';
}

function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  if (dimension <= 0) return 0;
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

function projectMomentum(velocityPxPerSec: number, decelerationRate = 0.99) {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

export function WorkspaceSidebar({ page, printerName, onNavigate, focusMode = false }: WorkspaceSidebarProps) {
  const { dark, toggleTheme } = useWorkspaceTheme();
  const [layout, setLayout] = useState(getSidebarLayout);
  const [expandedOverride, setExpandedOverride] = useState<boolean | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const focusDestination = useRef(false);
  const drawerDrag = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    dragging: boolean;
  } | null>(null);
  const collapsed = focusMode || !(expandedOverride ?? (layout === 'wide' && page !== 'editor'));

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)');
    const wide = window.matchMedia('(min-width: 1200px)');
    function updateLayout() {
      const next = getSidebarLayout();
      setLayout(next);
      if (next !== 'mobile') setMobileOpen(false);
    }
    desktop.addEventListener('change', updateLayout);
    wide.addEventListener('change', updateLayout);
    return () => {
      desktop.removeEventListener('change', updateLayout);
      wide.removeEventListener('change', updateLayout);
    };
  }, []);

  function navigate(destination: WorkspacePage) {
    focusDestination.current = mobileOpen && destination !== page;
    setMobileOpen(false);
    onNavigate(destination);
  }

  function renderItem(destination: WorkspacePage, label: string, icon: string) {
    const button = (
      <button key={destination} type="button" className={styles.navItem} title={collapsed ? undefined : label}
        aria-current={page === destination ? 'page' : undefined} onClick={() => navigate(destination)}>
        <img src={icon} width={18} height={18} alt="" />
        <span className={styles.navLabel}>{label}</span>
      </button>
    );

    if (!collapsed || layout === 'mobile') return button;

    return (
      <Tooltip.Root key={destination}>
        <Tooltip.Trigger asChild>{button}</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content className="fp-tooltip" side="right" sideOffset={8}>
            {label}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    );
  }

  function handleDrawerPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
    if (drawerDrag.current) return;
    const now = performance.now();
    drawerDrag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: now,
      lastX: event.clientX,
      lastTime: now,
      velocity: 0,
      dragging: false,
    };
  }

  function handleDrawerPointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = drawerDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const drawer = event.currentTarget;

    if (!drag.dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        drawerDrag.current = null;
        return;
      }
      if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy)) return;
      drag.dragging = true;
      drawer.setPointerCapture?.(event.pointerId);
      drawer.style.transition = 'none';
    }

    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    drag.velocity = ((event.clientX - drag.lastX) / dt) * 1000;
    drag.lastX = event.clientX;
    drag.lastTime = now;

    const width = drawer.offsetWidth || 300;
    const offsetX = dx > 0 ? rubberband(dx, width) : dx;
    drawer.style.transform = `translateX(${offsetX}px)`;
  }

  function finishDrawerDrag(event: PointerEvent<HTMLDivElement>, cancelled: boolean) {
    const drag = drawerDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    drawerDrag.current = null;

    const drawer = event.currentTarget;
    if (drawer.hasPointerCapture?.(event.pointerId)) {
      drawer.releasePointerCapture(event.pointerId);
    }

    if (!drag.dragging) return;

    const dx = event.clientX - drag.startX;
    const width = drawer.offsetWidth || 300;
    const currentOffsetX = dx > 0 ? rubberband(dx, width) : dx;

    const elapsedMs = Math.max(1, performance.now() - drag.startTime);
    const avgVelocity = Math.abs(dx) / elapsedMs;
    const projectedX = currentOffsetX + projectMomentum(drag.velocity);
    drawer.style.transition = '';
    drawer.style.transform = '';
    if (!cancelled && (projectedX < -width * 0.35 || (dx < -16 && (avgVelocity > 0.11 || drag.velocity < -300)))) {
      setMobileOpen(false);
    }
  }

  const navigation = (
    <div className={styles.sidebarContent} id="workspace-navigation">
      <nav className={styles.navigation} aria-label="Espaço de trabalho">
        <p className={styles.sectionLabel}>Espaço de trabalho</p>
        {items.map(([destination, label, icon]) => renderItem(destination, label, icon))}
        <p className={styles.sectionLabel}>Ferramentas</p>
        {tools.map(([destination, label, icon]) => renderItem(destination, label, icon))}
      </nav>
      <div className={styles.sidebarBottom}>
        <button type="button" className={styles.printer} title={printerName.trim() || 'Definir impressora'}
          onClick={() => navigate('printers')}>
          <img className={styles.printerIcon} src={printersIcon} width={18} height={18} alt="" />
          <span className={styles.statusDot} data-configured={Boolean(printerName.trim())} aria-hidden="true" />
          <span className={styles.navLabel}>
            <strong>{printerName.trim() || 'Impressora'}</strong>
            <span>{printerName.trim() ? 'Configuração de impressão' : 'Definir impressora'}</span>
          </span>
        </button>
        <button type="button" className={styles.navItem} aria-label={dark ? 'Modo claro' : 'Modo escuro'}
          title={dark ? 'Ativar modo claro' : 'Ativar modo escuro'} onClick={toggleTheme}>
          {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          <span className={styles.navLabel}>{dark ? 'Modo claro' : 'Modo escuro'}</span>
        </button>
        {renderItem('settings', 'Configurações', settingsIcon)}
      </div>
    </div>
  );
  const brand = <img className={styles.logo} src={logo} width={116} height={42} alt="Folium Print" />;

  if (layout === 'mobile') {
    return (
      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <header className={styles.mobileHeader}>
          {brand}
          <Dialog.Trigger id="workspace-sidebar-toggle" className={styles.toggle} aria-label="Abrir navegação">
            <Menu size={22} aria-hidden="true" />
          </Dialog.Trigger>
        </header>
        <Dialog.Portal>
          <Dialog.Overlay className="fp-dialog-overlay" />
          <Dialog.Content className={styles.mobileDrawer} aria-describedby={undefined}
            onPointerDown={handleDrawerPointerDown}
            onPointerMove={handleDrawerPointerMove}
            onPointerUp={(event) => finishDrawerDrag(event, false)}
            onPointerCancel={(event) => finishDrawerDrag(event, true)}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              const target = focusDestination.current ? 'main-content' : 'workspace-sidebar-toggle';
              focusDestination.current = false;
              document.getElementById(target)?.focus({ preventScroll: true });
            }}>
            <Dialog.Title className="sr-only">Navegação do Folium Print</Dialog.Title>
            <div className={styles.brand}>
              {brand}
              <Dialog.Close className={styles.toggle} aria-label="Fechar navegação">
                <X size={22} aria-hidden="true" />
              </Dialog.Close>
            </div>
            {navigation}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    );
  }

  return (
    <aside className={styles.sidebar} data-collapsed={collapsed} aria-label="Navegação do Folium Print">
      <div className={styles.brand}>
        {brand}
        <button type="button" id="workspace-sidebar-toggle" className={styles.toggle}
          aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          aria-expanded={!collapsed} aria-controls="workspace-navigation"
          disabled={focusMode} onClick={() => setExpandedOverride(collapsed)}>
          <img src={collapseIcon} width={28} height={28} alt="" />
        </button>
      </div>
      {navigation}
    </aside>
  );
}
