import { act, useEffect } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useTemplateCatalog, UseTemplateCatalogReturn } from '../useTemplateCatalog';
import { CustomTemplateDefinition } from '../../types/template';
import { webSettingsStore } from '../../infrastructure/web/settingsStore';

const sampleDef: CustomTemplateDefinition = {
  id: 'custom-test-1',
  name: 'Etiqueta Teste',
  category: 'thermal',
  description: 'Teste',
  dimensions: { widthMm: 100, heightMm: 50, orientation: 'landscape' },
  fields: [
    {
      key: 'email',
      label: 'E-mail',
      type: 'text',
      required: false,
      defaultValue: 'joao@empresa.com.br',
    },
  ],
};

let container: HTMLDivElement;
let root: Root;
let catalog: UseTemplateCatalogReturn;

function Harness() {
  const value = useTemplateCatalog();
  useEffect(() => {
    catalog = value;
  }, [value]);
  return null;
}

describe('useTemplateCatalog', () => {
  beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('saves, removes orphan offset on delete, and sanitizes PII in memory + storage', () => {
    act(() => root.render(<Harness />));

    act(() => {
      catalog.saveTemplate(sampleDef);
    });
    expect(catalog.customTemplates).toHaveLength(1);
    expect(catalog.selectedTemplateId).toBe('custom-test-1');

    act(() => {
      const fixed = catalog.sanitizeAllCustomTemplates();
      expect(fixed).toBeGreaterThan(0);
    });
    expect(catalog.customTemplates[0].fields[0].defaultValue).not.toBe('joao@empresa.com.br');

    webSettingsStore.setOffset('custom-test-1', { offsetX: 2, offsetY: 1 });
    act(() => {
      catalog.deleteTemplate('custom-test-1');
    });

    expect(catalog.customTemplates).toHaveLength(0);
    expect(localStorage.getItem('folium-offset-custom-test-1')).toBeNull();
  });
  it('reports a corrupt read and retains edits and recoverable bytes', () => {
    const key = 'folium-custom-templates';
    const raw = '[{"id":"modelo-incompleto"}]';
    localStorage.setItem(key, raw);
    act(() => root.render(<Harness />));

    expect(catalog.storageError?.raw).toBe(raw);
    act(() => { catalog.saveTemplate(sampleDef); });
    act(() => { catalog.updateCurrentTemplate({ name: 'Alterado em memória' }); });
    expect(catalog.currentTemplate?.name).toBe('Alterado em memória');
    expect(catalog.saveError).toBe(true);
    expect(localStorage.getItem(key)).toBe(raw);
  });

  it('keeps the active model and calibration on failed writes and deletes', () => {
    act(() => root.render(<Harness />));
    act(() => { catalog.saveTemplate(sampleDef); });
    webSettingsStore.setOffset(sampleDef.id, { offsetX: 2, offsetY: 1 });
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Cheio', 'QuotaExceededError');
    });
    try {
      act(() => { catalog.updateCurrentTemplate({ name: 'Alterado em memória' }); });
      expect(catalog.saveError).toBe(true);
      expect(catalog.currentTemplate?.name).toBe('Alterado em memória');
      act(() => { expect(catalog.deleteTemplate(sampleDef.id)).toBe(false); });
      expect(webSettingsStore.getOffset(sampleDef.id)).toEqual({ offsetX: 2, offsetY: 1 });
      expect(catalog.customTemplates).toHaveLength(1);
    } finally {
      write.mockRestore();
    }
    act(() => { catalog.updateCurrentTemplate({ name: 'Alteração salva' }); });
    expect(catalog.saveError).toBe(false);
    expect(catalog.currentTemplate?.name).toBe('Alteração salva');
  });

});
