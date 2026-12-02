import React from 'react';
import { Template, TemplateField, CustomTemplateDefinition } from '../types/template';
import { ExportFormat } from '../utils/templateFileIO';
import { useTemplateImport } from '../hooks/useTemplateImport';
import { FieldPropertiesSection } from '../features/inspector/FieldPropertiesSection';
import { TemplatePropertiesSection } from '../features/inspector/TemplatePropertiesSection';
import { TemplatePersistenceFooter } from '../features/inspector/TemplatePersistenceFooter';

interface DesignInspectorProps {
  currentTemplate: Template;
  selectedField: TemplateField | null;
  onUpdateField: (key: string, updates: Partial<TemplateField>) => void;
  onRemoveField: (key: string) => void;
  onDuplicateField: (field: TemplateField) => void;
  onUpdateTemplateProps: (updates: Partial<Template>) => void;
  onSaveTemplate: () => void;
  hasUnsavedChanges: boolean;
  isCustom: boolean;
  onExportTemplate?: (format: ExportFormat) => void;
  onImportTemplate?: (templateDef: CustomTemplateDefinition) => void;
  showToast?: (message: string) => void;
}

export const DesignInspector: React.FC<DesignInspectorProps> = ({
  currentTemplate,
  selectedField,
  onUpdateField,
  onRemoveField,
  onDuplicateField,
  onUpdateTemplateProps,
  onSaveTemplate,
  hasUnsavedChanges,
  isCustom,
  onExportTemplate,
  onImportTemplate,
  showToast,
}) => {
  const handleImportFile = useTemplateImport({
    onImportSuccess: (def) => onImportTemplate?.(def),
    showToast: (msg) => showToast?.(msg),
  });

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', userSelect: 'none', background: 'var(--surface-card)' }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {selectedField ? (
          <FieldPropertiesSection
            selectedField={selectedField}
            onUpdateField={onUpdateField}
            onRemoveField={onRemoveField}
            onDuplicateField={onDuplicateField}
          />
        ) : (
          <TemplatePropertiesSection
            currentTemplate={currentTemplate}
            onUpdateTemplateProps={onUpdateTemplateProps}
            onExportTemplate={onExportTemplate}
            onImportFile={handleImportFile}
          />
        )}
      </div>

      <TemplatePersistenceFooter
        hasUnsavedChanges={hasUnsavedChanges}
        isCustom={isCustom}
        onSaveTemplate={onSaveTemplate}
      />
    </div>
  );
};
