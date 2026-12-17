import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBlankTemplateDefinition } from '../../domain/template/templateFactory';
import {
  deleteCustomTemplate,
  loadCustomTemplates,
  readStoredTemplates,
  saveCustomTemplate,
  saveCustomTemplates,
  TemplateStorageReadError,
} from '../customTemplatesStorage';

const key = 'folium-custom-templates';
const model = createBlankTemplateDefinition('thermal');

describe('custom templates storage', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it.each(['', '{incompleto', '{}', 'null', '[null]', '[{"id":"modelo"}]', JSON.stringify([model, model])])(
    'preserves invalid stored data exactly (%s)',
    (raw) => {
      localStorage.setItem(key, raw);
      expect(loadCustomTemplates).toThrow(TemplateStorageReadError);
      expect(saveCustomTemplate.bind(null, model)).toThrow(TemplateStorageReadError);
      expect(() => deleteCustomTemplate(model.id)).toThrow(TemplateStorageReadError);
      expect(readStoredTemplates()).toBe(raw);
    }
  );

  it('attempts no write if storage is inaccessible', () => {
    const write = vi.spyOn(Storage.prototype, 'setItem');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Bloqueado', 'SecurityError');
    });
    expect(loadCustomTemplates).toThrow('inacessível');
    expect(() => saveCustomTemplate(model)).toThrow('inacessível');
    expect(() => deleteCustomTemplate(model.id)).toThrow('inacessível');
    expect(write).not.toHaveBeenCalled();
  });

  it('keeps the original bytes on write failure and merges on retry', () => {
    const original = JSON.stringify([{ ...model, legacyProperty: 'preservar' }]);
    localStorage.setItem(key, original);
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Cheio', 'QuotaExceededError');
    });
    const newModel = { ...model, id: 'novo' };
    expect(() => saveCustomTemplates([newModel])).toThrow('Cheio');
    expect(() => deleteCustomTemplate(model.id)).toThrow('Cheio');
    expect(readStoredTemplates()).toBe(original);
    write.mockRestore();
    saveCustomTemplate(newModel);
    expect(loadCustomTemplates()).toEqual([
      expect.objectContaining({ id: model.id, legacyProperty: 'preservar' }),
      expect.objectContaining({ id: 'novo' }),
    ]);
  });
});
