import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBlankTemplateDefinition } from '../../domain/template/templateFactory';
import { Template } from '../../types/template';
import { getDefaultFormData } from '../../templates';
import { createDynamicRenderer } from '../../utils/dynamicRenderer';
import { generatePrintableHtml } from './standalonePrint';
import { PrintableDocument } from './PrintableDocument';
import { generateCropMarksSvg } from '../../utils/cropMarksGenerator';
import { TemplateRenderer } from '../canvas/TemplateRenderer';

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
      expect(page?.querySelectorAll('[style*="0.2mm dashed"]').length).toBe(0);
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

  it('renders the optional QR label inside its existing print box', () => {
    const template = modelFor('thermal');
    template.fields[2] = { ...template.fields[2], label: 'Leia o código', showLabel: true, fontSizePt: 11 };
    const exported = new DOMParser().parseFromString(generatePrintableHtml(template), 'text/html');
    const field = exported.querySelector('.print-page [style*="left:55mm"]');
    const caption = field?.querySelector('span');

    expect(field?.getAttribute('style')).toContain('height:20mm');
    expect(field?.querySelector('svg path')).not.toBeNull();
    expect(caption?.textContent).toBe('Leia o código');
    expect(caption?.style.fontSize).toBe('11pt');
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

  it('keeps grid guides in preview only, omits empty codes in non-preview print, and keeps crop marks inside printable bounds when bleed=0', () => {
    const a4Template = modelFor('a4-sheet');
    const previewContainer = document.createElement('div');
    const previewRoot = createRoot(previewContainer);
    act(() =>
      previewRoot.render(
        <TemplateRenderer
          template={a4Template}
          data={getDefaultFormData(a4Template)}
          isPreview={true}
        />
      )
    );
    expect(previewContainer.querySelectorAll('[style*="0.2mm dashed"]').length).toBe(10);
    act(() => previewRoot.unmount());

    const emptyThermal = modelFor('thermal');
    emptyThermal.fields[1] = { ...emptyThermal.fields[1], defaultValue: '' };
    emptyThermal.fields[2] = { ...emptyThermal.fields[2], defaultValue: '' };
    const printContainer = document.createElement('div');
    const printRoot = createRoot(printContainer);
    act(() =>
      printRoot.render(
        <TemplateRenderer
          template={emptyThermal}
          data={{}}
          isPreview={false}
        />
      )
    );
    expect(printContainer.textContent).not.toContain('00000');
    expect(printContainer.textContent).not.toContain('000000');
    act(() => printRoot.unmount());

    const marksSvg = generateCropMarksSvg({
      widthMm: 100,
      heightMm: 50,
      settings: { enabled: true, bleedMm: 0, showRegistrationMarks: false, showGridMarks: false, markLengthMm: 4 },
    });
    const parsedMarks = new DOMParser().parseFromString(marksSvg, 'image/svg+xml');
    const lines = [...parsedMarks.querySelectorAll('line')];
    expect(lines.length).toBe(8);
    lines.forEach((line) => {
      const x1 = Number(line.getAttribute('x1'));
      const y1 = Number(line.getAttribute('y1'));
      const x2 = Number(line.getAttribute('x2'));
      const y2 = Number(line.getAttribute('y2'));
      expect(x1).toBeGreaterThanOrEqual(0);
      expect(x2).toBeLessThanOrEqual(100);
      expect(y1).toBeGreaterThanOrEqual(0);
      expect(y2).toBeLessThanOrEqual(50);
    });
  });
});
