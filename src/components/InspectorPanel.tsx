import React, { useState, useMemo, useEffect } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { Tabs } from 'radix-ui';
import { DURATION, EASE_OUT, SPRING_INDICATOR } from '../styles/motionTokens';
import {
  Edit3,
  FileText,
  Palette,
  Crosshair,
  RotateCcw,
  Download,
  Sliders,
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
  onExportTemplate?: (format: ExportFormat) => void;
  onImportTemplate?: (templateDef: CustomTemplateDefinition) => void;
  showToast?: (message: string) => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  currentTemplate,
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
  onExportTemplate,
  onImportTemplate,
  showToast,
}) => {
  const reduceMotion = useReducedMotion();
  const [internalTab, setInternalTab] = useState<InspectorTab>('data');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!confirmReset) return;
    const timer = setTimeout(() => setConfirmReset(false), 3000);
    return () => clearTimeout(timer);
  }, [confirmReset]);
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: InspectorTab) => {
    setInternalTab(tab);
    if (onChangeTab) onChangeTab(tab);
  };

  const selectedField = useMemo(() => {
    if (!currentTemplate || !selectedFieldKey) return null;
    return currentTemplate.fields.find((f) => f.key === selectedFieldKey) || null;
  }, [currentTemplate, selectedFieldKey]);

  return (
    <div className={styles.inspector}>
      <div className={styles.inner}>
        {studioMode === 'design' && currentTemplate ? (
          <DesignInspector
            currentTemplate={currentTemplate}
            selectedField={selectedField}
            onUpdateField={onUpdateField || (() => {})}
            onRemoveField={onRemoveField || (() => {})}
            onDuplicateField={onDuplicateField || (() => {})}
            onUpdateTemplateProps={onUpdateTemplateProps || (() => {})}
            onExportTemplate={onExportTemplate}
            onImportTemplate={onImportTemplate}
            showToast={showToast}
          />
        ) : (
          <Tabs.Root
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as InspectorTab)}
            style={{ display: 'flex', flexDirection: 'column', flex: 1, height: '100%', overflow: 'hidden' }}
          >
            <div className={styles.tabsHeader}>
              <LayoutGroup id="inspector-tabs">
                <Tabs.List
                  aria-label="Abas do Inspetor"
                  className={`${styles.tabsList} ${!currentTemplate ? styles.tabsListDisabled : ''}`}
                >
                  <Tabs.Trigger
                    id="tab-data"
                    value="data"
                    disabled={!currentTemplate}
                    className={styles.tabTrigger}
                  >
                    {currentTemplate && activeTab === 'data' && (
                      <motion.span
                        layoutId={reduceMotion ? undefined : 'inspector-tab-active'}
                        className={styles.tabActiveBg}
                        aria-hidden="true"
                        transition={reduceMotion ? { duration: DURATION.instant } : SPRING_INDICATOR}
                      />
                    )}
                    <Edit3 size={12} aria-hidden="true" />
                    <span>Dados</span>
                  </Tabs.Trigger>
                  <Tabs.Trigger
                    id="tab-media"
                    value="media"
                    disabled={!currentTemplate}
                    className={styles.tabTrigger}
                  >
                    {currentTemplate && activeTab === 'media' && (
                      <motion.span
                        layoutId={reduceMotion ? undefined : 'inspector-tab-active'}
                        className={styles.tabActiveBg}
                        aria-hidden="true"
                        transition={reduceMotion ? { duration: DURATION.instant } : SPRING_INDICATOR}
                      />
                    )}
                    <FileText size={12} aria-hidden="true" />
                    <span>Mídia</span>
                  </Tabs.Trigger>
                  <Tabs.Trigger
                    id="tab-colors"
                    value="colors"
                    disabled={!currentTemplate}
                    className={styles.tabTrigger}
                  >
                    {currentTemplate && activeTab === 'colors' && (
                      <motion.span
                        layoutId={reduceMotion ? undefined : 'inspector-tab-active'}
                        className={styles.tabActiveBg}
                        aria-hidden="true"
                        transition={reduceMotion ? { duration: DURATION.instant } : SPRING_INDICATOR}
                      />
                    )}
                    <Palette size={12} aria-hidden="true" />
                    <span>Cores</span>
                  </Tabs.Trigger>
                  <Tabs.Trigger
                    id="tab-calibration"
                    value="calibration"
                    disabled={!currentTemplate}
                    className={styles.tabTrigger}
                  >
                    {currentTemplate && activeTab === 'calibration' && (
                      <motion.span
                        layoutId={reduceMotion ? undefined : 'inspector-tab-active'}
                        className={styles.tabActiveBg}
                        aria-hidden="true"
                        transition={reduceMotion ? { duration: DURATION.instant } : SPRING_INDICATOR}
                      />
                    )}
                    <Crosshair size={12} aria-hidden="true" />
                    <span>Calibrar</span>
                  </Tabs.Trigger>
                </Tabs.List>
              </LayoutGroup>
            </div>

            <div className={styles.scrollBody}>
              {currentTemplate ? (
                <>
                  <Tabs.Content value="data" id="panel-data" className={styles.tabPanel}>
                    <motion.div
                      key="data-content"
                      className={styles.tabPanel}
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: DURATION.snappy, ease: EASE_OUT }}
                    >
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
                    </motion.div>
                  </Tabs.Content>

                  <Tabs.Content value="media" id="panel-media" className={styles.tabPanel}>
                    <motion.div
                      key="media-content"
                      className={styles.tabPanel}
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: DURATION.snappy, ease: EASE_OUT }}
                    >
                      <PaperMediaPanel
                        selection={paperSelection}
                        onChangeSelection={onChangePaperSelection}
                        documentDimensions={currentTemplate.dimensions}
                        isThermal={currentTemplate.category === 'thermal'}
                      />
                    </motion.div>
                  </Tabs.Content>

                  <Tabs.Content value="colors" id="panel-colors" className={styles.tabPanel}>
                    <motion.div
                      key="colors-content"
                      className={styles.tabPanel}
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: DURATION.snappy, ease: EASE_OUT }}
                    >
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
                    </motion.div>
                  </Tabs.Content>

                  <Tabs.Content value="calibration" id="panel-calibration" className={styles.tabPanel}>
                    <motion.div
                      key="calibration-content"
                      className={styles.tabPanel}
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: DURATION.snappy, ease: EASE_OUT }}
                    >
                      <CalibrationPanel
                        offset={offset}
                        onChangeOffset={onChangeOffset}
                        templateName={currentTemplate.name}
                        printerName={printerName}
                        onChangePrinterName={onChangePrinterName}
                      />
                    </motion.div>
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
                  title="Abre o diálogo do sistema para imprimir ou salvar como PDF"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>Imprimir / PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!confirmReset) {
                      setConfirmReset(true);
                      return;
                    }
                    setConfirmReset(false);
                    onResetForm();
                  }}
                  className={`btn-tactile fp-btn ${confirmReset ? 'fp-btn--danger' : 'fp-btn--secondary'}`}
                  title={confirmReset ? 'Clique novamente para confirmar o reset' : 'Restaurar dados padrão do modelo'}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>{confirmReset ? 'Confirmar reset' : 'Resetar'}</span>
                </button>
              </div>
            )}
          </Tabs.Root>
        )}
      </div>
    </div>
  );
};
