import { useState, useReducer, useCallback } from 'react';
import {
  CustomTemplateDefinition,
  FieldType,
  FontWeightOption,
  Template,
  TemplateField,
  TemplateFormData,
} from '../types/template';
import {
  INITIAL_HISTORY_STATE,
  templateHistoryReducer,
} from '../domain/template/historyReducer';
import { createDefaultField, duplicateField } from '../domain/template/templateFactory';

interface UseTemplateDesignerOptions {
  currentTemplate: Template | null;
  formData: TemplateFormData;
  setFormData: React.Dispatch<React.SetStateAction<TemplateFormData>>;
  updateCurrentTemplate: (updates: Partial<CustomTemplateDefinition>) => void;
  updateCurrentTemplateFields: (fields: TemplateField[]) => void;
  showToast: (message: string) => void;
}

function toDefinition(template: Template): CustomTemplateDefinition {
  const { render: _render, ...def } = template;
  void _render;
  return def;
}

export function useTemplateDesigner({
  currentTemplate,
  formData,
  setFormData,
  updateCurrentTemplate,
  updateCurrentTemplateFields,
  showToast,
}: UseTemplateDesignerOptions) {
  const [studioMode, setStudioMode] = useState<'print' | 'design'>('print');
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);
  const [historyState, dispatchHistory] = useReducer(
    templateHistoryReducer,
    INITIAL_HISTORY_STATE
  );

  const initHistoryForTemplate = useCallback(
    (template: Template | null, nextFormData: TemplateFormData) => {
      setSelectedFieldKey(null);
      dispatchHistory({
        type: 'INIT',
        template: template ? toDefinition(template) : null,
        formData: nextFormData,
      });
    },
    []
  );

  const pushSnapshot = useCallback(
    (nextFields: TemplateField[], updates: Partial<Template> = {}, nextFormData?: TemplateFormData) => {
      if (!currentTemplate) return;
      const base = toDefinition(currentTemplate);
      const { render: _r, ...cleanUpdates } = updates as Partial<Template> & { render?: unknown };
      void _r;
      dispatchHistory({
        type: 'PUSH',
        template: { ...base, ...cleanUpdates, fields: nextFields },
        formData: nextFormData ?? formData,
      });
    },
    [currentTemplate, formData]
  );

  const canUndo = historyState.index > 0;
  const canRedo = historyState.index >= 0 && historyState.index < historyState.stack.length - 1;

  const handleUndo = useCallback(() => {
    if (!canUndo || !currentTemplate) return;
    const target = historyState.stack[historyState.index - 1];
    dispatchHistory({ type: 'UNDO' });
    const { id: _id, isCustom: _isCustom, ...updates } = target.template;
    void _id;
    void _isCustom;
    if (!target.template.isCustom) updates.name = currentTemplate.name;
    updateCurrentTemplate(updates);
    setFormData(target.formData);
    showToast('Ação desfeita.');
  }, [canUndo, currentTemplate, historyState, updateCurrentTemplate, setFormData, showToast]);

  const handleRedo = useCallback(() => {
    if (!canRedo || !currentTemplate) return;
    const target = historyState.stack[historyState.index + 1];
    dispatchHistory({ type: 'REDO' });
    const { id: _id, isCustom: _isCustom, ...updates } = target.template;
    void _id;
    void _isCustom;
    if (!target.template.isCustom) updates.name = currentTemplate.name;
    updateCurrentTemplate(updates);
    setFormData(target.formData);
    showToast('Ação refeita.');
  }, [canRedo, currentTemplate, historyState, updateCurrentTemplate, setFormData, showToast]);

  const handleChangeFieldWeight = useCallback(
    (fieldKey: string, weight: FontWeightOption) => {
      if (!currentTemplate) return;
      const updatedFields = currentTemplate.fields.map((f) =>
        f.key === fieldKey ? { ...f, fontWeight: weight } : f
      );
      pushSnapshot(updatedFields);
      updateCurrentTemplateFields(updatedFields);
    },
    [currentTemplate, updateCurrentTemplateFields, pushSnapshot]
  );

  const handleAddField = useCallback(
    (type: FieldType, extra?: Partial<TemplateField>) => {
      if (!currentTemplate) return;
      const created = { ...createDefaultField(type, currentTemplate), ...extra };
      const nextFields = [...currentTemplate.fields, created];
      updateCurrentTemplateFields(nextFields);
      pushSnapshot(nextFields);
      setSelectedFieldKey(created.key);
      showToast(`Elemento "${created.label}" adicionado`);
    },
    [currentTemplate, updateCurrentTemplateFields, pushSnapshot, showToast]
  );

  const handleRemoveField = useCallback(
    (key: string) => {
      if (!currentTemplate || currentTemplate.fields.length <= 1) {
        showToast('O modelo precisa ter pelo menos um elemento.');
        return;
      }
      const nextFields = currentTemplate.fields.filter((f) => f.key !== key);
      updateCurrentTemplateFields(nextFields);
      pushSnapshot(nextFields);
      if (selectedFieldKey === key) {
        setSelectedFieldKey(nextFields[0]?.key || null);
      }
      showToast('Elemento removido.');
    },
    [currentTemplate, selectedFieldKey, updateCurrentTemplateFields, pushSnapshot, showToast]
  );

  const handleDuplicateField = useCallback(
    (field: TemplateField) => {
      if (!currentTemplate) return;
      const duplicated = duplicateField(field, currentTemplate);
      const nextFields = [...currentTemplate.fields, duplicated];
      updateCurrentTemplateFields(nextFields);
      pushSnapshot(nextFields);
      setSelectedFieldKey(duplicated.key);
      showToast('Elemento duplicado.');
    },
    [currentTemplate, updateCurrentTemplateFields, pushSnapshot, showToast]
  );

  const handleToggleLockField = useCallback(
    (key: string) => {
      if (!currentTemplate) return;
      const nextFields = currentTemplate.fields.map((f) =>
        f.key === key ? { ...f, locked: !f.locked } : f
      );
      updateCurrentTemplateFields(nextFields);
      pushSnapshot(nextFields);
    },
    [currentTemplate, updateCurrentTemplateFields, pushSnapshot]
  );

  const handleUpdateField = useCallback(
    (key: string, updates: Partial<TemplateField>) => {
      const field = currentTemplate?.fields.find((field) => field.key === key);
      if (!currentTemplate || !field) return;
      const nextFields = currentTemplate.fields.map((field) =>
        field.key === key ? { ...field, ...updates } : field
      );
      const usesPreviousDefault = formData[key] === (field.defaultValue ?? '');
      const nextFormData = updates.defaultValue !== undefined && usesPreviousDefault
        ? { ...formData, [key]: updates.defaultValue }
        : formData;
      updateCurrentTemplateFields(nextFields);
      if (nextFormData !== formData) setFormData(nextFormData);
      pushSnapshot(nextFields, {}, nextFormData);
    },
    [currentTemplate, formData, setFormData, updateCurrentTemplateFields, pushSnapshot]
  );

  const handleUpdateTemplateProps = useCallback(
    (updates: Partial<Template>) => {
      if (!currentTemplate) return;
      pushSnapshot(currentTemplate.fields, updates);
      updateCurrentTemplate(updates);
    },
    [currentTemplate, updateCurrentTemplate, pushSnapshot]
  );

  const handleInlineEditCommit = useCallback(
    (key: string, val: string) => {
      if (!currentTemplate) return;
      const nextFields = currentTemplate.fields.map((f) =>
        f.key === key ? { ...f, defaultValue: val } : f
      );
      const nextFormData = { ...formData, [key]: val };
      updateCurrentTemplateFields(nextFields);
      setFormData(nextFormData);
      pushSnapshot(nextFields, {}, nextFormData);
    },
    [currentTemplate, formData, updateCurrentTemplateFields, setFormData, pushSnapshot]
  );

  return {
    studioMode,
    setStudioMode,
    selectedFieldKey,
    setSelectedFieldKey,
    canUndo,
    canRedo,
    initHistoryForTemplate,
    pushSnapshot,
    handleUndo,
    handleRedo,
    handleChangeFieldWeight,
    handleAddField,
    handleRemoveField,
    handleDuplicateField,
    handleToggleLockField,
    handleUpdateField,
    handleUpdateTemplateProps,
    handleInlineEditCommit,
  };
}
