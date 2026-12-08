import { useRef, useState, type DragEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Dialog } from 'radix-ui';
import { X } from 'lucide-react';
import type { CustomTemplateDefinition, Template } from '../types/template';
import { useTemplateImport } from '../hooks/useTemplateImport';
import { DURATION, EASE_OUT } from '../styles/motionTokens';
import { HomeDashboard } from './HomeDashboard';
import { LabelMiniature } from './LabelMiniature';
import { workspacePaths, type WorkspacePage } from '../router/workspacePages';
import plusIcon from '../assets/home/plus.svg';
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
  const reduceMotion = useReducedMotion();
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
        <div className={styles.gradient} aria-hidden="true" />
        <div className={styles.hero}>
          <header className={styles.header}>
            <h1>O que vamos imprimir hoje?</h1>
          </header>

          <div className={styles.actions}>
            <button type="button" className={styles.create} onClick={onCreateTemplate}>
              <img src={plusIcon} width={21} height={21} alt="" />
              Criar etiqueta
            </button>

            <button type="button" className={styles.useTemplate} onClick={(event) => openCatalog(event.currentTarget)}>
              <img src={templateIcon} width={21} height={21} alt="" />
              Usar um modelo
            </button>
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
                {recentTemplates.map((template) => {
                  const displayName = template.name.trim() || 'Etiqueta sem título';
                  return (
                    <li key={template.id}>
                      <button type="button" className={styles.recentCard} title={displayName} onClick={() => onSelectTemplate(template.id)}>
                        <span className={styles.recentThumb} aria-hidden="true"><LabelMiniature template={template} /></span>
                        <span className={styles.recentMeta}>
                          <strong>{displayName}</strong>
                          <small>{template.dimensions.widthMm} × {template.dimensions.heightMm} mm</small>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className={styles.recentEmpty}>As etiquetas que você criar ou importar vão aparecer aqui.</p>
            )}
          </section>
          <a href={workspacePaths.queue} className={styles.reprint} onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
            event.preventDefault();
            onNavigate('queue');
          }}>Reimprimir etiqueta <span aria-hidden="true">→</span></a>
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

      <AnimatePresence>
        {isDraggingFile && (
          <motion.div
            key="drop-overlay"
            className={styles.dropOverlay}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1, transition: { duration: DURATION.snappy, ease: EASE_OUT } }}
            exit={
              reduceMotion
                ? { opacity: 0, transition: { duration: DURATION.instant, ease: EASE_OUT } }
                : { opacity: 0, scale: 0.98, transition: { duration: DURATION.instant, ease: EASE_OUT } }
            }
          >
            <p>Solte seu arquivo de modelo aqui</p>
          </motion.div>
        )}
      </AnimatePresence>

      <Dialog.Root open={catalogOpen} onOpenChange={setCatalogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fp-dialog-overlay" />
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
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
