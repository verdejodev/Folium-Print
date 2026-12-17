import { describe, expect, it } from 'vitest';
import { createBlankTemplateDefinition } from '../../domain/template/templateFactory';
import {
  composeSheets, composeSvg, convertLegacy, editSvg, exampleSvg, exportSvg, fitTextBlock,
  importSvg, modelFields, modelGrid, parseSvg, resizeModel, setTextBlock, textModel, volumeModel, volumePages,
} from './svg';

describe('SVG editável do Folium', () => {
  it('preserva medidas do Inkscape, aparência, textos e curvas ao editar e reabrir', () => {
    const example = importSvg(exampleSvg, 'Inkscape.svg');
    const edit = editSvg(example, (root) => {
      root.querySelector('text')!.textContent = 'Expedição';
      root.querySelector('path')!.setAttribute('d', 'M 12 45 C 25 20 56 70 86 37');
    });
    const reopened = importSvg(exportSvg(edit), 'Reaberto.svg');
    expect(reopened).toMatchObject({ widthMm: 100, heightMm: 70 });
    const svg = parseSvg(reopened.svg);
    expect(svg.getAttribute('viewBox')).toBe('0 0 100 70');
    expect(svg.querySelector('g text')?.textContent).toBe('Expedição');
    expect(svg.querySelector('g path')?.getAttribute('d')).toBe('M 12 45 C 25 20 56 70 86 37');
    expect(svg.querySelector('g path')?.getAttribute('stroke-width')).toBe('1.7');
    expect(svg.querySelectorAll('g path')).toHaveLength(2);
    const fromPx = importSvg('<svg width="96" height="96"><rect width="96" height="96"/></svg>', 'Pixel.svg');
    expect(fromPx).toMatchObject({ widthMm: 25.4, heightMm: 25.4 });
    const [, , width, height] = parseSvg(resizeModel(fromPx, 50.8, 25.4).svg)
      .getAttribute('viewBox')!.split(' ').map(Number);
    expect(width).toBeCloseTo(192);
    expect(height).toBeCloseTo(96);
  });

  it('preserva apenas referências locais e imagens raster incorporadas', () => {
    const svg = parseSvg(importSvg(`<svg width="100mm" height="70mm">
      <defs><path id="forma" d="M1 1 L2 2"/></defs>
      <use href="#forma"/><image href="data:image/png;base64,aGVsbG8="/>
      <image href="https://cdn.example.com/remote.png"/><script>script</script>
      <foreignObject><div>html</div></foreignObject>
      <rect onload="handler" style="fill:#fff;stroke:url(https://cdn.example.com/style);font-family:Arial"/>
    </svg>`, 'Teste').svg);
    expect(svg.querySelector('script, foreignObject, [onload]')).toBeNull();
    expect(svg.querySelector('rect')?.getAttribute('fill')).toBe('#fff');
    expect(svg.querySelector('rect')?.getAttribute('stroke')).toBeNull();
    expect(svg.querySelector('use')?.getAttribute('href')).toBe('#forma');
    const [image, remote] = svg.querySelectorAll('image');
    expect(image.getAttribute('href')).toBe('data:image/png;base64,aGVsbG8=');
    expect(remote.getAttribute('href')).toBeNull();
  });

  it('mantém as três linhas e um tamanho único de fonte para o bloco inteiro', () => {
    const model = textModel();
    const text = 'PAPEL\nCOLOR\nNOME EXTREMAMENTE LONGO PARA CONFERIR A LARGURA';
    const edited = editSvg(model, (root) => {
      setTextBlock(root.querySelector('text')!, text, { width: 88, height: 48, fontSize: 14, autoFit: true });
    });
    const root = parseSvg(composeSvg(edited));
    expect(Array.from(root.querySelectorAll('tspan')).map((span) => span.textContent)).toEqual(text.split('\n'));
    expect(root.querySelectorAll('tspan[font-size]')).toHaveLength(0);
    expect(Number(root.querySelector('text')?.getAttribute('font-size'))).toBeLessThan(14);
    const size = fitTextBlock('PAPEL\nCOLOR\nLONGO', 80, 15, 28, (line) => line.length);
    expect(size * (1 + 2 * 1.22)).toBeLessThanOrEqual(15);
  });

  it('cria uma cópia SVG que mantém fundo, dimensões, posição, padrão e grade legados', () => {
    const legacy = createBlankTemplateDefinition('a4-sheet', 'Modelo A4');
    legacy.backgroundSvg = '<svg viewBox="0 0 210 297"><path id="fundo" fill="#fff" d="M0 0H210V297H0Z"/></svg>';
    const input = JSON.stringify(legacy);
    const converted = convertLegacy(legacy);
    const reopened = importSvg(exportSvg(converted), 'Modelo A4.svg');
    expect(JSON.stringify(legacy)).toBe(input);
    expect(reopened).toMatchObject({ widthMm: 210, heightMm: 297 });
    expect(modelGrid(reopened)).toEqual(legacy.grid);
    expect(modelFields(reopened).map((field) => field.defaultValue)).toEqual(legacy.fields.map((field) => String(field.defaultValue ?? '')));
    const root = parseSvg(exportSvg(reopened));
    expect(root.querySelector('#fundo')).not.toBeNull();
    expect(root.querySelector('[data-folium-cell]')?.getAttribute('x')).toBe(String(legacy.grid?.marginLeftMm));
    expect(root.querySelectorAll('[data-folium-repeat]')).toHaveLength(9);
    const firstLegacy = JSON.parse(root.querySelector('[data-folium-legacy]')!.textContent!).fields[0];
    expect(firstLegacy).toEqual(legacy.fields[0]);
    const [one] = composeSheets(reopened, {}, 1, 1);
    const cell = parseSvg(one).querySelector('[data-folium-repeat]');
    expect(cell?.getAttribute('x')).toBe('107');
    expect(parseSvg(one).querySelector('[data-folium-cell]')).toBeNull();
  });

  it('produz três volumes e repõe apenas o segundo com os dados e data originais', () => {
    const model = volumeModel();
    const data = { cliente: 'Vendas', cidade: 'Porto Alegre', data: '2025-01-21', nfe: '', ordem: 'OC-34' };
    const pages = volumePages(model, data, 3);
    expect(pages).toHaveLength(3);
    const labels = pages.map((page) => parseSvg(page).querySelector('[data-folium-field="volume"]')?.textContent);
    expect(labels).toEqual(['01/03', '02/03', '03/03']);
    expect(volumePages(model, data, 3, 2)).toEqual([pages[1]]);
    const replacement = parseSvg(pages[1]);
    expect(replacement.querySelector('[data-folium-field="data"]')?.textContent).toBe('Data: 21/01/2025');
    expect(replacement.querySelector('[data-folium-field="nfe"]')?.textContent).toBe('');
    expect(replacement.querySelector('[data-folium-field="ordem"]')?.textContent).toBe('Ordem de compra: OC-34');
  });
});
