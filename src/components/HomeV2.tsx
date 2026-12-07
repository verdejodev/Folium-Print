import { useRef, useState, type DragEvent } from 'react';
import { Dialog } from 'radix-ui';
import { X } from 'lucide-react';
import '@fontsource-variable/inter-tight/wght.css';
import type { CustomTemplateDefinition, Template } from '../types/template';
import { useTemplateImport } from '../hooks/useTemplateImport';
import { HomeDashboard } from './HomeDashboard';
import GradientASCII from './GradientASCII/GradientASCII';
import type { WorkspacePage } from '../router/workspacePages';
import advancedIcon from '../assets/home/advanced-editor.svg';
import plusIcon from '../assets/home/plus.svg';
import reprintIcon from '../assets/home/reprint.svg';
import templateIcon from '../assets/home/template.svg';
import styles from './HomeV2.module.css';

interface HomeV2Props {
  currentTemplate: Template | null;
  customTemplates: Template[];
  templates: Template[];
  onSelectTemplate: (id: string) => void;
  onNavigate: (page: WorkspacePage) => void;
  onCreateTemplate: () => void;
  onImportTemplate: (definition: CustomTemplateDefinition) => void;
  onDeleteCustomTemplate: (id: string) => void;
  onDuplicateTemplate: (template: Template) => void;
  showToast: (message: string) => void;
}

export function HomeV2({
  currentTemplate,
  customTemplates,
  templates,
  onSelectTemplate,
  onNavigate,
  onCreateTemplate,
  onImportTemplate,
  onDeleteCustomTemplate,
  onDuplicateTemplate,
  showToast,
}: HomeV2Props) {
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const catalogTrigger = useRef<HTMLButtonElement | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const processFile = useTemplateImport({ onImportSuccess: onImportTemplate, showToast });

  const recentTemplates = customTemplates.slice(-3).reverse();

  function openCatalog(trigger: HTMLButtonElement) {
    catalogTrigger.current = trigger;
    setCatalogOpen(true);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    setIsDraggingFile(true);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDraggingFile(false);
    const file = event.dataTransfer.files[0];
    if (file) void processFile(file);
  }

  return (
    <div
      className={styles.homeContent}
      onDragOver={handleDragOver}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDraggingFile(false);
      }}
      onDrop={handleDrop}
    >
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <div className={styles.gradient} aria-hidden="true">
          <GradientASCII
            colors={['#f5f5f5', '#e83715']}
            shape="rise"
            characters=" =+xX0S8#@"
            cellSize={22}
            density={0}
            glyphOpacity={0}
            glow={0}
            softness={1}
            scale={0.7}
            grain={0}
            speed={0.35}
            mouseInteraction={false}
            scrambleRadius={0.2}
            clickEffect="none"
            intro={false}
            dpr={1}
            lightMode
          />
        </div>
        <div className={styles.hero}>
          <header className={styles.header}>
            <h1>O que vamos imprimir hoje?</h1>
            <p>Inicie uma nova etiqueta ou escolha um atalho de produção abaixo.</p>
          </header>

          <div className={styles.actions}>
            <button type="button" className={styles.create} onClick={onCreateTemplate}>
              <img src={plusIcon} width={21} height={21} alt="" />
              Criar Etiqueta
            </button>

            <div className={styles.shortcuts}>
              <button type="button" className={styles.shortcut} onClick={(event) => openCatalog(event.currentTarget)}>
                <img src={templateIcon} width={32} height={32} alt="" />
                <span><strong>Usar um modelo</strong><small>Escolha entre seus modelos de etiquetas</small></span>
                <span className={styles.arrow} aria-hidden="true">→</span>
              </button>
              <button type="button" className={styles.shortcut} onClick={onCreateTemplate}>
                <img src={advancedIcon} width={32} height={32} alt="" />
                <span><strong>Abrir editor avançado</strong><small>Crie uma etiqueta do zero com controle total</small></span>
                <span className={styles.arrow} aria-hidden="true">→</span>
              </button>
              <button type="button" className={styles.shortcut} onClick={() => onNavigate('queue')}>
                <img src={reprintIcon} width={32} height={32} alt="" />
                <span><strong>Reimprimir etiqueta</strong><small>Acesse seu histórico de impressão</small></span>
                <span className={styles.arrow} aria-hidden="true">→</span>
              </button>
            </div>
          </div>

          <section className={styles.recent} aria-labelledby="recent-labels-title">
            <div className={styles.recentHeader}>
              <h2 id="recent-labels-title">Etiquetas recentes</h2>
              <button type="button" className={styles.recentLink} onClick={(event) => openCatalog(event.currentTarget)}>
                Ver todas <span aria-hidden="true">→</span>
              </button>
            </div>
            {recentTemplates.length ? (
              <ul className={styles.recentGrid}>
                {recentTemplates.map((template) => (
                  <li key={template.id}>
                    <button type="button" className={styles.recentCard} onClick={() => onSelectTemplate(template.id)}>
                      <strong>{template.name}</strong>
                      <small>{template.dimensions.widthMm} × {template.dimensions.heightMm} mm</small>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.recentEmpty}>As etiquetas que você criar ou importar vão aparecer aqui.</p>
            )}
          </section>
        </div>
      </main>

      <input
        ref={fileInput}
        type="file"
        accept=".folium,.json,.svg,.html,.htm"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void processFile(file);
        }}
      />

      {isDraggingFile && (
        <div className={styles.dropOverlay}>
          <p>Solte seu arquivo de modelo aqui</p>
        </div>
      )}

      <Dialog.Root open={catalogOpen} onOpenChange={setCatalogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fp-dialog-overlay" />
          <div className="fp-dialog-positioner">
            <Dialog.Content
              className={`fp-dialog-content ${styles.catalog}`}
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                catalogTrigger.current?.focus();
              }}
            >
              <div className={styles.catalogHeader}>
                <Dialog.Title>Modelos de etiquetas</Dialog.Title>
                <Dialog.Close className={styles.toggle} aria-label="Fechar modelos">
                  <X size={20} aria-hidden="true" />
                </Dialog.Close>
              </div>
              <Dialog.Description className={styles.catalogDescription}>
                {templates.length > 0
                  ? 'Escolha um modelo para abrir no editor.'
                  : 'Nenhum modelo salvo. Crie uma etiqueta ou importe um arquivo de modelo.'}
              </Dialog.Description>
              <HomeDashboard
                currentTemplate={currentTemplate}
                templates={templates}
                onCreateTemplate={onCreateTemplate}
                onSelectTemplate={(id) => {
                  setCatalogOpen(false);
                  onSelectTemplate(id);
                }}
                onImportFile={() => fileInput.current?.click()}
                onDeleteCustomTemplate={onDeleteCustomTemplate}
                onDuplicateTemplate={onDuplicateTemplate}
              />
            </Dialog.Content>
          </div>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
