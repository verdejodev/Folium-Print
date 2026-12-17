import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { DURATION, EASE_OUT } from '../../styles/motionTokens';
import { DropdownMenu } from 'radix-ui';
import {
  Barcode,
  Calendar,
  Ellipsis,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Lock,
  QrCode,
  SlidersHorizontal,
  Type,
  X,
} from 'lucide-react';
import type { Template } from '../../types/template';
import { MobileSheet } from '../../components/ui/MobileSheet';
import menuStyles from '../../components/StudioFloatingDock.module.css';
import styles from './Workspace.module.css';

function useIsMobileSheet(): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 767px)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isMobile;
}

export type EditorPanel = 'layers' | 'properties';

const DYNAMIC_TOKENS = [
  { token: '{copia}', desc: 'Número da cópia atual' },
  { token: '{total}', desc: 'Total de cópias/etiquetas' },
  { token: '{volume}', desc: 'Sinônimo para {copia}' },
  { token: '{volumes}', desc: 'Sinônimo para {total}' },
];

function renderLayerTypeIcon(type: string) {
  switch (type) {
    case 'barcode':
      return <Barcode size={14} aria-hidden="true" />;
    case 'qrcode':
      return <QrCode size={14} aria-hidden="true" />;
    case 'date':
      return <Calendar size={14} aria-hidden="true" />;
    case 'svg':
      return <ImageIcon size={14} aria-hidden="true" />;
    case 'textarea':
      return <FileText size={14} aria-hidden="true" />;
    default:
      return <Type size={14} aria-hidden="true" />;
  }
}

interface EditorDeEtiquetasProps {
  template: Template | null;
  selectedFieldKey: string | null;
  mode: 'print' | 'design';
  openPanels: EditorPanel[];
  animatedPanel: EditorPanel | null;
  isFocusMode: boolean;
  saveFailed: boolean;
  onMode: (mode: 'print' | 'design') => void;
  onField: (key: string) => void;
  onTogglePanel: (panel: EditorPanel, pointer?: boolean) => void;
  onOpenModels: () => void;
  onSave: () => void;
  onRecover: () => void;
  onPreparePrint: () => void;
  onCloseTemplate: () => void;
  onToggleFocus: () => void;
  onOpenShortcuts: () => void;
  tools: ReactNode;
  inspector: ReactNode;
  children: ReactNode;
}

export function EditorDeEtiquetas({
  template, selectedFieldKey, mode, openPanels, animatedPanel, isFocusMode, saveFailed,
  onMode, onField, onTogglePanel, onOpenModels, onSave, onRecover, onPreparePrint, onCloseTemplate,
  onToggleFocus, onOpenShortcuts, tools, inspector, children,
}: EditorDeEtiquetasProps) {
  const showLayers = openPanels.includes('layers');
  const showProperties = openPanels.includes('properties');
  const activePanel = openPanels[openPanels.length - 1];
  const isMobileSheet = useIsMobileSheet();

  const layersContent = template ? (
    <>
      <ul>
        {template.fields.map((field) => (
          <li key={field.key}>
            <button
              type="button"
              className={styles.layerBtn}
              data-editor-field-key={field.key}
              aria-pressed={selectedFieldKey === field.key}
              onClick={() => { onMode('design'); onField(field.key); }}
            >
              <span className={styles.layerName}>
                {renderLayerTypeIcon(field.type)}
                <span>{field.label || field.key}</span>
              </span>
              {field.locked && <Lock size={12} aria-label="Bloqueado" />}
            </button>
          </li>
        ))}
      </ul>
      <details className={styles.variables}>
        <summary>Tokens de numeração</summary>
        <p className={styles.muted} style={{ marginBlock: '6px', fontSize: '12px' }}>
          Use estes marcadores dentro de textos para numerar cópias ou volumes:
        </p>
        <ul>
          {DYNAMIC_TOKENS.map(({ token, desc }) => (
            <li key={token}>
              <code className={styles.variable}>{token}</code>
              <small className={styles.muted}> — {desc}</small>
            </li>
          ))}
        </ul>
      </details>
    </>
  ) : <p className={styles.muted}>Abra ou crie uma etiqueta para editar suas camadas.</p>;

  function toggleFromButton(panel: EditorPanel, event: MouseEvent<HTMLButtonElement>) {
    onTogglePanel(panel, event.detail > 0);
  }

  return (
    <div className={styles.editor} onKeyDown={(event) => {
      if (event.defaultPrevented || event.key !== 'Escape' || !activePanel || window.innerWidth >= 1200) return;
      if (event.target instanceof Element && event.target.closest('[role=menu]')) return;
      event.preventDefault();
      onTogglePanel(activePanel);
    }}>
      <header className={styles.editorToolbar}>
        <div className={styles.editorDetails}>
          <h1 title={template?.name?.trim() || 'Editor de etiquetas'}>{template?.name?.trim() || 'Editor de etiquetas'}</h1>
          {template && <>
            <span className={styles.dimensions}>{template.dimensions.widthMm} × {template.dimensions.heightMm} mm</span>
            <span className={styles.saveStatus} role="status">{saveFailed ? 'Alterações pendentes' : 'Salvo automaticamente'}</span>
          </>}
        </div>
        <div className={styles.actions}>
          {saveFailed && <>
            {template && <button type="button" onClick={onSave}>Tentar salvar</button>}
            <button type="button" onClick={onRecover}>Baixar dados armazenados</button>
          </>}
          {template && (
            <div className={styles.modeSwitch} role="group" aria-label="Modo de edição">
              {(['design', 'print'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={mode === option}
                  onClick={() => onMode(option)}
                >
                  {mode === option && (
                    <motion.span
                      aria-hidden="true"
                      className={styles.modeIndicator}
                      layoutId="editor-mode"
                      transition={{ duration: DURATION.snappy, ease: EASE_OUT }}
                    />
                  )}
                  {option === 'design' ? 'Design' : 'Preencher dados'}
                </button>
              ))}
            </div>
          )}
          <button type="button" className={styles.modelsBtn} onClick={onOpenModels}>
            <FolderOpen size={14} aria-hidden="true" /> Modelos
          </button>
          <button type="button" className={styles.primary} disabled={!template} onClick={onPreparePrint}>Preparar impressão</button>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger className={styles.iconAction} aria-label="Mais ações" title="Mais ações">
              <Ellipsis size={18} aria-hidden="true" />
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content className={menuStyles.menu} align="end" sideOffset={6}>
                <DropdownMenu.Item className={menuStyles.menuItem} disabled={!template}
                  onSelect={() => onMode(mode === 'design' ? 'print' : 'design')}>
                  {mode === 'design' ? 'Alternar para Preencher dados' : 'Alternar para Design'}
                </DropdownMenu.Item>
                <DropdownMenu.Item className={menuStyles.menuItem} onSelect={onToggleFocus}>
                  {isFocusMode ? 'Sair do modo foco' : 'Ativar modo foco'}
                </DropdownMenu.Item>
                <DropdownMenu.Item className={menuStyles.menuItem} disabled={!template} onSelect={onSave}>Salvar agora</DropdownMenu.Item>
                <DropdownMenu.Item className={menuStyles.menuItem} onSelect={onOpenShortcuts}>Atalhos</DropdownMenu.Item>
                <DropdownMenu.Item className={menuStyles.menuItem} disabled={!template} onSelect={onCloseTemplate}>Fechar modelo</DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
        <div className={styles.editorCommands}>
          {tools}
          <div className={styles.actions} role="group" aria-label="Painéis do editor">
            <button id="editor-layers-trigger" type="button" aria-expanded={showLayers}
              aria-controls={showLayers ? 'editor-layers-panel' : undefined} onClick={(event) => toggleFromButton('layers', event)}>
              <Layers size={15} aria-hidden="true" /> Camadas
            </button>
            <button id="editor-properties-trigger" type="button" aria-expanded={showProperties}
              aria-controls={showProperties ? 'editor-properties-panel' : undefined} onClick={(event) => toggleFromButton('properties', event)}>
              <SlidersHorizontal size={15} aria-hidden="true" /> Propriedades
            </button>
          </div>
        </div>
      </header>
      <div className={styles.editorLayout}>
        {!isMobileSheet && (showLayers || showProperties) && (
          <div
            className={styles.editorBackdrop}
            aria-hidden="true"
            onClick={() => {
              if (showLayers) onTogglePanel('layers');
              if (showProperties) onTogglePanel('properties');
            }}
          />
        )}
        {isMobileSheet ? (
          <MobileSheet
            open={showLayers}
            onClose={() => onTogglePanel('layers')}
            title="Camadas da etiqueta"
            id="editor-layers-panel"
          >
            <div className={styles.layers}>{layersContent}</div>
          </MobileSheet>
        ) : (
          showLayers && (
            <aside id="editor-layers-panel" tabIndex={-1} aria-label="Camadas da etiqueta"
              className={`${styles.editorPanel} ${styles.layers}`} data-animate={animatedPanel === 'layers'}>
              <div className={styles.panelHeading}>
                <h2>Camadas da etiqueta</h2>
                <button type="button" aria-label="Fechar camadas" onClick={() => onTogglePanel('layers')}><X size={16} aria-hidden="true" /></button>
              </div>
              {layersContent}
            </aside>
          )
        )}
        {children}
        {isMobileSheet ? (
          <MobileSheet
            open={showProperties}
            onClose={() => onTogglePanel('properties')}
            title="Propriedades"
            id="editor-properties-panel"
          >
            {inspector}
          </MobileSheet>
        ) : (
          showProperties && (
            <section id="editor-properties-panel" tabIndex={-1} aria-label="Propriedades"
              className={`${styles.editorPanel} ${styles.properties}`} data-animate={animatedPanel === 'properties'}>
              <div className={styles.panelHeading}>
                <h2>Propriedades</h2>
                <button type="button" aria-label="Fechar propriedades" onClick={() => onTogglePanel('properties')}><X size={16} aria-hidden="true" /></button>
              </div>
              {inspector}
            </section>
          )
        )}
      </div>
    </div>
  );
}
