import React, { useState, useRef, useEffect, useCallback, Suspense, lazy } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Tooltip } from 'radix-ui';
import styles from './App.module.css';
import { getDefaultFormData } from './templates';
import { Template, TemplateFormData, CustomTemplateDefinition } from './types/template';
import { UnifiedToolbar } from './components/UnifiedToolbar';
import { ModelsSidebar } from './components/ModelsSidebar';
import { StudioCanvas } from './components/StudioCanvas';
import { InspectorPanel, InspectorTab } from './components/InspectorPanel';
import { HomeDashboard } from './components/HomeDashboard';
import { PrintableDocument } from './features/printing/PrintableDocument';
import { executePixelPerfectPrint } from './utils/printService';
import { exportTemplateAsFile, ExportFormat } from './utils/templateFileIO';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useTemplateCatalog } from './hooks/useTemplateCatalog';
import { usePrintSettings } from './hooks/usePrintSettings';
import { useTemplateDesigner } from './hooks/useTemplateDesigner';
import { useToast } from './hooks/useToast';
import { readStoredTemplates } from './utils/customTemplatesStorage';
import { triggerBlobDownload } from './infrastructure/web/webFileAdapter';
import { webSettingsStore } from './infrastructure/web/settingsStore';
import {
  createBlankTemplateDefinition,
  duplicateTemplateDefinition,
} from './domain/template/templateFactory';

const ShortcutsModal = lazy(() =>
  import('./components/ShortcutsModal').then((m) => ({ default: m.ShortcutsModal }))
);
const PrivacySettingsModal = lazy(() =>
  import('./components/PrivacySettingsModal').then((m) => ({ default: m.PrivacySettingsModal }))
);

export interface AppProps {
  initialView?: 'home' | 'editor';
  initialTemplateId?: string;
  initialMode?: 'print' | 'design';
  onRouteSync?: (view: 'home' | 'editor', templateId?: string, mode?: 'print' | 'design') => void;
}

export const App: React.FC<AppProps> = ({
  initialView,
  initialTemplateId,
  initialMode,
  onRouteSync,
}) => {
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');
    try {
      localStorage.removeItem('folium-theme');
    } catch {
      // O tema visual já foi redefinido para a sessão.
    }
  }, []);

  const { toastState, showToast } = useToast();
  const firstInputRef = useRef<HTMLInputElement>(null);
  const printOffscreenRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState<TemplateFormData>({});
  const onSelectResetRef = useRef<(tpl: Template) => void>(() => {});

  const handleCatalogSelect = useCallback((tpl: Template) => {
    onSelectResetRef.current(tpl);
  }, []);

  const {
    templates,
    saveError,
    storageError,
    customTemplates,
    selectedTemplateId,
    currentTemplate,
    selectTemplate,
    closeTemplate,
    nextTemplate,
    saveTemplate,
    updateCurrentTemplateFields,
    updateCurrentTemplate,
    deleteTemplate,
    sanitizeAllCustomTemplates,
  } = useTemplateCatalog(handleCatalogSelect);

  const {
    offset,
    setOffset,
    colorAdjustments,
    setColorAdjustments,
    cropMarks,
    setCropMarks,
    paperSelection,
    setPaperSelection,
  } = usePrintSettings(currentTemplate);

  const designer = useTemplateDesigner({
    currentTemplate,
    formData,
    setFormData,
    updateCurrentTemplate,
    updateCurrentTemplateFields,
    showToast,
  });

  useEffect(() => {
    onSelectResetRef.current = (tpl: Template) => {
      const defaults = getDefaultFormData(tpl);
      setFormData(defaults);
      designer.initHistoryForTemplate(tpl, defaults);
      setTimeout(() => firstInputRef.current?.focus(), 100);
    };
  }, [designer]);

  // Inicialização única da sessão a partir da URL/props (sem setState síncrono em effect)
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    queueMicrotask(() => {
      if (initialMode) {
        designer.setStudioMode(initialMode);
      }
      if (initialTemplateId && initialTemplateId !== selectedTemplateId) {
        selectTemplate(initialTemplateId);
      } else if (currentTemplate) {
        const defaults = getDefaultFormData(currentTemplate);
        setFormData(defaults);
        designer.initHistoryForTemplate(currentTemplate, defaults);
      }
    });
  }, [initialMode, initialTemplateId, selectedTemplateId, selectTemplate, currentTemplate, designer]);

  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState<boolean>(() => window.innerWidth >= 768);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState<boolean>(() => window.innerWidth >= 768);
  const [isFocusMode, setIsFocusMode] = useState<boolean>(false);
  const [activeInspectorTab, setActiveInspectorTab] = useState<InspectorTab>('data');
  const [isPrinting, setIsPrinting] = useState<boolean>(false);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState<boolean>(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState<boolean>(false);

  const [printerName, setPrinterName] = useState<string>(() => webSettingsStore.getPrinterName());
  const handleUpdatePrinterName = (name: string) => {
    setPrinterName(name);
    webSettingsStore.setPrinterName(name);
  };

  const [isHomeOpen, setIsHomeOpen] = useState<boolean>(() => {
    if (initialView === 'home') return true;
    if (initialView === 'editor') return false;
    return !currentTemplate;
  });

  useEffect(() => {
    onRouteSync?.(
      isHomeOpen ? 'home' : 'editor',
      selectedTemplateId || undefined,
      designer.studioMode
    );
  }, [isHomeOpen, selectedTemplateId, designer.studioMode, onRouteSync]);

  const handleSelectTemplate = useCallback(
    (id: string) => {
      selectTemplate(id);
      setIsHomeOpen(false);
    },
    [selectTemplate]
  );

  const handleDuplicateTemplate = useCallback(
    (tpl: Template) => {
      const def = duplicateTemplateDefinition(tpl);
      saveTemplate(def);
      showToast(`Modelo duplicado como "${def.name}".`);
    },
    [saveTemplate, showToast]
  );

  const handleToggleFocusMode = useCallback(() => {
    setIsFocusMode((prev) => {
      const next = !prev;
      if (next) {
        setIsLeftSidebarOpen(false);
        setIsRightSidebarOpen(false);
      } else {
        setIsLeftSidebarOpen(window.innerWidth >= 768);
        setIsRightSidebarOpen(window.innerWidth >= 768);
      }
      return next;
    });
  }, []);

  const handleChangeField = useCallback((key: string, value: string | number | boolean) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleResetForm = useCallback(() => {
    if (!currentTemplate) return;
    setFormData(getDefaultFormData(currentTemplate));
    showToast('Formulário restaurado para os valores padrão.');
  }, [currentTemplate, showToast]);

  const handleCreateNewBlankTemplate = useCallback(() => {
    const newDef = createBlankTemplateDefinition('thermal');
    saveTemplate(newDef);
    designer.setStudioMode('design');
    setIsHomeOpen(false);
    showToast('Nova etiqueta criada! Pronto para edição de design.');
  }, [saveTemplate, designer, showToast]);

  const handleExportTemplate = useCallback(
    async (format: ExportFormat) => {
      if (!currentTemplate) return;
      try {
        await exportTemplateAsFile(currentTemplate, format);
        showToast(`Modelo exportado em formato ${format.toUpperCase()}`);
      } catch (error) {
        showToast(`Não foi possível exportar o modelo. ${error instanceof Error ? error.message : ''}`.trim());
      }
    },
    [currentTemplate, showToast]
  );

  const handleExportStoredTemplates = () => {
    try {
      const raw = storageError?.raw ?? readStoredTemplates();
      if (raw === null) {
        showToast('Nenhum conteúdo armazenado para recuperar.');
        return;
      }
      triggerBlobDownload(raw, 'folium-modelos-recuperacao.txt', 'text/plain');
      showToast('Conteúdo dos modelos armazenados exportado.');
    } catch {
      showToast('Não foi possível acessar o conteúdo dos modelos armazenados.');
    }
  };

  const handleImportTemplate = useCallback(
    (def: CustomTemplateDefinition) => {
      const saved = saveTemplate(def);
      designer.setStudioMode('design');
      setIsHomeOpen(false);
      showToast(`Modelo "${saved.name}" importado com sucesso!`);
    },
    [saveTemplate, designer, showToast]
  );

  const handleDeleteCustomTemplate = useCallback(
    (id: string) => {
      showToast(deleteTemplate(id)
        ? 'Modelo personalizado excluído.'
        : 'Não foi possível excluir o modelo do armazenamento local.');
    },
    [deleteTemplate, showToast]
  );

  const productionCount = currentTemplate?.grid
    ? Number(formData._gridCopies ?? currentTemplate.grid.rows * currentTemplate.grid.cols)
    : Number(formData._thermalCopies ?? 1);

  const handlePrint = useCallback(() => {
    if (!currentTemplate || isPrinting) return;
    setIsPrinting(true);
    showToast('Abrindo diálogo de impressão...');
  }, [currentTemplate, isPrinting, showToast]);

  // Impressão sob demanda: monta PrintableDocument apenas durante `isPrinting`
  useEffect(() => {
    if (!isPrinting || !currentTemplate) return;
    let cancelled = false;
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(async () => {
        if (cancelled) return;
        try {
          const htmlContent = printOffscreenRef.current?.innerHTML ?? '';
          await executePixelPerfectPrint({
            template: currentTemplate,
            htmlContent,
            offset,
            colorAdjustments,
          });
        } catch (error) {
          console.error('Print error:', error);
          showToast('Erro ao disparar impressão.');
        } finally {
          if (!cancelled) setIsPrinting(false);
        }
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
    };
  }, [isPrinting, currentTemplate, offset, colorAdjustments, showToast]);

  const handleCloseFile = useCallback(() => {
    closeTemplate();
    setIsHomeOpen(true);
    showToast('Modelo fechado.');
  }, [closeTemplate, showToast]);

  useKeyboardShortcuts({
    onPrint: () => {
      if (currentTemplate) handlePrint();
    },
    onNextTemplate: nextTemplate,
    onCloseFile: handleCloseFile,
    onToggleHome: () => setIsHomeOpen((prev) => !prev),
    onToggleStudioMode: () =>
      designer.setStudioMode((prev) => (prev === 'print' ? 'design' : 'print')),
    onToggleShortcutsModal: () => setIsShortcutsModalOpen((prev) => !prev),
    onToggleLeftSidebar: () => {
      setIsLeftSidebarOpen((prev) => !prev);
      if (window.innerWidth < 768) setIsRightSidebarOpen(false);
    },
    onToggleRightSidebar: () => {
      setIsRightSidebarOpen((prev) => !prev);
      if (window.innerWidth < 768) setIsLeftSidebarOpen(false);
    },
    onToggleFocusMode: handleToggleFocusMode,
    isModalOpen: isShortcutsModalOpen || isPrivacyModalOpen,
    onCloseModal: () => {
      setIsShortcutsModalOpen(false);
      setIsPrivacyModalOpen(false);
    },
  });

  return (
    <MotionConfig reducedMotion="user">
      <Tooltip.Provider delayDuration={350} skipDelayDuration={300}>
        <div className={styles.root}>
          <a href="#main-content" className={styles.skipLink}>
            Pular para o conteúdo principal
          </a>

          <UnifiedToolbar
            currentTemplate={currentTemplate}
            isLeftSidebarOpen={isLeftSidebarOpen}
            isRightSidebarOpen={isRightSidebarOpen}
            onToggleLeftSidebar={() => {
              setIsLeftSidebarOpen((prev) => !prev);
              if (window.innerWidth < 768) setIsRightSidebarOpen(false);
            }}
            onToggleRightSidebar={() => {
              setIsRightSidebarOpen((prev) => !prev);
              if (window.innerWidth < 768) setIsLeftSidebarOpen(false);
            }}
            onOpenShortcutsModal={() => setIsShortcutsModalOpen(true)}
            onOpenPrivacyModal={() => setIsPrivacyModalOpen(true)}
            onPrint={handlePrint}
            onCloseTemplate={handleCloseFile}
            isPrinting={isPrinting}
            colorAdjustments={colorAdjustments}
            cropMarks={cropMarks}
            isFocusMode={isFocusMode}
            onToggleFocusMode={handleToggleFocusMode}
            productionCount={productionCount}
            isHomeOpen={isHomeOpen}
            onToggleHome={() => setIsHomeOpen((prev) => !prev)}
            studioMode={designer.studioMode}
            onToggleStudioMode={designer.setStudioMode}
          />

          {(storageError || saveError) && (
            <div className={styles.storageAlert}>
              <p role="alert">
                {storageError?.message ?? 'Não foi possível salvar o modelo.'} Alterações sem gravação ficam disponíveis nesta sessão.
              </p>
              <button type="button" className={styles.recoveryButton} onClick={handleExportStoredTemplates}>
                Baixar dados armazenados para recuperação
              </button>
            </div>
          )}

          <div className={styles.workspaceBody}>
            {isHomeOpen ? (
              <main key="home-view" id="main-content" tabIndex={-1} className={styles.homeMain}>
                <HomeDashboard
                  currentTemplate={currentTemplate}
                  customTemplates={customTemplates}
                  onSelectTemplate={handleSelectTemplate}
                  onOpenCreateModal={handleCreateNewBlankTemplate}
                  onImportTemplate={handleImportTemplate}
                  onDeleteCustomTemplate={handleDeleteCustomTemplate}
                  onDuplicateTemplate={handleDuplicateTemplate}
                  onReturnToEditor={() => setIsHomeOpen(false)}
                  showToast={showToast}
                />
              </main>
            ) : (
              <main key="editor-view" id="main-content" tabIndex={-1} className={styles.editorMain}>
                <h1 className="sr-only">
                  {currentTemplate ? `Editor de etiqueta: ${currentTemplate.name}` : 'Folium Print — Estúdio de Impressão'}
                </h1>

                <ModelsSidebar
                  templates={templates}
                  selectedTemplateId={selectedTemplateId}
                  isOpen={isLeftSidebarOpen}
                  onSelectTemplate={handleSelectTemplate}
                  onOpenCreateModal={handleCreateNewBlankTemplate}
                  onEditCustomTemplate={(tpl) => {
                    selectTemplate(tpl.id);
                    designer.setStudioMode('design');
                    setIsHomeOpen(false);
                  }}
                  onDeleteCustomTemplate={handleDeleteCustomTemplate}
                />

                <StudioCanvas
                  template={currentTemplate}
                  formData={formData}
                  offset={offset}
                  colorAdjustments={colorAdjustments}
                  cropMarks={cropMarks}
                  onUpdateTemplateFields={updateCurrentTemplateFields}
                  onCommitTemplateFields={(fields) => designer.pushSnapshot(fields)}
                  onCreateTemplate={handleCreateNewBlankTemplate}
                  onOpenHome={() => setIsHomeOpen(true)}
                  studioMode={designer.studioMode}
                  selectedFieldKey={designer.selectedFieldKey}
                  onSelectFieldKey={designer.setSelectedFieldKey}
                  onAddField={designer.handleAddField}
                  onRemoveField={designer.handleRemoveField}
                  onDuplicateField={designer.handleDuplicateField}
                  onToggleLockField={designer.handleToggleLockField}
                  canUndo={designer.canUndo}
                  canRedo={designer.canRedo}
                  onUndo={designer.handleUndo}
                  onRedo={designer.handleRedo}
                  onInlineEditCommit={designer.handleInlineEditCommit}
                />

                <InspectorPanel
                  currentTemplate={currentTemplate}
                  isOpen={isRightSidebarOpen}
                  activeTab={activeInspectorTab}
                  onChangeTab={setActiveInspectorTab}
                  formData={formData}
                  offset={offset}
                  colorAdjustments={colorAdjustments}
                  cropMarks={cropMarks}
                  paperSelection={paperSelection}
                  firstInputRef={firstInputRef}
                  onChangeField={handleChangeField}
                  onChangeFieldWeight={designer.handleChangeFieldWeight}
                  onChangeCopies={(copies) => handleChangeField('_gridCopies', copies)}
                  onChangeStartPosition={(pos) => handleChangeField('_gridStartPosition', pos)}
                  onChangeOffset={setOffset}
                  onChangeColorAdjustments={setColorAdjustments}
                  onChangeCropMarks={setCropMarks}
                  onChangePaperSelection={setPaperSelection}
                  onResetForm={handleResetForm}
                  onExportPdf={handlePrint}
                  printerName={printerName}
                  onChangePrinterName={handleUpdatePrinterName}
                  studioMode={designer.studioMode}
                  selectedFieldKey={designer.selectedFieldKey}
                  onUpdateField={designer.handleUpdateField}
                  onRemoveField={designer.handleRemoveField}
                  onDuplicateField={designer.handleDuplicateField}
                  onUpdateTemplateProps={designer.handleUpdateTemplateProps}
                  onSaveTemplate={() => currentTemplate && updateCurrentTemplate({})}
                  hasUnsavedChanges={saveError}
                  onExportTemplate={handleExportTemplate}
                  onImportTemplate={handleImportTemplate}
                  showToast={showToast}
                />
              </main>
            )}
          </div>

          {isPrinting && currentTemplate && (
            <div
              ref={printOffscreenRef}
              aria-hidden="true"
              style={{
                position: 'fixed',
                left: '-99999px',
                top: '-99999px',
                width: `${currentTemplate.dimensions.widthMm}mm`,
                height: `${currentTemplate.dimensions.heightMm}mm`,
                pointerEvents: 'none',
                visibility: 'hidden',
                zIndex: -9999,
              }}
            >
              <PrintableDocument
                template={currentTemplate}
                formData={formData}
                offset={offset}
                cropMarks={cropMarks}
              />
            </div>
          )}

          <Suspense fallback={null}>
            {isShortcutsModalOpen && (
              <ShortcutsModal
                isOpen={isShortcutsModalOpen}
                onClose={() => setIsShortcutsModalOpen(false)}
              />
            )}

            {isPrivacyModalOpen && (
              <PrivacySettingsModal
                isOpen={isPrivacyModalOpen}
                onClose={() => setIsPrivacyModalOpen(false)}
                showToast={showToast}
                onSanitizeTemplates={sanitizeAllCustomTemplates}
                onDataPurged={() => {
                  setIsPrivacyModalOpen(false);
                  closeTemplate();
                  setFormData({});
                  setIsHomeOpen(true);
                }}
              />
            )}
          </Suspense>

          <AnimatePresence>
            {toastState && !toastState.isExiting && (
              <motion.div
                key={toastState.message}
                role="status"
                aria-live="polite"
                aria-atomic="true"
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                className={styles.toast}
              >
                <span className={styles.toastDot} aria-hidden="true" />
                <span>{toastState.message}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Tooltip.Provider>
    </MotionConfig>
  );
};

export default App;
