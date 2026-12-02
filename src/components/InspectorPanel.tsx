import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Tabs } from 'radix-ui';
import {
  Edit3,
  FileText,
  Palette,
  Crosshair,
  RotateCcw,
  Download,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  Template,
  TemplateField,
  TemplateFormData,
  CalibrationOffset,
  ColorAdjustments,
  CropMarkSettings,
  FontWeightOption,
  CustomTemplateDefinition,
} from '../types/template';
import { DynamicForm } from './DynamicForm';
import { SheetGridOptions } from './SheetGridOptions';
import { ThermalCopiesOptions } from './ThermalCopiesOptions';
import { PaperMediaPanel, PaperSelection } from './PaperMediaPanel';
import { ColorSettingsPanel } from './ColorSettingsPanel';
import { CropMarksPanel } from './CropMarksPanel';
import { CalibrationPanel } from './CalibrationPanel';
import { DesignInspector } from './DesignInspector';
import { ExportFormat } from '../utils/templateFileIO';
import styles from '../styles/inspector.module.css';

export type InspectorTab = 'data' | 'media' | 'colors' | 'calibration';

interface InspectorPanelProps {
  currentTemplate: Template | null;
  isOpen: boolean;
  activeTab?: InspectorTab;
  onChangeTab?: (tab: InspectorTab) => void;
  formData: TemplateFormData;
  offset: CalibrationOffset;
  colorAdjustments: ColorAdjustments;
  cropMarks: CropMarkSettings;
  paperSelection: PaperSelection;
  firstInputRef?: React.RefObject<HTMLInputElement>;
  onChangeField: (key: string, value: string | number | boolean) => void;
  onChangeFieldWeight?: (key: string, weight: FontWeightOption) => void;
  onChangeCopies: (copies: number) => void;
  onChangeStartPosition: (startPosition: number) => void;
  onChangeOffset: (offset: CalibrationOffset) => void;
  onChangeColorAdjustments: (adjustments: ColorAdjustments) => void;
  onChangeCropMarks: (settings: CropMarkSettings) => void;
  onChangePaperSelection: (selection: PaperSelection) => void;
  onResetForm: () => void;
  onExportPdf: () => void;
  printerName?: string;
  onChangePrinterName?: (name: string) => void;
  studioMode?: 'print' | 'design';
  selectedFieldKey?: string | null;
  onUpdateField?: (key: string, updates: Partial<TemplateField>) => void;
  onRemoveField?: (key: string) => void;
  onDuplicateField?: (field: TemplateField) => void;
  onUpdateTemplateProps?: (updates: Partial<Template>) => void;
  onSaveTemplate?: () => void;
  hasUnsavedChanges?: boolean;
  onExportTemplate?: (format: ExportFormat) => void;
  onImportTemplate?: (templateDef: CustomTemplateDefinition) => void;
  showToast?: (message: string) => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  currentTemplate,
  isOpen,
  activeTab: controlledTab,
  onChangeTab,
  formData,
  offset,
  colorAdjustments,
  cropMarks,
  paperSelection,
  firstInputRef,
  onChangeField,
  onChangeFieldWeight,
  onChangeCopies,
  onChangeStartPosition,
  onChangeOffset,
  onChangeColorAdjustments,
  onChangeCropMarks,
  onChangePaperSelection,
  onResetForm,
  onExportPdf,
  printerName,
  onChangePrinterName,
  studioMode = 'print',
  selectedFieldKey,
  onUpdateField,
  onRemoveField,
  onDuplicateField,
  onUpdateTemplateProps,
  onSaveTemplate,
  hasUnsavedChanges = false,
  onExportTemplate,
  onImportTemplate,
  showToast,
}) => {
  const [internalTab, setInternalTab] = useState<InspectorTab>('data');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: InspectorTab) => {
    setInternalTab(tab);
    if (onChangeTab) onChangeTab(tab);
  };

  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (asideRef.current) {
      (asideRef.current as HTMLElement & { inert: boolean }).inert = !isOpen;
    }
  }, [isOpen]);

  const selectedField = useMemo(() => {
    if (!currentTemplate || !selectedFieldKey) return null;
    return currentTemplate.fields.find((f) => f.key === selectedFieldKey) || null;
  }, [currentTemplate, selectedFieldKey]);

  return (
    <aside
      ref={asideRef}
      aria-label="Inspetor de Configurações"
      aria-hidden={!isOpen}
      className={`${styles.aside} ${isOpen ? styles.asideOpen : styles.asideClosed}`}
    >
      <div className={styles.inner}>
        {studioMode === 'design' && currentTemplate ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            <div className={styles.designHeader}>
              <span className={styles.designTitle}>
                <Sparkles size={14} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
                <span>Inspetor de Design</span>
              </span>
              <span className="fp-badge">{selectedField ? 'Elemento' : 'Modelo'}</span>
            </div>

            <DesignInspector
              currentTemplate={currentTemplate}
              selectedField={selectedField}
              onUpdateField={onUpdateField || (() => {})}
              onRemoveField={onRemoveField || (() => {})}
              onDuplicateField={onDuplicateField || (() => {})}
              onUpdateTemplateProps={onUpdateTemplateProps || (() => {})}
              onSaveTemplate={onSaveTemplate || (() => {})}
              hasUnsavedChanges={hasUnsavedChanges}
              isCustom={!!currentTemplate.isCustom}
              onExportTemplate={onExportTemplate}
              onImportTemplate={onImportTemplate}
              showToast={showToast}
            />
          </div>
        ) : (
          <Tabs.Root
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as InspectorTab)}
            style={{ display: 'flex', flexDirection: 'column', flex: 1, height: '100%', overflow: 'hidden' }}
          >
            <div className={styles.tabsHeader}>
              <Tabs.List
                aria-label="Abas do Inspetor"
                className={`${styles.tabsList} ${!currentTemplate ? styles.tabsListDisabled : ''}`}
              >
                <Tabs.Trigger
                  id="tab-data"
                  value="data"
                  disabled={!currentTemplate}
                  className={`btn-tactile ${styles.tabTrigger}`}
                >
                  <Edit3 size={12} aria-hidden="true" />
                  <span>Dados</span>
                </Tabs.Trigger>
                <Tabs.Trigger
                  id="tab-media"
                  value="media"
                  disabled={!currentTemplate}
                  className={`btn-tactile ${styles.tabTrigger}`}
                >
                  <FileText size={12} aria-hidden="true" />
                  <span>Mídia</span>
                </Tabs.Trigger>
                <Tabs.Trigger
                  id="tab-colors"
                  value="colors"
                  disabled={!currentTemplate}
                  className={`btn-tactile ${styles.tabTrigger}`}
                >
                  <Palette size={12} aria-hidden="true" />
                  <span>Cores</span>
                </Tabs.Trigger>
                <Tabs.Trigger
                  id="tab-calibration"
                  value="calibration"
                  disabled={!currentTemplate}
                  className={`btn-tactile ${styles.tabTrigger}`}
                >
                  <Crosshair size={12} aria-hidden="true" />
                  <span>Calibrar</span>
                </Tabs.Trigger>
              </Tabs.List>
            </div>

            <div className={styles.scrollBody}>
              {currentTemplate ? (
                <>
                  <Tabs.Content value="data" id="panel-data" className={styles.tabPanel}>
                    <DynamicForm
                      fields={currentTemplate.fields}
                      formData={formData}
                      defaultFontWeight={currentTemplate.defaultFontWeight}
                      onChangeField={onChangeField}
                      onChangeFieldWeight={onChangeFieldWeight}
                      firstInputRef={firstInputRef}
                    />

                    {currentTemplate.grid ? (
                      <SheetGridOptions
                        grid={currentTemplate.grid}
                        copies={Number(formData._gridCopies ?? currentTemplate.grid.rows * currentTemplate.grid.cols)}
                        startPosition={Number(formData._gridStartPosition ?? 0)}
                        hideSingleCopy={formData._hideSingleCopy !== false}
                        onChangeCopies={onChangeCopies}
                        onChangeStartPosition={onChangeStartPosition}
                        onChangeHideSingleCopy={(hide) => onChangeField('_hideSingleCopy', hide)}
                      />
                    ) : (
                      <ThermalCopiesOptions
                        copies={Number(formData._thermalCopies ?? 1)}
                        hideSingleCopy={formData._hideSingleCopy !== false}
                        onChangeCopies={(copies) => onChangeField('_thermalCopies', copies)}
                        onChangeHideSingleCopy={(hide) => onChangeField('_hideSingleCopy', hide)}
                      />
                    )}
                  </Tabs.Content>

                  <Tabs.Content value="media" id="panel-media" className={styles.tabPanel}>
                    <PaperMediaPanel
                      selection={paperSelection}
                      onChangeSelection={onChangePaperSelection}
                      documentDimensions={currentTemplate.dimensions}
                    />
                  </Tabs.Content>

                  <Tabs.Content value="colors" id="panel-colors" className={styles.tabPanel}>
                    <ColorSettingsPanel
                      adjustments={colorAdjustments}
                      onChangeAdjustments={onChangeColorAdjustments}
                    />
                    <hr className={styles.divider} />
                    <CropMarksPanel
                      settings={cropMarks}
                      onChangeSettings={onChangeCropMarks}
                      hasGrid={!!currentTemplate.grid}
                    />
                  </Tabs.Content>

                  <Tabs.Content value="calibration" id="panel-calibration" className={styles.tabPanel}>
                    <CalibrationPanel
                      offset={offset}
                      onChangeOffset={onChangeOffset}
                      templateName={currentTemplate.name}
                      printerName={printerName}
                      onChangePrinterName={onChangePrinterName}
                    />
                  </Tabs.Content>
                </>
              ) : (
                <div className={styles.emptyPanel}>
                  <div className={styles.emptyIcon}>
                    <Sliders size={18} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className={styles.emptyTitle}>Inspetor Inativo</h2>
                    <p className={styles.emptyDesc}>
                      Selecione ou crie um modelo para preencher campos, escolher substratos e calibrar medidas.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {currentTemplate && (
              <div className={styles.footerActions}>
                <button
                  type="button"
                  onClick={onExportPdf}
                  className="btn-tactile fp-btn fp-btn--secondary"
                  title="Exportar documento como PDF"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>Salvar PDF</span>
                </button>

                <button
                  type="button"
                  onClick={onResetForm}
                  className="btn-tactile fp-btn fp-btn--secondary"
                  title="Restaurar dados padrão do modelo"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Resetar</span>
                </button>
              </div>
            )}
          </Tabs.Root>
        )}
      </div>
    </aside>
  );
};
