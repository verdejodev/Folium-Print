import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBlankTemplateDefinition } from '../../domain/template/templateFactory';
import { Template } from '../../types/template';
import { getDefaultFormData } from '../../templates';
import { createDynamicRenderer } from '../../utils/dynamicRenderer';
import { generatePrintableHtml } from './standalonePrint';
import { PrintableDocument } from './PrintableDocument';

function modelFor(category: 'thermal' | 'a4-sheet'): Template {
  const def = createBlankTemplateDefinition(category, 'Rótulo <Folium>');
  def.fields = [
    { key: 'text', label: 'Texto', type: 'text', required: true, defaultValue: 'Padrão <Folium>', xMm: 2, yMm: 2 },
    { key: 'barcode', label: 'Barras', type: 'barcode', required: true, defaultValue: 'ABC-123', xMm: 2, yMm: 15, widthMm: 46 },
    { key: 'qr', label: 'QR', type: 'qrcode', required: true, defaultValue: 'Folium local', xMm: 55, yMm: 15, widthMm: 20, heightMm: 20 },
    { key: 'svg', label: 'Marca', type: 'svg', required: false, svgContent: '<svg viewBox="0 0 10 10"><circle r="4" cx="5" cy="5"/></svg>', svgRotation: 90, xMm: 60, yMm: 2 },
  ];
  return { ...def, render: createDynamicRenderer(def) };
}

describe('standalone print HTML', () => {
  beforeEach(() => {
    // jsdom não implementa a medição de texto em canvas que JsBarcode usa.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      measureText: (value: string) => ({ width: 8 * value.length }),
    } as CanvasRenderingContext2D);
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });
  afterEach(() => vi.restoreAllMocks());

  it.each(['thermal', 'a4-sheet'] as const)('matches the print composition for %s', (category) => {
    const template = modelFor(category);
    const html = generatePrintableHtml(template);
    const exported = new DOMParser().parseFromString(html, 'text/html');
    const container = document.createElement('div');
    const root = createRoot(container);
    act(() => root.render(<PrintableDocument template={template} formData={getDefaultFormData(template)} offset={{ offsetX: 0, offsetY: 0 }} />));
    try {
      const page = exported.querySelector('.print-page');
      const printPage = container.querySelector('.print-page');
      expect(page?.textContent).toBe(printPage?.textContent);
      expect(page?.querySelectorAll('svg').length).toBe(category === 'thermal' ? 3 : 30);
      expect(page?.querySelectorAll('svg').length).toBe(printPage?.querySelectorAll('svg').length);
      expect(page?.querySelector('svg text')?.textContent).toBe('ABC-123');
      expect(page?.querySelector('svg circle')).not.toBeNull();
      expect(page?.querySelector('svg path')).not.toBeNull();
      expect(page?.querySelector('svg path')?.getAttribute('d')).toBe(printPage?.querySelector('svg path')?.getAttribute('d'));
      expect(page?.querySelector('[style*="rotate(90deg)"]')).not.toBeNull();
      expect(page?.querySelectorAll('[style*="0.2mm dashed"]').length).toBe(category === 'thermal' ? 0 : 10);
      expect(page?.querySelector('[style*="left:107mm"]') !== null).toBe(category === 'a4-sheet');
      expect(exported.title).toBe('Rótulo <Folium> - Folium Print');
      expect(html).toContain('Padrão &lt;Folium&gt;');
      expect(exported.querySelector('script, link')).toBeNull();
      expect(exported.querySelector('style')?.textContent).toContain('@page');
      expect(exported.querySelector('style')?.textContent).toContain('data:font/woff2;base64,');
    } finally {
      act(() => root.unmount());
    }
  });

  it.each([
    { index: 1, defaultValue: 'inválido', barcodeFormat: 'EAN13' as const, message: 'Código de barras' },
    { index: 2, defaultValue: 'a'.repeat(5000), message: 'Erro ao gerar QR Code' },
    { index: 2, defaultValue: '', message: 'QR Code vazio' },
  ])('reports an incomplete code generation as an error', ({ index, message, ...update }) => {
    const { render: _render, ...template } = modelFor('thermal');
    template.fields[index] = { ...template.fields[index], ...update };
    expect(() => generatePrintableHtml(template)).toThrow(message);
  });
});
