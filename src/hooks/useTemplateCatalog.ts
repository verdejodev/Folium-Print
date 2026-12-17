import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { Template, CustomTemplateDefinition } from '../types/template';
import { createDynamicRenderer } from '../utils/dynamicRenderer';
import { ALL_TEMPLATES } from '../templates';
import {
  loadCustomTemplates,
  saveCustomTemplate,
  saveCustomTemplates,
  TemplateStorageReadError,
  deleteCustomTemplate,
} from '../utils/customTemplatesStorage';
import { webSettingsStore } from '../infrastructure/web/settingsStore';
import { createSafeId } from '../domain/template/templateFactory';
import { sanitizeTemplateDefinition } from '../utils/sanitization';

export interface UseTemplateCatalogReturn {
  templates: Template[];
  saveError: boolean;
  storageError: TemplateStorageReadError | null;
  customTemplates: Template[];
  selectedTemplateId: string;
  currentTemplate: Template | null;
  selectTemplate: (id: string) => void;
  closeTemplate: () => void;
  nextTemplate: () => void;
  saveTemplate: (def: CustomTemplateDefinition) => Template;
  updateCurrentTemplateFields: (fields: CustomTemplateDefinition['fields']) => void;
  updateCurrentTemplate: (updates: Partial<CustomTemplateDefinition>) => void;
  deleteTemplate: (id: string) => boolean;
  sanitizeAllCustomTemplates: () => number;
}

function hydrateTemplate(def: CustomTemplateDefinition): Template {
  return {
    ...def,
    isCustom: true,
    render: createDynamicRenderer(def),
  };
}

/**
 * Hook modular para catálogo de modelos (built-in e personalizados).
 * Encapsula ciclo de templates, persistência única no boot e seleção ativa.
 */
export function useTemplateCatalog(
  onSelectCallback?: (template: Template) => void
): UseTemplateCatalogReturn {
  const [initial] = useState(() => {
    try {
      return { templates: loadCustomTemplates().map(hydrateTemplate), error: null };
    } catch (error) {
      if (!(error instanceof TemplateStorageReadError)) throw error;
      return { templates: [], error };
    }
  });
  const [customTemplates, setCustomTemplates] = useState(initial.templates);
  const [storageError, setStorageError] = useState(initial.error);
  const [saveError, setSaveError] = useState(false);
  const currentRef = useRef<Template | null>(null);
  const failedIds = useRef(new Set<string>());
  const templates = useMemo(() => [...ALL_TEMPLATES, ...customTemplates], [customTemplates]);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(() => {
    const savedLast = webSettingsStore.getLastActiveTemplateId();
    if (!savedLast) return '';
    const exists =
      initial.templates.some((t) => t.id === savedLast) ||
      ALL_TEMPLATES.some((t) => t.id === savedLast);
    return exists ? savedLast : '';
  });

  const currentTemplate = useMemo(() => {
    if (!selectedTemplateId) return null;
    return templates.find((t) => t.id === selectedTemplateId) || null;
  }, [templates, selectedTemplateId]);

  useEffect(() => {
    currentRef.current = currentTemplate;
  }, [currentTemplate]);

  const selectTemplate = useCallback(
    (id: string) => {
      const found = templates.find((t) => t.id === id) ?? null;
      currentRef.current = found;
      setSaveError(failedIds.current.has(id));
      setSelectedTemplateId(id);
      webSettingsStore.setLastActiveTemplateId(id || '');
      if (found && onSelectCallback) {
        onSelectCallback(found);
      }
    },
    [templates, onSelectCallback]
  );

  const closeTemplate = useCallback(() => {
    currentRef.current = null;
    setSaveError(false);
    setSelectedTemplateId('');
    webSettingsStore.setLastActiveTemplateId('');
  }, []);

  const nextTemplate = useCallback(() => {
    if (templates.length <= 1) return;
    const currentIndex = templates.findIndex((t) => t.id === selectedTemplateId);
    const nextIndex = (currentIndex + 1) % templates.length;
    selectTemplate(templates[nextIndex].id);
  }, [templates, selectedTemplateId, selectTemplate]);

  const persistTemplate = useCallback((definition: CustomTemplateDefinition) => {
    try {
      saveCustomTemplate(definition);
      failedIds.current.delete(definition.id);
      setSaveError(false);
    } catch (error) {
      if (error instanceof TemplateStorageReadError) setStorageError(error);
      failedIds.current.add(definition.id);
      setSaveError(true);
    }
  }, []);

  const saveTemplate = useCallback(
    (def: CustomTemplateDefinition): Template => {
      const hydrated = hydrateTemplate(def);
      currentRef.current = hydrated;
      setCustomTemplates((prev) => [...prev.filter((t) => t.id !== def.id), hydrated]);
      setSelectedTemplateId(def.id);
      webSettingsStore.setLastActiveTemplateId(def.id);

      persistTemplate(def);

      if (onSelectCallback) {
        onSelectCallback(hydrated);
      }
      return hydrated;
    },
    [onSelectCallback, persistTemplate]
  );

  const updateCurrentTemplate = useCallback((updates: Partial<CustomTemplateDefinition>) => {
    const current = currentRef.current;
    if (!current) return;
    const { render: _render, ...existing } = current;
    void _render;
    const isNewCopy = !current.isCustom;
    const def: CustomTemplateDefinition = {
      ...existing,
      ...updates,
      id: isNewCopy ? createSafeId('custom') : current.id,
      name: isNewCopy ? `${current.name} (Personalizado)` : updates.name ?? current.name,
      isCustom: true,
    };
    const updatedTemplate = hydrateTemplate(def);
    currentRef.current = updatedTemplate;
    setCustomTemplates((previous) => [...previous.filter((t) => t.id !== def.id), updatedTemplate]);
    if (isNewCopy) {
      setSelectedTemplateId(def.id);
      webSettingsStore.setLastActiveTemplateId(def.id);
    }
    persistTemplate(def);
  }, [persistTemplate]);

  const updateCurrentTemplateFields = useCallback(
    (fields: CustomTemplateDefinition['fields']) => updateCurrentTemplate({ fields }),
    [updateCurrentTemplate]
  );

  const deleteTemplate = useCallback(
    (id: string) => {
      try {
        deleteCustomTemplate(id);
      } catch (error) {
        if (error instanceof TemplateStorageReadError) setStorageError(error);
        return false;
      }
      failedIds.current.delete(id);
      webSettingsStore.removeTemplateOffset(id);
      setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
      if (selectedTemplateId === id) {
        closeTemplate();
      }
      return true;
    },
    [selectedTemplateId, closeTemplate]
  );

  const sanitizeAllCustomTemplates = useCallback((): number => {
    let totalPiiFixed = 0;
    const changedDefinitions: CustomTemplateDefinition[] = [];
    const nextTemplates = customTemplates.map((tmpl) => {
      const { render: _render, ...cleanDef } = tmpl;
      const result = sanitizeTemplateDefinition(cleanDef);
      if (result.piiCount === 0) return tmpl;
      totalPiiFixed += result.piiCount;
      changedDefinitions.push(result.sanitized);
      return hydrateTemplate(result.sanitized);
    });
    if (changedDefinitions.length > 0) {
      try {
        saveCustomTemplates(changedDefinitions);
      } catch (error) {
        if (error instanceof TemplateStorageReadError) setStorageError(error);
        throw error;
      }
      for (const definition of changedDefinitions) failedIds.current.delete(definition.id);
      setSaveError(failedIds.current.has(selectedTemplateId));
      setCustomTemplates(nextTemplates);
    }
    return totalPiiFixed;
  }, [customTemplates, selectedTemplateId]);

  return {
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
  };
}
