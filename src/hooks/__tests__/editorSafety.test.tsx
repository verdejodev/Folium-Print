import { act, useEffect } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useTemplateCatalog, UseTemplateCatalogReturn } from '../useTemplateCatalog';
import { useKeyboardShortcuts } from '../useKeyboardShortcuts';
import { ALL_TEMPLATES } from '../../templates';

vi.mock('../../templates', () => ({ ALL_TEMPLATES: [{
  id: 'native', name: 'Nativo', category: 'thermal', description: 'Original',
  dimensions: { widthMm: 80, heightMm: 50, orientation: 'landscape' },
  fields: [{ key: 'title', label: 'Título', type: 'text', required: false, xMm: 1 }],
  render: () => null,
}] }));

let container: HTMLDivElement;
let root: Root;
let catalog: UseTemplateCatalogReturn;

function CatalogHarness() {
  const value = useTemplateCatalog();
  useEffect(() => { catalog = value; }, [value]);
  return null;
}

function ShortcutHarness({ onPrint }: { onPrint: () => void }) {
  useKeyboardShortcuts({ onPrint, onNextTemplate: () => {}, onToggleShortcutsModal: () => {}, isModalOpen: false, onCloseModal: () => {} });
  return <input aria-label="Conteúdo" defaultValue="Texto preenchido" />;
}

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
  vi.restoreAllMocks();
});

describe('proteção do trabalho no editor', () => {
  it('cria uma cópia personalizada ao editar um modelo nativo', () => {
    act(() => root.render(<CatalogHarness />));
    const native = ALL_TEMPLATES[0];
    const originalX = native.fields[0].xMm;
    act(() => catalog.selectTemplate(native.id));
    act(() => catalog.updateCurrentTemplateFields([{ ...native.fields[0], xMm: 12.5 }, ...native.fields.slice(1)]));
    expect(catalog.currentTemplate?.id).not.toBe(native.id);
    expect(catalog.currentTemplate?.fields[0].xMm).toBe(12.5);
    expect(ALL_TEMPLATES[0].fields[0].xMm).toBe(originalX);
    expect(JSON.parse(localStorage.getItem('folium-custom-templates') || '[]')[0].id).toBe(catalog.currentTemplate?.id);
  });

  it('mantém a edição em memória e sinaliza falha ao gravar', () => {
    act(() => root.render(<CatalogHarness />));
    act(() => catalog.selectTemplate(ALL_TEMPLATES[0].id));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('sem espaço'); });
    act(() => catalog.updateCurrentTemplate({ description: 'Edição preservada' }));
    expect(catalog.saveError).toBe(true);
    expect(catalog.currentTemplate?.description).toBe('Edição preservada');
    vi.restoreAllMocks();
    act(() => catalog.updateCurrentTemplate({}));
    expect(catalog.saveError).toBe(false);
    expect(JSON.parse(localStorage.getItem('folium-custom-templates') || '[]')[0].description).toBe('Edição preservada');
  });

  it('não restaura o conteúdo ao pressionar Escape em um campo', () => {
    const onPrint = vi.fn();
    act(() => root.render(<ShortcutHarness onPrint={onPrint} />));
    const input = container.querySelector('input')!;
    input.focus();
    act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(input.value).toBe('Texto preenchido');
    expect(onPrint).not.toHaveBeenCalled();
  });
});
