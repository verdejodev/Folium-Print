import { useMemo, useRef, useState, type DragEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Copy, FileSpreadsheet, FolderOpen, Plus, Printer, Search, Trash2, Upload } from 'lucide-react';
import type { CalibrationOffset, CustomTemplateDefinition, Template } from '../types/template';
import type { PrintJob } from '../features/workspace/printJobs';
import { useTemplateImport } from '../hooks/useTemplateImport';
import { DURATION, EASE_OUT } from '../styles/motionTokens';
import { LabelMiniature } from './LabelMiniature';
import type { WorkspacePage } from '../router/workspacePages';
import sampleLabel from '../assets/home/roll.webp';
import styles from './HomeV2.module.css';

type MediaFilter = 'all' | 'thermal' | 'a4';

interface HomeV2Props {
  currentTemplate: Template | null;
  customTemplates: Template[];
  templates: Template[];
  printerName?: string;
  lastPrintJob?: PrintJob | null;
  calibration?: CalibrationOffset;
  onSelectTemplate: (id: string) => void;
  onNavigate: (page: WorkspacePage) => void;
  onCreateTemplate: () => void;
  onImportTemplate: (definition: CustomTemplateDefinition) => void;
  onDeleteCustomTemplate: (id: string) => void;
  onDuplicateTemplate: (template: Template) => void;
  showToast: (message: string) => void;
}

function formatOffsetLabel(calibration?: CalibrationOffset): string {
  if (!calibration) return 'Calibração padrão';
  const x = calibration.offsetX.toFixed(1);
  const y = calibration.offsetY.toFixed(1);
  return `ΔX ${calibration.offsetX > 0 ? `+${x}` : x} · ΔY ${calibration.offsetY > 0 ? `+${y}` : y} mm`;
}

export function HomeV2({
  currentTemplate,
  customTemplates,
  templates,
  printerName = '',
  lastPrintJob = null,
  calibration,
  onSelectTemplate,
  onNavigate,
  onCreateTemplate,
  onImportTemplate,
  onDeleteCustomTemplate,
  onDuplicateTemplate,
  showToast,
}: HomeV2Props) {
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState('');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const processFile = useTemplateImport({ onImportSuccess: onImportTemplate, showToast });

  const allModels = templates.length ? templates : customTemplates;

  const filteredModels = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return allModels.filter((template) => {
      if (mediaFilter === 'thermal' && template.category !== 'thermal') return false;
      if (mediaFilter === 'a4' && template.category !== 'a4-sheet') return false;
      if (!normalized) return true;
      return template.name.toLowerCase().includes(normalized);
    });
  }, [allModels, mediaFilter, query]);

  const countText =
    allModels.length === 0
      ? 'Nenhum modelo salvo'
      : allModels.length === 1
        ? '1 modelo salvo'
        : `${allModels.length} modelos salvos`;

  const lastJobLabel = lastPrintJob
    ? `${lastPrintJob.template.name || 'Etiqueta'} (${lastPrintJob.quantity} ${lastPrintJob.quantity === 1 ? 'cópia' : 'cópias'})`
    : 'Abrir fila de impressão →';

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
        <header className={styles.topBar}>
          <div className={styles.topMeta}>
            <h1>Meus modelos<span aria-hidden="true">.</span></h1>
            <span className={styles.topCount}>{countText}</span>
          </div>
          {allModels.length > 0 && (
            <div className={styles.topActions}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => fileInput.current?.click()}
              >
                <Upload size={15} aria-hidden="true" />
                Importar arquivo
              </button>
              <button type="button" className={styles.btnPrimary} onClick={onCreateTemplate}>
                <Plus size={15} aria-hidden="true" />
                Nova etiqueta
              </button>
            </div>
          )}
        </header>

        <section className={styles.gallerySection} aria-labelledby="home-gallery-title">
          <h2 id="home-gallery-title" className="sr-only">Modelos de etiquetas</h2>

          {allModels.length > 0 ? (
            <>
              <div className={styles.filterBar}>
                <div className={styles.searchWrap}>
                  <Search size={15} className={styles.searchIcon} aria-hidden="true" />
                  <input
                    type="search"
                    className={styles.searchInput}
                    aria-label="Buscar modelo por nome"
                    placeholder="Buscar modelo por nome…"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>
                <div className={styles.mediaFilters} role="group" aria-label="Filtrar por mídia">
                  {([
                    ['all', 'Todos'],
                    ['thermal', 'Térmica'],
                    ['a4', 'A4'],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={styles.filterBtn}
                      aria-pressed={mediaFilter === key}
                      onClick={() => setMediaFilter(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredModels.length > 0 ? (
                <ul className={styles.galleryGrid}>
                  {filteredModels.map((template) => {
                    const displayName = template.name.trim() || 'Etiqueta sem título';
                    const isActive = currentTemplate?.id === template.id;
                    const fieldsLabel = template.fields.length === 1 ? '1 campo' : `${template.fields.length} campos`;
                    const mediaTag = template.grid || template.category === 'a4-sheet' ? 'A4' : 'Térmica';

                    return (
                      <li key={template.id} className={`${styles.tile} ${isActive ? styles.tileActive : ''}`}>
                        <button
                          type="button"
                          className={`${styles.tileStage} studio-canvas-bg`}
                          aria-label={`Abrir modelo ${displayName}`}
                          onClick={() => onSelectTemplate(template.id)}
                        >
                          <span className={styles.tileMediaTag}>{mediaTag}</span>
                          <LabelMiniature template={template} variant="gallery" />
                        </button>

                        <div className={styles.tileFooter}>
                          <div className={styles.tileMeta}>
                            <strong title={displayName}>{displayName}</strong>
                            <span>
                              {template.dimensions.widthMm} × {template.dimensions.heightMm} mm · {fieldsLabel}
                            </span>
                          </div>

                          <div className={styles.tileActions}>
                            <button
                              type="button"
                              className={styles.tileActionBtn}
                              onClick={() => onSelectTemplate(template.id)}
                            >
                              <FolderOpen size={13} aria-hidden="true" />
                              Abrir
                            </button>
                            <button
                              type="button"
                              className={styles.tileActionBtn}
                              onClick={() => onDuplicateTemplate(template)}
                            >
                              <Copy size={13} aria-hidden="true" />
                              Duplicar
                            </button>
                            {template.isCustom && (
                              <button
                                type="button"
                                className={`${styles.tileActionBtn} ${styles.tileDelete}`}
                                aria-label={`Excluir ${displayName}`}
                                onClick={() => onDeleteCustomTemplate(template.id)}
                              >
                                <Trash2 size={13} aria-hidden="true" />
                                Excluir
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className={styles.emptyState}>
                  <p>Nenhum modelo encontrado para os filtros atuais.</p>
                  <button
                    type="button"
                    className={styles.btnSecondary}
                    onClick={() => {
                      setQuery('');
                      setMediaFilter('all');
                    }}
                  >
                    Limpar filtros
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className={styles.welcome}>
              <div className={styles.welcomeCopy}>
                <h3>Crie sua primeira etiqueta<span aria-hidden="true">.</span></h3>
                <p>Comece com uma etiqueta térmica ou arraste um arquivo .folium, .json, .svg ou .html para cá.</p>
                <div className={styles.emptyActions}>
                  <button type="button" className={styles.btnPrimary} onClick={onCreateTemplate}>
                    + Criar primeira etiqueta
                  </button>
                  <button type="button" className={styles.btnSecondary} onClick={() => fileInput.current?.click()}>
                    <Upload size={15} aria-hidden="true" />
                    Importar arquivo
                  </button>
                </div>
              </div>
              <div className={styles.proof} aria-hidden="true">
                <img src={sampleLabel} width="1774" height="887" alt="" />
              </div>
            </div>
          )}
        </section>

        <nav className={styles.quickStrip} aria-label="Atalhos operacionais">
          <button type="button" className={styles.quickItem} onClick={() => onNavigate('queue')}>
            <span className={styles.quickLabel}>Fila / Reimprimir</span>
            <span className={styles.quickValue}>{lastJobLabel}</span>
          </button>

          <button type="button" className={styles.quickItem} onClick={() => onNavigate('data')}>
            <span className={styles.quickLabel}>
              <FileSpreadsheet size={13} aria-hidden="true" />
              Lote via CSV
            </span>
            <span className={styles.quickValue}>Importar planilha local →</span>
          </button>

          <button type="button" className={styles.quickItem} onClick={() => onNavigate('printers')}>
            <span className={styles.quickLabel}>
              <Printer size={13} aria-hidden="true" />
              Impressora e calibração
            </span>
            <span className={styles.quickValueMono}>
              {printerName.trim() || 'Definir impressora'} · {formatOffsetLabel(calibration)}
            </span>
          </button>
        </nav>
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
    </div>
  );
}
