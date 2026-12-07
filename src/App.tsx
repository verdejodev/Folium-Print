import React, { useState, useRef, useEffect, useCallback, Suspense, lazy } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Tooltip } from 'radix-ui';
import styles from './App.module.css';
import shellStyles from './components/HomeV2.module.css';
import workspaceStyles from './features/workspace/Workspace.module.css';
import type { WorkspacePage } from './router/workspacePages';
import { WorkspaceSidebar } from './components/WorkspaceSidebar';
import { EditorDeEtiquetas } from './features/workspace/EditorDeEtiquetas';
import { Imprimir } from './features/workspace/Imprimir';
import { FonteDeDados } from './features/workspace/FonteDeDados';
import { Impressoras } from './features/workspace/Impressoras';
import { FilaDeImpressao } from './features/workspace/FilaDeImpressao';
import { Scripts, type WorkspaceScript } from './features/workspace/Scripts';
import { AssistenteGS1128, AssistenteRFID } from './features/workspace/Assistentes';
import { Configuracoes } from './features/workspace/Configuracoes';
import { WorkspaceDialog } from './features/workspace/WorkspaceUi';
import { HomeDashboard } from './components/HomeDashboard';
import { useTemplateImport } from './hooks/useTemplateImport';
import type { CsvSource } from './features/workspace/csvSource';
import { countCopies, type PrintJob } from './features/workspace/printJobs';
import { encodeGs1 } from './features/workspace/identifiers';
import { getDefaultFormData } from './templates';
import { Template, TemplateFormData, CustomTemplateDefinition } from './types/template';
import { UnifiedToolbar } from './components/UnifiedToolbar';
import { StudioCanvas } from './components/StudioCanvas';
import { InspectorPanel, InspectorTab } from './components/InspectorPanel';
import { HomeV2 } from './components/HomeV2';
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
  createDefaultField,
  createSafeId,
  duplicateTemplateDefinition,
} from './domain/template/templateFactory';

const ShortcutsModal = lazy(() =>
  import('./components/ShortcutsModal').then((m) => ({ default: m.ShortcutsModal }))
);
const PrivacySettingsModal = lazy(() =>
  import('./components/PrivacySettingsModal').then((m) => ({ default: m.PrivacySettingsModal }))
);

export interface AppProps {
  initialView?: WorkspacePage;
  initialTemplateId?: string;
  initialMode?: 'print' | 'design';
  onRouteSync?: (view: WorkspacePage, templateId?: string, mode?: 'print' | 'design') => void;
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
  const [printJobs, setPrintJobs] = useState<PrintJob[]>([]);
  const [queuePaused, setQueuePaused] = useState(false);
  const [csvSource, setCsvSource] = useState<CsvSource | null>(null);
  const [columnMappings, setColumnMappings] = useState<Record<string, Record<string, string>>>({});
  const [useCsv, setUseCsv] = useState(false);
  const [scripts, setScripts] = useState<WorkspaceScript[]>([]);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const catalogInput = useRef<HTMLInputElement>(null);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState<boolean>(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState<boolean>(false);

  const [printerName, setPrinterName] = useState<string>(() => webSettingsStore.getPrinterName());
  const handleUpdatePrinterName = (name: string) => {
    setPrinterName(name);
    webSettingsStore.setPrinterName(name);
  };

  const [page, setPage] = useState<WorkspacePage>(() => initialView ?? (currentTemplate ? 'editor' : 'home'));
  const previousPage = useRef(page);

  useEffect(() => {
    if (previousPage.current !== page) {
      previousPage.current = page;
      document.getElementById('main-content')?.focus({ preventScroll: true });
    }
    onRouteSync?.(page, selectedTemplateId || undefined, designer.studioMode);
  }, [page, selectedTemplateId, designer.studioMode, onRouteSync]);

  const handleSelectTemplate = useCallback(
    (id: string) => {
      if (id !== selectedTemplateId) selectTemplate(id);
      setPage('editor');
    },
    [selectTemplate, selectedTemplateId]
  );

  const handleNavigate = (destination: WorkspacePage) => {
    if (destination === 'editor' && page !== 'editor') {
      designer.setStudioMode('design');
    }
    setPage(destination);
  };

  function openPrintInspector(tab: InspectorTab) {
    designer.setStudioMode('print');
    setActiveInspectorTab(tab);
    setIsRightSidebarOpen(true);
    if (window.innerWidth < 768) setIsLeftSidebarOpen(false);
    setPage('editor');
  }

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
    setPage('editor');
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
      setPage('editor');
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

  const importCatalogFile = useTemplateImport({ onImportSuccess: (definition) => {
    setCatalogOpen(false);
    handleImportTemplate(definition);
  }, showToast });

  const productionCount = currentTemplate ? countCopies(currentTemplate, formData) : 0;
  const openingJob = printJobs.find((job) => job.status === 'opening');
  const nextJobId = printJobs.find((job) => job.status === 'queued')?.id;
  const isPrinting = Boolean(openingJob || (!queuePaused && nextJobId));
  const columns = columnMappings[selectedTemplateId] ?? {};
  const usingCsv = Boolean(useCsv && csvSource && currentTemplate?.fields.some((field) => columns[field.key]));

  function getRecord(index: number): TemplateFormData {
    const row = usingCsv ? csvSource?.rows[index] : undefined;
    if (!row || !csvSource || !currentTemplate) return formData;
    const boundValues = currentTemplate.fields.flatMap((field) => {
      const column = csvSource.columns.indexOf(columns[field.key]);
      return column === -1 || field.type === 'svg' ? [] : [[field.key, row[column]]];
    });
    return { ...formData, ...Object.fromEntries(boundValues), _gridStartPosition: 0 };
  }

  function enqueuePrint(records = [formData]) {
    if (!currentTemplate) return;
    const gs1Fields = currentTemplate.fields.filter((field) => field.type === 'barcode' && field.barcodeFormat === 'GS1-128');
    const invalidRecord = records.findIndex((record) => gs1Fields.some((field) => {
      const value = field.locked ? field.defaultValue : record[field.key] ?? field.defaultValue;
      return !encodeGs1(String(value ?? ''));
    }));
    if (invalidRecord !== -1) {
      showToast(`Revise o código GS1-128 no registro ${invalidRecord + 1} da tiragem.`);
      return;
    }
    const quantity = records.reduce((sum, record) => sum + countCopies(currentTemplate, record), 0);
    if (quantity < 1 || !Number.isFinite(quantity)) return;
    const job: PrintJob = {
      id: createSafeId('print'), template: currentTemplate, records, quantity,
      offset, colorAdjustments, cropMarks, printerName: printerName.trim(), time: Date.now(), status: 'queued',
    };
    setPrintJobs((previous) => [...previous, job]);
    showToast(queuePaused ? 'Enviado para a fila pausada.' : 'Trabalho enviado para a fila.');
  }

  function requestTiragem({ copies, start, end, test }: { copies: number; start: number; end: number; test?: boolean }) {
    if (!currentTemplate) return;
    if (!usingCsv && !test) {
      enqueuePrint();
      return;
    }

    const quantity = (end - start + 1) * copies;
    if (quantity > 1000) return;
    const records = Array.from({ length: end - start + 1 }, (_, index) => {
      const data = getRecord(start - 1 + index);
      return currentTemplate.grid
        ? { ...data, _gridCopies: copies, _gridStartPosition: usingCsv ? 0 : data._gridStartPosition }
        : { ...data, _thermalCopies: copies };
    });
    enqueuePrint(records);
  }

  useEffect(() => {
    if (queuePaused || openingJob || !nextJobId) return;
    const frame = requestAnimationFrame(() => setPrintJobs((previous) => previous.map((job) =>
      job.id === nextJobId && job.status === 'queued' ? { ...job, status: 'opening' } : job
    )));
    return () => cancelAnimationFrame(frame);
  }, [queuePaused, openingJob, nextJobId]);

  useEffect(() => {
    if (!openingJob) return;
    let cancelled = false;
    let preparationFrame = 0;
    const frame = requestAnimationFrame(() => {
      preparationFrame = requestAnimationFrame(async () => {
        let status: PrintJob['status'] = 'opened';
        try {
          await executePixelPerfectPrint({
            template: openingJob.template,
            htmlContent: printOffscreenRef.current?.innerHTML ?? '',
            offset: openingJob.offset,
            colorAdjustments: openingJob.colorAdjustments,
          });
        } catch (error) {
          console.error('Print error:', error);
          status = 'error';
          if (!cancelled) showToast('Erro ao abrir o diálogo de impressão.');
        }
        if (!cancelled) {
          setPrintJobs((previous) => previous.map((job) => job.id === openingJob.id ? { ...job, status } : job));
        }
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(preparationFrame);
    };
  }, [openingJob, showToast]);

  function insertAssistantField(kind: 'gs1' | 'rfid', value: string) {
    const type = kind === 'gs1' ? 'barcode' : 'text';
    const draft = currentTemplate ? null : createBlankTemplateDefinition('thermal');
    const document = currentTemplate ?? draft;
    if (!document) return;
    const created = createDefaultField(type, document);
    const width = document.grid?.labelWidthMm ?? document.dimensions.widthMm;
    const height = document.grid?.labelHeightMm ?? document.dimensions.heightMm;
    const bottom = document.fields.reduce((last, field) =>
      Math.max(last, (field.yMm ?? 0) + (field.heightMm ?? 0)), 0);
    const props = {
      label: kind === 'gs1' ? 'Código GS1-128' : 'EPC RFID',
      defaultValue: value,
      xMm: 2,
      yMm: Math.max(2, Math.min(bottom + 2, height - (created.heightMm ?? 16) - 2)),
      widthMm: Math.max(1, width - 4),
      ...(kind === 'gs1' ? { barcodeFormat: 'GS1-128' as const } : {}),
    };
    if (currentTemplate) designer.handleAddField(type, props);
    else if (draft) {
      draft.fields.push({ ...created, ...props });
      saveTemplate(draft);
      designer.setSelectedFieldKey(created.key);
    }
    designer.setStudioMode('design');
    setIsRightSidebarOpen(true);
    if (window.innerWidth < 768) setIsLeftSidebarOpen(false);
    setPage('editor');
  }

  const handleCloseFile = useCallback(() => {
    closeTemplate();
    setPage('home');
    showToast('Modelo fechado.');
  }, [closeTemplate, showToast]);

  useKeyboardShortcuts({
    onPrint: () => {
      if (currentTemplate && !isPrinting) enqueuePrint();
    },
    onNextTemplate: nextTemplate,
    onCloseFile: handleCloseFile,
    onToggleHome: () => setPage((previous) => previous === 'home' ? 'editor' : 'home'),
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
    isModalOpen: isShortcutsModalOpen || isPrivacyModalOpen || catalogOpen,
    onCloseModal: () => {
      setIsShortcutsModalOpen(false);
      setIsPrivacyModalOpen(false);
      setCatalogOpen(false);
    },
  });

  return (
    <MotionConfig reducedMotion="user">
      <Tooltip.Provider delayDuration={350} skipDelayDuration={300}>
        <div className={styles.root}>
          <a href="#main-content" className={styles.skipLink}>
            Pular para o conteúdo principal
          </a>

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

          <div className={shellStyles.home}>
            <WorkspaceSidebar page={page} printerName={printerName} onNavigate={handleNavigate} />
            {page === 'home' ? (
              <HomeV2
                currentTemplate={currentTemplate}
                customTemplates={customTemplates}
                templates={templates}
                onSelectTemplate={handleSelectTemplate}
                onNavigate={handleNavigate}
                onCreateTemplate={handleCreateNewBlankTemplate}
                onImportTemplate={handleImportTemplate}
                onDeleteCustomTemplate={handleDeleteCustomTemplate}
                onDuplicateTemplate={handleDuplicateTemplate}
                showToast={showToast}
              />
            ) : (
              <main key={page} className={workspaceStyles.surface} id="main-content" tabIndex={-1}>
                {page === 'editor' && (
                  <EditorDeEtiquetas
                    template={currentTemplate}
                    selectedFieldKey={designer.selectedFieldKey}
                    mode={designer.studioMode}
                    showLayers={isLeftSidebarOpen}
                    showInspector={isRightSidebarOpen}
                    isPrinting={isPrinting}
                    onMode={designer.setStudioMode}
                    onField={designer.setSelectedFieldKey}
                    onAdd={designer.handleAddField}
                    onToggleLayers={() => setIsLeftSidebarOpen((open) => !open)}
                    onToggleInspector={() => setIsRightSidebarOpen((open) => !open)}
                    onOpenModels={() => setCatalogOpen(true)}
                    onSave={() => currentTemplate && updateCurrentTemplate({})}
                    onPrint={() => setPage('print')}
                    advanced={<UnifiedToolbar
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
                        onPrint={() => enqueuePrint()}
                        onCloseTemplate={handleCloseFile}
                        isPrinting={isPrinting}
                        colorAdjustments={colorAdjustments}
                        cropMarks={cropMarks}
                        isFocusMode={isFocusMode}
                        onToggleFocusMode={handleToggleFocusMode}
                        productionCount={productionCount}
                        isHomeOpen={false}
                        onToggleHome={() => setPage((previous) => previous === 'home' ? 'editor' : 'home')}
                        studioMode={designer.studioMode}
                        onToggleStudioMode={designer.setStudioMode}
                      />}
                  >
                    <StudioCanvas
                      template={currentTemplate}
                      formData={formData}
                      offset={offset}
                      colorAdjustments={colorAdjustments}
                      cropMarks={cropMarks}
                      onUpdateTemplateFields={updateCurrentTemplateFields}
                      onCommitTemplateFields={(fields) => designer.pushSnapshot(fields)}
                      onCreateTemplate={handleCreateNewBlankTemplate}
                      onOpenHome={() => setPage('home')}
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
                      onExportPdf={() => enqueuePrint()}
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
                  </EditorDeEtiquetas>
                )}
                {page === 'print' && (
                  <Imprimir
                    key={selectedTemplateId}
                    template={currentTemplate}
                    printerName={printerName}
                    source={csvSource}
                    useSource={usingCsv}
                    copies={Number(formData[currentTemplate?.grid ? '_gridCopies' : '_thermalCopies'] ?? 1)}
                    count={productionCount}
                    disabled={isPrinting}
                    onUseSource={(value) => {
                      if (value && !currentTemplate?.fields.some((field) => columns[field.key])) {
                        showToast('Mapeie as colunas para a etiqueta antes de usar o CSV.');
                        setPage('data');
                      }
                      setUseCsv(value);
                    }}
                    onCopies={(copies) => handleChangeField(currentTemplate?.grid ? '_gridCopies' : '_thermalCopies', copies)}
                    onChooseModel={() => setCatalogOpen(true)}
                    onPrinters={() => setPage('printers')}
                    onData={() => setPage('data')}
                    onAdjustMedia={() => openPrintInspector('media')}
                    onPrint={requestTiragem}
                    renderPreview={(index) => (
                      <StudioCanvas template={currentTemplate} formData={index === null ? formData : getRecord(index)}
                        offset={offset} colorAdjustments={colorAdjustments} cropMarks={cropMarks}
                        onCreateTemplate={handleCreateNewBlankTemplate} onOpenHome={() => setPage('home')} />
                    )}
                  />
                )}
                {page === 'data' && <FonteDeDados source={csvSource} template={currentTemplate} mapping={columns}
                  onSource={(source) => { setCsvSource(source); setColumnMappings({}); setUseCsv(false); }}
                  onMap={(mapping) => setColumnMappings((previous) => ({ ...previous, [selectedTemplateId]: mapping }))}
                  onApply={(values) => {
                    setFormData((previous) => ({ ...previous, ...values }));
                    setUseCsv(false);
                    setPage('print');
                  }}
                />}
                {page === 'printers' && <Impressoras printerName={printerName} hasTemplate={Boolean(currentTemplate)}
                  onSave={(name) => { handleUpdatePrinterName(name); showToast('Impressora de referência salva.'); }}
                  onCalibrate={() => openPrintInspector('calibration')}
                  onTest={() => requestTiragem({ copies: 1, start: 1, end: 1, test: true })}
                />}
                {page === 'queue' && <FilaDeImpressao jobs={printJobs} paused={queuePaused}
                  onPause={() => setQueuePaused((previous) => !previous)}
                  onClear={() => setPrintJobs((previous) => previous.filter((job) => job.status !== 'opened' && job.status !== 'cancelled'))}
                  onCancel={(id) => setPrintJobs((previous) => previous.map((job) =>
                    job.id === id && job.status === 'queued' ? { ...job, status: 'cancelled' } : job))}
                  onPrioritize={(id) => setPrintJobs((previous) => [...previous.filter((job) => job.id === id), ...previous.filter((job) => job.id !== id)])}
                  onRetry={(job) => setPrintJobs((previous) => [...previous, { ...job, id: createSafeId('print'), time: Date.now(), status: 'queued' }])}
                />}
                {page === 'scripts' && <Scripts scripts={scripts} onChange={setScripts} />}
                {page === 'gs1' && <AssistenteGS1128 onInsert={(value) => insertAssistantField('gs1', value)} />}
                {page === 'rfid' && <AssistenteRFID onInsert={(value) => insertAssistantField('rfid', value)} />}
                {page === 'settings' && <Configuracoes onPrivacy={() => setIsPrivacyModalOpen(true)}
                  onPrinters={() => setPage('printers')} onShortcuts={() => setIsShortcutsModalOpen(true)} />}
              </main>
            )}
          </div>

          <input ref={catalogInput} type="file" accept=".folium,.json,.svg,.html,.htm" hidden
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) void importCatalogFile(file);
            }}
          />
          <WorkspaceDialog title="Modelos de etiquetas" description="Escolha ou importe um modelo."
            open={catalogOpen} onOpenChange={setCatalogOpen}>
            <HomeDashboard currentTemplate={currentTemplate} templates={templates}
              onCreateTemplate={() => { setCatalogOpen(false); handleCreateNewBlankTemplate(); }}
              onSelectTemplate={(id) => {
                if (id !== selectedTemplateId) selectTemplate(id);
                setCatalogOpen(false);
              }}
              onImportFile={() => catalogInput.current?.click()}
              onDeleteCustomTemplate={handleDeleteCustomTemplate}
              onDuplicateTemplate={handleDuplicateTemplate}
            />
          </WorkspaceDialog>

          {openingJob && (
            <div
              ref={printOffscreenRef}
              aria-hidden="true"
              style={{
                position: 'fixed',
                left: '-99999px',
                top: '-99999px',
                width: `${openingJob.template.dimensions.widthMm}mm`,
                height: `${openingJob.template.dimensions.heightMm}mm`,
                pointerEvents: 'none',
                visibility: 'hidden',
                zIndex: -9999,
              }}
            >
              {openingJob.records.map((record, index) => (
                <PrintableDocument key={index} template={openingJob.template} formData={record}
                  offset={openingJob.offset} cropMarks={openingJob.cropMarks} />
              ))}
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
                  setCsvSource(null);
                  setColumnMappings({});
                  setUseCsv(false);
                  setScripts([]);
                  setPrintJobs([]);
                  setQueuePaused(false);
                  setPrinterName('');
                  setPage('home');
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
