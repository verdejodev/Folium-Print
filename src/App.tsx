import React, { useState, useRef, useEffect, useCallback, Suspense, lazy } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { SIMULATOR_PREFIX, templateFromSimulation } from './domain/template/simulator';
import { DURATION, EASE_OUT } from './styles/motionTokens';
import { Tooltip } from 'radix-ui';
import styles from './App.module.css';
import shellStyles from './components/HomeV2.module.css';
import workspaceStyles from './features/workspace/Workspace.module.css';
import type { WorkspacePage } from './router/workspacePages';
import { WorkspaceSidebar } from './components/WorkspaceSidebar';
import { EditorDeEtiquetas, type EditorPanel } from './features/workspace/EditorDeEtiquetas';
import { Imprimir, type PrintAdjustment } from './features/workspace/Imprimir';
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
import { StudioFloatingDock } from './components/StudioFloatingDock';
import { PaperMediaPanel } from './components/PaperMediaPanel';
import { ColorSettingsPanel } from './components/ColorSettingsPanel';
import { CropMarksPanel } from './components/CropMarksPanel';
import { CalibrationPanel } from './components/CalibrationPanel';
import { SheetGridOptions } from './components/SheetGridOptions';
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
import { createDynamicRenderer } from './utils/dynamicRenderer';
import { triggerBlobDownload } from './infrastructure/web/webFileAdapter';
import { webSettingsStore } from './infrastructure/web/settingsStore';
import {
  createBlankTemplateDefinition,
  createDefaultField,
  createSafeId,
  duplicateTemplateDefinition,
} from './domain/template/templateFactory';

const SCRIPTS_STORAGE_KEY = 'folium-workspace-scripts';
const PRINT_HISTORY_KEY = 'folium-print-history';

function loadStoredScripts(): WorkspaceScript[] {
  try {
    const raw = localStorage.getItem(SCRIPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is WorkspaceScript =>
          Boolean(item && typeof item === 'object' && typeof (item as WorkspaceScript).id === 'string' && typeof (item as WorkspaceScript).name === 'string')
        )
      : [];
  } catch {
    return [];
  }
}

type PersistedPrintJob = Omit<PrintJob, 'template'> & { template: CustomTemplateDefinition };

function loadPrintHistory(): PrintJob[] {
  try {
    const raw = localStorage.getItem(PRINT_HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(-20).flatMap((item): PrintJob[] => {
      if (!item || typeof item !== 'object') return [];
      const job = item as PersistedPrintJob;
      if (!job.id || !job.template?.dimensions || !Array.isArray(job.records)) return [];
      return [{
        ...job,
        status: job.status === 'queued' || job.status === 'opening' ? 'cancelled' : job.status,
        template: {
          ...job.template,
          render: createDynamicRenderer(job.template),
        },
      }];
    });
  } catch {
    return [];
  }
}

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

  const { toastState, showToast, pauseToast, resumeToast } = useToast();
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

  const [editorPanels, setEditorPanels] = useState<EditorPanel[]>([]);
  const [wideEditor, setWideEditor] = useState(() => window.innerWidth >= 1200);
  const [animatedPanel, setAnimatedPanel] = useState<EditorPanel | null>(null);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [printAdjustment, setPrintAdjustment] = useState<PrintAdjustment | null>(null);

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1200px)');
    const syncPanels = (event: MediaQueryListEvent) => {
      setWideEditor(event.matches);
      if (!event.matches) setEditorPanels((panels) => panels.slice(-1));
    };
    wide.addEventListener('change', syncPanels);
    return () => wide.removeEventListener('change', syncPanels);
  }, []);

  const [activeInspectorTab, setActiveInspectorTab] = useState<InspectorTab>('data');
  const [printJobs, setPrintJobs] = useState<PrintJob[]>(loadPrintHistory);
  const [queuePaused, setQueuePaused] = useState(false);
  const [csvSource, setCsvSource] = useState<CsvSource | null>(null);
  const [columnMappings, setColumnMappings] = useState<Record<string, Record<string, string>>>({});
  const [useCsv, setUseCsv] = useState(false);
  const [scripts, setScripts] = useState<WorkspaceScript[]>(loadStoredScripts);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const catalogInput = useRef<HTMLInputElement>(null);
  const printSubmitForm = useRef<HTMLFormElement>(null);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState<boolean>(false);
  const [hasOpenedShortcuts, setHasOpenedShortcuts] = useState<boolean>(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState<boolean>(false);
  const [hasOpenedPrivacy, setHasOpenedPrivacy] = useState<boolean>(false);

  const openShortcutsModal = () => {
    setHasOpenedShortcuts(true);
    setIsShortcutsModalOpen(true);
  };

  const openPrivacyModal = () => {
    setHasOpenedPrivacy(true);
    setIsPrivacyModalOpen(true);
  };

  const [printerName, setPrinterName] = useState<string>(() => webSettingsStore.getPrinterName());
  const handleUpdatePrinterName = (name: string) => {
    setPrinterName(name);
    webSettingsStore.setPrinterName(name);
  };

  const [page, setPage] = useState<WorkspacePage>(() => initialView ?? (currentTemplate ? 'editor' : 'home'));
  const previousPage = useRef(page);
  const prevInitialViewRef = useRef(initialView);
  const prevInitialTemplateIdRef = useRef(initialTemplateId);
  const prevInitialModeRef = useRef(initialMode);

  useEffect(() => {
    try {
      localStorage.setItem(SCRIPTS_STORAGE_KEY, JSON.stringify(scripts));
    } catch {
      // Ignora erro de quota para não interromper a sessão.
    }
  }, [scripts]);

  useEffect(() => {
    try {
      const settled = printJobs
        .filter((job) => job.status === 'opened' || job.status === 'error' || job.status === 'cancelled')
        .slice(-20)
        .map(({ template: tpl, ...rest }) => {
          const { render: _render, ...templateDef } = tpl;
          return { ...rest, template: templateDef };
        });
      localStorage.setItem(PRINT_HISTORY_KEY, JSON.stringify(settled));
    } catch {
      // Ignora erro de quota para não interromper a sessão.
    }
  }, [printJobs]);

  useEffect(() => {
    const viewChanged = initialView !== prevInitialViewRef.current;
    const templateChanged = initialTemplateId !== prevInitialTemplateIdRef.current;
    const modeChanged = initialMode !== prevInitialModeRef.current;
    prevInitialViewRef.current = initialView;
    prevInitialTemplateIdRef.current = initialTemplateId;
    prevInitialModeRef.current = initialMode;
    if (!viewChanged && !templateChanged && !modeChanged) return;
    queueMicrotask(() => {
      if (viewChanged && initialView) setPage(initialView);
      if (templateChanged && initialTemplateId && initialTemplateId !== selectedTemplateId) {
        selectTemplate(initialTemplateId);
      }
      if (modeChanged && initialMode) {
        designer.setStudioMode(initialMode);
      }
    });
  }, [initialView, initialTemplateId, initialMode, selectedTemplateId, selectTemplate, designer]);

  useEffect(() => {
    if (previousPage.current !== page) {
      previousPage.current = page;
      document.getElementById('main-content')?.focus({ preventScroll: true });
    }
    onRouteSync?.(page, selectedTemplateId || undefined, designer.studioMode);
  }, [page, selectedTemplateId, designer.studioMode, onRouteSync]);

  const enterEditor = useCallback((hasModel = Boolean(currentTemplate)) => {
    if (page !== 'editor') {
      setEditorPanels(wideEditor && hasModel ? ['properties'] : []);
      setAnimatedPanel(null);
      setIsFocusMode(false);
    }
    setPage('editor');
  }, [page, wideEditor, currentTemplate]);

  // Inicialização única da sessão a partir da URL/props (sem setState síncrono em effect)
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    queueMicrotask(() => {
      if (initialView === 'home' && window.location.hash.startsWith(SIMULATOR_PREFIX)) {
        const simulation = templateFromSimulation(window.location.hash);
        if (simulation) {
          saveTemplate(simulation);
          designer.setStudioMode('design');
          enterEditor(true);
          return;
        }
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
        showToast('Simulação inválida. Confira os dados e tente novamente.');
      }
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
  }, [initialView, initialMode, initialTemplateId, selectedTemplateId, selectTemplate, currentTemplate, designer, saveTemplate, showToast, enterEditor]);

  const handleSelectTemplate = useCallback(
    (id: string) => {
      if (id !== selectedTemplateId) selectTemplate(id);
      if (page !== 'editor') designer.setStudioMode('design');
      enterEditor(true);
    },
    [designer, enterEditor, page, selectTemplate, selectedTemplateId]
  );

  function openPrint(adjustment: PrintAdjustment | null = null) {
    setPrintAdjustment(adjustment);
    setPage('print');
  }

  const handleNavigate = (destination: WorkspacePage) => {
    if (destination === page) return;
    if (destination === 'editor') {
      designer.setStudioMode('design');
      enterEditor();
    } else if (destination === 'print') openPrint();
    else setPage(destination);
  };

  function toggleEditorPanel(panel: EditorPanel, pointer = false) {
    const closing = editorPanels.includes(panel);
    const overlay = !wideEditor;
    setAnimatedPanel(!closing && pointer && overlay ? panel : null);
    setEditorPanels((panels) => {
      if (panels.includes(panel)) return panels.filter((openPanel) => openPanel !== panel);
      return overlay ? [panel] : [...panels, panel];
    });
    if (!closing) setIsFocusMode(false);
    if (closing || overlay) {
      requestAnimationFrame(() => {
        const destination = closing ? 'trigger' : 'panel';
        document.getElementById(`editor-${panel}-${destination}`)?.focus({ preventScroll: true });
      });
    }
  }

  const handleDuplicateTemplate = useCallback(
    (tpl: Template) => {
      const def = duplicateTemplateDefinition(tpl);
      saveTemplate(def);
      showToast(`Modelo duplicado como "${def.name}".`);
    },
    [saveTemplate, showToast]
  );

  const handleToggleFocusMode = () => {
    if (!isFocusMode) setEditorPanels([]);
    setAnimatedPanel(null);
    setIsFocusMode(!isFocusMode);
  };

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
    enterEditor(true);
    showToast('Nova etiqueta criada! Pronto para edição de design.');
  }, [saveTemplate, designer, enterEditor, showToast]);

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
      enterEditor(true);
      showToast(`Modelo "${saved.name}" importado com sucesso!`);
    },
    [saveTemplate, designer, enterEditor, showToast]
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
    if (page === 'print') {
      const saved = saveTemplate(definition);
      setPrintAdjustment(null);
      showToast(`Modelo "${saved.name}" importado com sucesso!`);
    } else {
      handleImportTemplate(definition);
    }
  }, showToast });

  const productionCount = currentTemplate ? countCopies(currentTemplate, formData) : 0;
  const openingJob = printJobs.find((job) => job.status === 'opening');
  const nextJobId = printJobs.find((job) => job.status === 'queued')?.id;
  const isPrinting = Boolean(openingJob || (!queuePaused && nextJobId));
  const columns = columnMappings[selectedTemplateId] ?? {};
  const canUseCsv = Boolean(csvSource && currentTemplate?.fields.some((field) => columns[field.key]));
  const usingCsv = useCsv && canUseCsv;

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
    enterEditor();
  }

  const handleCloseFile = useCallback(() => {
    closeTemplate();
    setPage('home');
    showToast('Modelo fechado.');
  }, [closeTemplate, showToast]);

  useKeyboardShortcuts({
    onPrint: () => {
      if (page === 'print') printSubmitForm.current?.requestSubmit();
      else openPrint();
    },
    onNextTemplate: nextTemplate,
    onCloseFile: handleCloseFile,
    onToggleHome: () => handleNavigate(page === 'home' ? 'editor' : 'home'),
    onToggleStudioMode: page === 'editor'
      ? () => designer.setStudioMode((prev) => (prev === 'print' ? 'design' : 'print'))
      : undefined,
    onToggleShortcutsModal: () => {
      setHasOpenedShortcuts(true);
      setIsShortcutsModalOpen((prev) => !prev);
    },
    onToggleLeftSidebar: page === 'editor' ? () => toggleEditorPanel('layers') : undefined,
    onToggleRightSidebar: page === 'editor' ? () => toggleEditorPanel('properties') : undefined,
    onToggleFocusMode: page === 'editor' ? handleToggleFocusMode : undefined,
    isModalOpen: isShortcutsModalOpen || isPrivacyModalOpen || catalogOpen,
    onCloseModal: () => {
      setIsShortcutsModalOpen(false);
      setIsPrivacyModalOpen(false);
      setCatalogOpen(false);
    },
  });

  const selectedField = currentTemplate?.fields.find((field) => field.key === designer.selectedFieldKey) ?? null;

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
              {page !== 'editor' && (
                <button type="button" className={styles.recoveryButton} onClick={handleExportStoredTemplates}>
                  Baixar dados armazenados para recuperação
                </button>
              )}
            </div>
          )}

          <div className={shellStyles.home}>
            <WorkspaceSidebar page={page} printerName={printerName} onNavigate={handleNavigate} focusMode={page === 'editor' && isFocusMode} />
            {page === 'home' ? (
              <HomeV2
                currentTemplate={currentTemplate}
                customTemplates={customTemplates}
                templates={templates}
                printerName={printerName}
                lastPrintJob={printJobs[printJobs.length - 1] ?? null}
                calibration={offset}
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
                    openPanels={editorPanels}
                    animatedPanel={animatedPanel}
                    isFocusMode={isFocusMode}
                    saveFailed={Boolean(saveError || storageError)}
                    onMode={designer.setStudioMode}
                    onField={designer.setSelectedFieldKey}
                    onTogglePanel={toggleEditorPanel}
                    onOpenModels={() => setCatalogOpen(true)}
                    onSave={() => {
                      if (!currentTemplate) return;
                      updateCurrentTemplate({});
                      showToast('Modelo salvo localmente.');
                    }}
                    onRecover={handleExportStoredTemplates}
                    onPreparePrint={() => openPrint()}
                    onCloseTemplate={handleCloseFile}
                    onToggleFocus={handleToggleFocusMode}
                    onOpenShortcuts={openShortcutsModal}
                    tools={currentTemplate && designer.studioMode === 'design' && (
                      <StudioFloatingDock
                        onAddField={designer.handleAddField}
                        canUndo={designer.canUndo}
                        canRedo={designer.canRedo}
                        onUndo={designer.handleUndo}
                        onRedo={designer.handleRedo}
                        selectedField={selectedField}
                        onDeleteSelected={selectedField ? () => designer.handleRemoveField(selectedField.key) : undefined}
                        onDuplicateSelected={selectedField ? () => designer.handleDuplicateField(selectedField) : undefined}
                        onToggleLockSelected={selectedField ? () => designer.handleToggleLockField(selectedField.key) : undefined}
                      />
                    )}
                    inspector={(
                      <InspectorPanel
                        currentTemplate={currentTemplate}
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
                        onExportTemplate={handleExportTemplate}
                        onImportTemplate={handleImportTemplate}
                        showToast={showToast}
                      />
                    )}
                  >
                    <StudioCanvas
                      coveredByPanel={!wideEditor && editorPanels.length > 0}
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
                      onSelectFieldKey={(key) => {
                        designer.setSelectedFieldKey(key);
                        if (key && wideEditor && !editorPanels.includes('properties')) {
                          setEditorPanels((panels) => [...panels, 'properties']);
                        }
                      }}
                      onRemoveField={designer.handleRemoveField}
                      onDuplicateField={designer.handleDuplicateField}
                      canUndo={designer.canUndo}
                      canRedo={designer.canRedo}
                      onUndo={designer.handleUndo}
                      onRedo={designer.handleRedo}
                      onInlineEditCommit={designer.handleInlineEditCommit}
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
                    canUseSource={canUseCsv}
                    submitFormRef={printSubmitForm}
                    onUseSource={setUseCsv}
                    onCopies={(copies) => handleChangeField(currentTemplate?.grid ? '_gridCopies' : '_thermalCopies', copies)}
                    onChooseModel={() => setCatalogOpen(true)}
                    onPrinters={() => setPage('printers')}
                    onData={() => setPage('data')}
                    adjustment={printAdjustment}
                    onAdjustment={setPrintAdjustment}
                    mediaSettings={currentTemplate && (
                      <>
                        <PaperMediaPanel selection={paperSelection} onChangeSelection={setPaperSelection}
                          documentDimensions={currentTemplate.dimensions}
                          isThermal={currentTemplate.category === 'thermal'} />
                        {currentTemplate.grid && !usingCsv && (
                          <SheetGridOptions grid={currentTemplate.grid} showCopies={false}
                            copies={Number(formData._gridCopies ?? currentTemplate.grid.rows * currentTemplate.grid.cols)}
                            startPosition={Number(formData._gridStartPosition ?? 0)}
                            hideSingleCopy={formData._hideSingleCopy !== false}
                            onChangeCopies={(copies) => handleChangeField('_gridCopies', copies)}
                            onChangeStartPosition={(position) => handleChangeField('_gridStartPosition', position)}
                            onChangeHideSingleCopy={(hide) => handleChangeField('_hideSingleCopy', hide)} />
                        )}
                      </>
                    )}
                    calibrationSettings={currentTemplate && (
                      <CalibrationPanel offset={offset} onChangeOffset={setOffset} templateName={currentTemplate.name}
                        printerName={printerName} onChangePrinterName={handleUpdatePrinterName} />
                    )}
                    colorSettings={currentTemplate && (
                      <ColorSettingsPanel adjustments={colorAdjustments} onChangeAdjustments={setColorAdjustments} />
                    )}
                    cropMarksSettings={currentTemplate && (
                      <CropMarksPanel settings={cropMarks} onChangeSettings={setCropMarks} hasGrid={Boolean(currentTemplate.grid)} />
                    )}
                    onPrint={requestTiragem}
                    renderPreview={(index) => (
                      <StudioCanvas template={currentTemplate} formData={index === null ? formData : getRecord(index)}
                        offset={offset} colorAdjustments={colorAdjustments} cropMarks={cropMarks}
                        onCreateTemplate={handleCreateNewBlankTemplate} onOpenHome={() => setPage('home')} />
                    )}
                  />
                )}
                {page === 'data' && <FonteDeDados source={csvSource} template={currentTemplate} mapping={columns}
                  onChooseModel={() => setCatalogOpen(true)}
                  onSource={(source) => { setCsvSource(source); setColumnMappings({}); setUseCsv(false); }}
                  onMap={(mapping) => setColumnMappings((previous) => ({ ...previous, [selectedTemplateId]: mapping }))}
                  onApply={(values) => {
                    setFormData((previous) => ({ ...previous, ...values }));
                    setUseCsv(false);
                    showToast('Registro aplicado aos dados da etiqueta.');
                    openPrint();
                  }}
                />}
                {page === 'printers' && <Impressoras printerName={printerName} hasTemplate={Boolean(currentTemplate)}
                  onSave={(name) => { handleUpdatePrinterName(name); showToast('Impressora de referência salva.'); }}
                  onCalibrate={() => openPrint('calibration')}
                  onTest={() => requestTiragem({ copies: 1, start: 1, end: 1, test: true })}
                />}
                {page === 'queue' && <FilaDeImpressao jobs={printJobs} paused={queuePaused} onPreparePrint={() => openPrint()}
                  onPause={() => setQueuePaused((previous) => !previous)}
                  onClear={() => setPrintJobs((previous) => previous.filter((job) => job.status !== 'opened' && job.status !== 'cancelled'))}
                  onCancel={(id) => setPrintJobs((previous) => previous.map((job) =>
                    job.id === id && job.status === 'queued' ? { ...job, status: 'cancelled' } : job))}
                  onPrioritize={(id) => setPrintJobs((previous) => [...previous.filter((job) => job.id === id), ...previous.filter((job) => job.id !== id)])}
                  onRetry={(job) => setPrintJobs((previous) => [...previous, { ...job, id: createSafeId('print'), time: Date.now(), status: 'queued' }])}
                />}
                {page === 'scripts' && <Scripts scripts={scripts} onChange={setScripts} />}
                {page === 'gs1' && <AssistenteGS1128 hasTemplate={Boolean(currentTemplate)} onInsert={(value) => insertAssistantField('gs1', value)} />}
                {page === 'rfid' && <AssistenteRFID hasTemplate={Boolean(currentTemplate)} onInsert={(value) => insertAssistantField('rfid', value)} />}
                {page === 'settings' && <Configuracoes onPrivacy={openPrivacyModal}
                  onPrinters={() => setPage('printers')} onShortcuts={openShortcutsModal} />}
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
              purpose={page === 'print' ? 'print' : 'edit'}
              onCreateTemplate={() => { setCatalogOpen(false); handleCreateNewBlankTemplate(); }}
              onSelectTemplate={(id) => {
                if (id !== selectedTemplateId) {
                  selectTemplate(id);
                  if (page === 'print') setPrintAdjustment(null);
                }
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
            {hasOpenedShortcuts && (
              <ShortcutsModal
                isOpen={isShortcutsModalOpen}
                onClose={() => setIsShortcutsModalOpen(false)}
              />
            )}

            {hasOpenedPrivacy && (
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

          <AnimatePresence mode="wait">
            {toastState && (
              <motion.div
                key={toastState.id}
                role="status"
                aria-live="polite"
                aria-atomic="true"
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { duration: DURATION.normal, ease: EASE_OUT },
                }}
                exit={{
                  opacity: 0,
                  y: 6,
                  scale: 0.99,
                  transition: { duration: DURATION.instant, ease: EASE_OUT },
                }}
                onPointerEnter={pauseToast}
                onPointerLeave={resumeToast}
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
