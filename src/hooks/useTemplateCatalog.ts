import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { Template, CustomTemplateDefinition } from '../types/template';
import { createDynamicRenderer } from '../utils/dynamicRenderer';
import { ALL_TEMPLATES } from '../templates';
import {
  loadCustomTemplates,
  saveCustomTemplate,
  deleteCustomTemplate,
} from '../utils/customTemplatesStorage';

export interface UseTemplateCatalogReturn {
  templates: Template[];
  saveError: boolean;
  customTemplates: Template[];
  selectedTemplateId: string;
  currentTemplate: Template | null;
  selectTemplate: (id: string) => void;
  closeTemplate: () => void;
  nextTemplate: () => void;
  saveTemplate: (def: CustomTemplateDefinition) => Template;
  updateCurrentTemplateFields: (fields: CustomTemplateDefinition['fields']) => void;
  updateCurrentTemplate: (updates: Partial<CustomTemplateDefinition>) => void;
  deleteTemplate: (id: string) => void;
}

/**
 * Hook modular para catálogo de modelos (built-in e personalizados)
 * Encapsula ciclo de templates, persistência e seleção ativa.
 */
export function useTemplateCatalog(
  onSelectCallback?: (template: Template) => void
): UseTemplateCatalogReturn {
  const [customTemplates, setCustomTemplates] = useState<Template[]>(() =>
    loadCustomTemplates()
  );

  const [saveError, setSaveError] = useState(false);
  const currentRef = useRef<Template | null>(null);
  const failedIds = useRef(new Set<string>());
  const templates = useMemo(() => {
    return [...ALL_TEMPLATES, ...customTemplates];
  }, [customTemplates]);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(() => {
    try {
      const savedLast = localStorage.getItem('folium-last-active-template');
      if (savedLast !== null) {
        if (!savedLast) {
          return '';
        }
        const list = loadCustomTemplates();
        const exists = list.some((t) => t.id === savedLast) || ALL_TEMPLATES.some((t) => t.id === savedLast);
        if (exists) {
          return savedLast;
        }
        return '';
      }
    } catch {}
    return '';
  });

  const currentTemplate = useMemo(() => {
    if (!selectedTemplateId) return null;
    return (
      templates.find((t) => t.id === selectedTemplateId) ||
      null
    );
  }, [templates, selectedTemplateId]);

  useEffect(() => { currentRef.current = currentTemplate; }, [currentTemplate]);

  const selectTemplate = useCallback(
    (id: string) => {
      currentRef.current = templates.find((t) => t.id === id) ?? null;
      setSaveError(failedIds.current.has(id));
      setSelectedTemplateId(id);
      try {
        localStorage.setItem('folium-last-active-template', id || '');
      } catch {}
      const found = templates.find((t) => t.id === id);
      if (found && onSelectCallback) {
        onSelectCallback(found);
      }
    },
    [templates, onSelectCallback]
  );

  const closeTemplate = useCallback(() => {
    setSelectedTemplateId('');
    try {
      localStorage.setItem('folium-last-active-template', '');
    } catch {}
  }, []);

  const nextTemplate = useCallback(() => {
    if (templates.length <= 1) return;
    const currentIndex = templates.findIndex((t) => t.id === selectedTemplateId);
    const nextIndex = (currentIndex + 1) % templates.length;
    selectTemplate(templates[nextIndex].id);
  }, [templates, selectedTemplateId, selectTemplate]);

  const saveTemplate = useCallback(
    (def: CustomTemplateDefinition): Template => {
      const saved = saveCustomTemplate(def);
      const updated = loadCustomTemplates();
      setCustomTemplates(updated);
      setSelectedTemplateId(saved.id);
      if (onSelectCallback) {
        onSelectCallback(saved);
      }
      return saved;
    },
    [onSelectCallback]
  );

  const updateCurrentTemplate = useCallback(
    (updates: Partial<CustomTemplateDefinition>) => {
      const current = currentRef.current;
      if (!current) return;
      const { render: _render, ...existing } = current;
      const isNewCopy = !current.isCustom;
      const def: CustomTemplateDefinition = {
        ...existing,
        ...updates,
        id: isNewCopy ? `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}` : current.id,
        name: isNewCopy ? `${current.name} (Personalizado)` : (updates.name ?? current.name),
        isCustom: true,
      };
      const updatedTemplate: Template = { ...def, render: createDynamicRenderer(def) };
      currentRef.current = updatedTemplate;
      setCustomTemplates((previous) => [...previous.filter((t) => t.id !== def.id), updatedTemplate]);
      if (isNewCopy) {
        setSelectedTemplateId(def.id);
        try { localStorage.setItem('folium-last-active-template', def.id); } catch { /* state remains available in memory */ }
      }
      try {
        saveCustomTemplate(def);
        failedIds.current.delete(def.id);
        setSaveError(false);
      } catch {
        failedIds.current.add(def.id);
        setSaveError(true);
      }
    },
    []
  );

  const updateCurrentTemplateFields = useCallback(
    (fields: CustomTemplateDefinition['fields']) => updateCurrentTemplate({ fields }),
    [updateCurrentTemplate]
  );

  const deleteTemplate = useCallback(
    (id: string) => {
      deleteCustomTemplate(id);
      const updated = loadCustomTemplates();
      setCustomTemplates(updated);
      if (selectedTemplateId === id) {
        closeTemplate();
      }
    },
    [selectedTemplateId, closeTemplate]
  );

  return {
    templates,
    saveError,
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
  };
}
