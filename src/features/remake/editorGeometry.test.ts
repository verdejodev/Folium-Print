import { describe, expect, it } from 'vitest';
import {
  duplicateElement,
  getElementBounds,
  moveElement,
  reorderElement,
  resizeElement,
} from './editorGeometry';
import { parseSvg, SVG_NS } from './svg';

function makeSvg(inner: string) {
  return parseSvg(`<svg xmlns="${SVG_NS}" width="100mm" height="70mm" viewBox="0 0 100 70">${inner}</svg>`);
}

describe('editorGeometry', () => {
  it('moveElement atualiza atributos de posição diretamente sem empilhar translate', () => {
    const svg = makeSvg(`
      <rect data-folium-id="r1" x="10" y="15" width="20" height="10" />
      <ellipse data-folium-id="e1" cx="40" cy="30" rx="10" ry="5" />
      <line data-folium-id="l1" x1="5" y1="5" x2="25" y2="15" />
      <text data-folium-id="t1" x="12" y="24"><tspan x="12" dy="0">Olá</tspan></text>
      <path data-folium-id="p1" d="M 0 0 L 10 10" transform="translate(2 3)" />
    `);

    const rect = svg.querySelector('[data-folium-id="r1"]')!;
    moveElement(rect, 5, -3);
    expect(rect.getAttribute('x')).toBe('15');
    expect(rect.getAttribute('y')).toBe('12');
    expect(rect.getAttribute('transform')).toBeNull();

    const ellipse = svg.querySelector('[data-folium-id="e1"]')!;
    moveElement(ellipse, -4, 6);
    expect(ellipse.getAttribute('cx')).toBe('36');
    expect(ellipse.getAttribute('cy')).toBe('36');

    const line = svg.querySelector('[data-folium-id="l1"]')!;
    moveElement(line, 10, 5);
    expect(line.getAttribute('x1')).toBe('15');
    expect(line.getAttribute('y1')).toBe('10');
    expect(line.getAttribute('x2')).toBe('35');
    expect(line.getAttribute('y2')).toBe('20');

    const text = svg.querySelector('[data-folium-id="t1"]')!;
    moveElement(text, 8, 4);
    expect(text.getAttribute('x')).toBe('20');
    expect(text.getAttribute('y')).toBe('28');
    expect(text.querySelector('tspan')?.getAttribute('x')).toBe('20');

    const path = svg.querySelector('[data-folium-id="p1"]')!;
    moveElement(path, 3, 7);
    expect(path.getAttribute('transform')).toBe('translate(5 10)');
  });

  it('resizeElement redimensiona rect, ellipse, circle e text respeitando tamanho mínimo', () => {
    const svg = makeSvg(`
      <rect data-folium-id="r1" x="10" y="10" width="20" height="10" />
      <ellipse data-folium-id="e1" cx="50" cy="40" rx="10" ry="5" />
      <circle data-folium-id="c1" cx="30" cy="30" r="10" />
      <text data-folium-id="t1" x="10" y="20" data-folium-width="40" data-folium-height="15"><tspan x="10">Texto</tspan></text>
    `);

    const rect = svg.querySelector('[data-folium-id="r1"]')!;
    expect(resizeElement(rect, 'nw', 5, 2, 2)).toBe(true);
    expect(rect.getAttribute('x')).toBe('15');
    expect(rect.getAttribute('y')).toBe('12');
    expect(rect.getAttribute('width')).toBe('15');
    expect(rect.getAttribute('height')).toBe('8');

    const ellipse = svg.querySelector('[data-folium-id="e1"]')!;
    expect(resizeElement(ellipse, 'se', 10, 6, 2)).toBe(true);
    expect(ellipse.getAttribute('rx')).toBe('15');
    expect(ellipse.getAttribute('ry')).toBe('8');

    const circle = svg.querySelector('[data-folium-id="c1"]')!;
    expect(resizeElement(circle, 'se', 6, 2, 2)).toBe(true);
    expect(circle.getAttribute('r')).toBe('13');

    const text = svg.querySelector('[data-folium-id="t1"]')!;
    expect(resizeElement(text, 'se', 12, 5, 2)).toBe(true);
    expect(text.getAttribute('data-folium-width')).toBe('52');
    expect(text.getAttribute('data-folium-height')).toBe('20');
  });

  it('duplicateElement clona com novo id e deslocamento, e reorderElement reordena camadas', () => {
    const svg = makeSvg(`
      <rect data-folium-id="a" x="0" y="0" width="10" height="10" />
      <rect data-folium-id="b" x="20" y="20" width="10" height="10" />
    `);

    const dupId = duplicateElement(svg, 'a', 4);
    expect(dupId).toBeTruthy();
    expect(dupId).not.toBe('a');
    const dup = svg.querySelector(`[data-folium-id="${dupId}"]`)!;
    expect(dup.getAttribute('x')).toBe('4');
    expect(dup.getAttribute('y')).toBe('4');

    expect(reorderElement(svg, 'a', 'forward')).toBe(true);
    const idsAfterForward = Array.from(svg.children).map((el) => el.getAttribute('data-folium-id'));
    expect(idsAfterForward).toEqual([dupId, 'a', 'b']);

    expect(reorderElement(svg, 'a', 'backward')).toBe(true);
    const idsAfterBackward = Array.from(svg.children).map((el) => el.getAttribute('data-folium-id'));
    expect(idsAfterBackward).toEqual(['a', dupId, 'b']);
  });

  it('getElementBounds calcula caixa delimitadora de forma consistente', () => {
    const svg = makeSvg(`<ellipse data-folium-id="e1" cx="30" cy="20" rx="10" ry="5" />`);
    const ellipse = svg.querySelector('[data-folium-id="e1"]')!;
    expect(getElementBounds(ellipse, { width: 100, height: 70 })).toEqual({
      x: 20,
      y: 15,
      width: 20,
      height: 10,
    });
  });
});
