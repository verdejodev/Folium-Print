import { CustomTemplateDefinition } from '../types/template';
import { parseTemplateDefinition } from './templateValidation';

const STORAGE_KEY = 'folium-custom-templates';

export class TemplateStorageReadError extends Error {
  constructor(message: string, public readonly raw: string | null = null) {
    super(message);
    this.name = 'TemplateStorageReadError';
  }
}

export const readStoredTemplates = (): string | null => localStorage.getItem(STORAGE_KEY);

export const loadCustomTemplates = (): CustomTemplateDefinition[] => {
  let raw: string | null;
  try {
    raw = readStoredTemplates();
  } catch {
    throw new TemplateStorageReadError('O armazenamento local de modelos está inacessível.');
  }
  if (raw === null) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error();
    const ids = new Set<string>();
    return parsed.map((item: unknown) => {
      const definition = parseTemplateDefinition(item);
      if (ids.has(definition.id)) throw new Error();
      ids.add(definition.id);
      // Preserve propriedades de versões anteriores ou mais recentes ao regravar outros modelos.
      return { ...(item as CustomTemplateDefinition), isCustom: true };
    });
  } catch {
    throw new TemplateStorageReadError('Os modelos armazenados contêm dados inválidos.', raw);
  }
};

export const saveCustomTemplates = (definitions: CustomTemplateDefinition[]): void => {
  const stored = new Map(loadCustomTemplates().map((template) => [template.id, template]));
  for (const definition of definitions) {
    parseTemplateDefinition(definition);
    stored.set(definition.id, { ...definition, isCustom: true });
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...stored.values()]));
};

export const saveCustomTemplate = (definition: CustomTemplateDefinition): void => {
  saveCustomTemplates([definition]);
};

export const deleteCustomTemplate = (id: string): void => {
  const stored = loadCustomTemplates();
  const remaining = stored.filter((template) => template.id !== id);
  if (remaining.length !== stored.length) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
  }
};
