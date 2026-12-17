import { describe, it, expect, vi } from 'vitest';
import { exportTemplateAsFile, importTemplateFromFile } from '../templateFileIO';
import { generatePrintableHtml } from '../../features/printing/standalonePrint';
import * as fileAdapter from '../../infrastructure/web/webFileAdapter';
import { CustomTemplateDefinition } from '../../types/template';

describe('generatePrintableHtml', () => {
  it('escapes HTML in template name and field contents and sanitizes backgroundSvg', () => {
    const maliciousTemplate: CustomTemplateDefinition = {
      id: 'tmpl-xss',
      name: '</title><script>alert("name")</script>',
      category: 'thermal',
      description: 'Test',
      dimensions: { widthMm: 100, heightMm: 50, orientation: 'landscape' },
      backgroundSvg:
        '<svg viewBox="0 0 100 50"><script>alert("svg")</script><rect width="100" height="50" onload="alert(1)" /></svg>',
      fields: [
        {
          key: 'campo1',
          label: '<b>Label</b>',
          type: 'text',
          required: true,
          defaultValue: '<img src=x onerror=alert("field")>',
          textAlign: 'left',
        },
      ],
    };

    const html = generatePrintableHtml(maliciousTemplate);
    expect(html).not.toContain('<script>alert("name")</script>');
    expect(html).not.toContain('<script>alert("svg")</script>');
    expect(html).not.toContain('<img src=x onerror=alert("field")>');
    expect(html).not.toContain('onload="alert(1)"');
    expect(html).toContain('&lt;script&gt;alert(&quot;name&quot;)&lt;/script&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(&quot;field&quot;)&gt;');
  });
});

describe('importTemplateFromFile', () => {
  it('preserves grid, defaultFontWeight, backgroundSvg styles and sanitizes field.svgContent', async () => {
    const payload: CustomTemplateDefinition = {
      id: 'custom-1',
      name: 'Folha A4 Completa',
      category: 'a4-sheet',
      description: 'Teste round-trip',
      dimensions: { widthMm: 210, heightMm: 297, orientation: 'portrait' },
      defaultFontWeight: 'bold',
      grid: {
        rows: 5,
        cols: 2,
        marginTopMm: 10,
        marginLeftMm: 8,
        gapX: 4,
        gapY: 2,
        labelWidthMm: 95,
        labelHeightMm: 54,
      },
      backgroundSvgFill: '#3a86ff',
      backgroundSvgOpacity: 0.5,
      backgroundSvgRotation: 90,
      fields: [
        {
          key: 'icone',
          label: 'Ícone',
          type: 'svg',
          required: false,
          svgContent: '<svg viewBox="0 0 24 24"><script>alert(1)</script><path d="M0 0h10v10H0z" onclick="alert(2)"/></svg>',
        },
      ],
    };

    const file = new File([JSON.stringify(payload)], 'modelo.folium', { type: 'application/json' });
    const result = await importTemplateFromFile(file);

    expect(result.success).toBe(true);
    if (!result.success) throw new Error(result.error);
    expect(result.data?.category).toBe('a4-sheet');
    expect(result.data?.defaultFontWeight).toBe('bold');
    expect(result.data?.grid?.rows).toBe(5);
    expect(result.data?.backgroundSvgFill).toBe('#3a86ff');
    expect(result.data?.backgroundSvgOpacity).toBe(0.5);
    expect(result.data?.backgroundSvgRotation).toBe(90);
    expect(result.data?.fields?.[0].svgContent).not.toContain('<script>');
    expect(result.data?.fields?.[0].svgContent).not.toContain('onclick');
  });
});

const thermal: CustomTemplateDefinition = {
  id: 'thermal-1',
  name: 'Etiqueta térmica',
  description: 'Teste de arquivo',
  category: 'thermal',
  dimensions: { widthMm: 72.5, heightMm: 35, orientation: 'landscape' },
  fields: [{
    key: 'quantidade', label: 'Quantidade', type: 'number', required: false,
    defaultValue: 0, min: 0, max: 100, step: 0.5, xMm: -1, yMm: 2, autoScaleFont: false,
  }],
  backgroundSvgFlipV: false,
  isCustom: true,
};

const grid = {
  rows: 2, cols: 2, marginTopMm: 8, marginLeftMm: 10, marginRightMm: 10, marginBottomMm: 8,
  labelWidthMm: 95, labelHeightMm: 60, gapX: 0, gapY: 2,
};
const sheet: CustomTemplateDefinition = {
  ...thermal,
  name: 'Folha matricial',
  category: 'a4-sheet',
  dimensions: { widthMm: 210, heightMm: 297, orientation: 'portrait' },
  grid,
};

describe('template file validation', () => {
  it.each([
    [thermal, 'folium'],
    [thermal, 'json'],
    [sheet, 'folium'],
    [sheet, 'json'],
  ] as const)('round-trips the model %j through %s', async (model, format) => {
    const download = vi.spyOn(fileAdapter, 'triggerBlobDownload').mockImplementation(() => {});
    try {
      await exportTemplateAsFile(model, format);
      const [content, name, mime] = download.mock.calls[0];
      expect(name).toMatch(new RegExp(`\\.${format}$`));
      expect(mime).toBe('application/json');
      const result = await importTemplateFromFile(new File([content], name, { type: mime }));
      if (!result.success) throw new Error(result.error);
      expect({ ...result.data, id: model.id }).toEqual(model);
    } finally {
      download.mockRestore();
    }
  });

  it.each([
    { dimensions: { ...thermal.dimensions, widthMm: 0 } },
    { dimensions: { ...thermal.dimensions, heightMm: -1 } },
    { dimensions: { ...thermal.dimensions, widthMm: '10' } },
    { dimensions: { ...thermal.dimensions, orientation: 'horizontal' } },
  ])('rejects invalid dimensions', async (update) => {
    const result = await importTemplateFromFile(new File([JSON.stringify({ ...thermal, ...update })], 'modelo.json'));
    expect(result).toMatchObject({ success: false, error: expect.stringContaining('Dimensões') });
  });

  it('rejects JSON with non-finite dimensions', async () => {
    const json = JSON.stringify(thermal).replace('72.5', '1e400');
    expect(await importTemplateFromFile(new File([json], 'modelo.json'))).toMatchObject({
      success: false, error: expect.stringContaining('Dimensões'),
    });
  });

  it.each([
    undefined, null, { ...grid, cols: 0 }, { ...grid, rows: 0.5 },
    { ...grid, gapX: -1 }, { ...grid, labelHeightMm: 0 }, { ...grid, labelWidthMm: 96 },
  ])('rejects invalid sheet grids', async (invalidGrid) => {
    const result = await importTemplateFromFile(new File([JSON.stringify({ ...sheet, grid: invalidGrid })], 'modelo.folium'));
    expect(result).toMatchObject({ success: false, error: expect.stringMatching(/grade/i) });
  });

  it.each([
    [{ ...thermal, category: 'sheet' }, /categoria/i],
    [{ ...thermal, grid }, /grade/i],
    [{ ...thermal, fields: [null] }, /campo/i],
    [{ ...thermal, fields: [{ ...thermal.fields[0], type: 'video' }] }, /campo/i],
    [{ ...thermal, fields: [{ ...thermal.fields[0], widthMm: -1 }] }, /widthMm/i],
    [{ ...thermal, fields: [thermal.fields[0], thermal.fields[0]] }, /campo/i],
    [{ ...thermal, fields: [{ ...thermal.fields[0], key: '_thermalCopies' }] }, /campo/i],
  ])('rejects invalid category or fields', async (model, error) => {
    const result = await importTemplateFromFile(new File([JSON.stringify(model)], 'modelo.json'));
    expect(result).toMatchObject({ success: false, error: expect.stringMatching(error) });
  });

  it.each(['svg', 'json'] as const)('sanitizes imported SVG artwork (%s)', async (format) => {
    const hostile = '<svg viewBox="0 0 0.5 0.8" onload="bad()"><script>bad()</script><defs><linearGradient id="local"/></defs><rect fill="url(#local)" stroke="url(https://example.test/remote)" mask="url(https://example.test/mask)"/><use href="https://example.test/vector"/></svg>';
    const source = format === 'svg' ? hostile : JSON.stringify({
      ...thermal,
      backgroundSvg: hostile,
      fields: [{ key: 'marca', label: 'Marca', type: 'svg', required: false, defaultValue: hostile, svgContent: hostile }],
    });
    const result = await importTemplateFromFile(new File([source], `marca.${format}`));
    if (!result.success) throw new Error(result.error);
    const serialized = JSON.stringify(result.data);
    expect(serialized).not.toMatch(/onload|<script|https:\/\/example\.test/);
    expect(serialized).toContain('url(#local)');
    expect(result.data.dimensions.widthMm).toBeGreaterThan(0);
    expect(result.data.dimensions.heightMm).toBeGreaterThan(0);
  });

  it('extracts visible text from HTML without importing markup', async () => {
    const file = new File(['<title>Título</title><script>oculto()</script><p>Texto <b>útil</b></p><iframe src="https://example.test"></iframe>'], 'layout.html');
    const result = await importTemplateFromFile(file);
    if (!result.success) throw new Error(result.error);
    expect(result.data.fields.map((field) => field.defaultValue)).toEqual(['Texto', 'útil']);
  });
});
