import { SVG_NS } from './svgImport';

type Measure = (line: string) => number;

function measureAtOneEm(family: string, weight: string, style: string): Measure {
  let ctx: CanvasRenderingContext2D | null = null;
  if (typeof CanvasRenderingContext2D !== 'undefined') {
    try {
      ctx = document.createElement('canvas').getContext('2d');
    } catch {
      // Some print previews and test environments lack a canvas implementation.
    }
  }
  if (ctx) {
    ctx.font = `${style} ${weight} 100px ${family}`;
    const context = ctx;
    return (line) => {
      const metrics = context.measureText(line);
      return Math.max(metrics.width, metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight) / 100;
    };
  }
  return (line) => Array.from(line).reduce((width, character) => width + (/^[\s.,:ilI]$/.test(character) ? 0.38 : 1), 0);
}

export function fitTextBlock(text: string, width: number, height: number, maxSize: number, measure: Measure = measureAtOneEm('sans-serif', 'normal', 'normal')): number {
  const lines = text.split(/\r?\n/);
  const longest = lines.reduce((length, line) => Math.max(length, measure(line)), 0);
  const widthLimit = longest ? width * 0.97 / longest : maxSize;
  const heightLimit = height / (1 + (lines.length - 1) * 1.22);
  return Math.max(0.001, Math.min(maxSize, widthLimit, heightLimit));
}

interface TextBlockOptions {
  width: number;
  height: number;
  fontSize: number;
  autoFit: boolean;
}

export function setTextBlock(element: Element, text: string, { width, height, fontSize, autoFit }: TextBlockOptions) {
  const getFont = (key: string, fallback: string) => element.closest(`[${key}]`)?.getAttribute(key) || fallback;
  const measure = measureAtOneEm(getFont('font-family', 'sans-serif'), getFont('font-weight', 'normal'), getFont('font-style', 'normal'));
  element.setAttribute('data-folium-text', text);
  element.setAttribute('data-folium-width', String(width));
  element.setAttribute('data-folium-height', String(height));
  element.setAttribute('data-folium-size', String(fontSize));
  element.setAttribute('data-folium-fit', autoFit ? 'auto' : 'manual');
  const size = autoFit ? fitTextBlock(text, width, height, fontSize, measure) : fontSize;
  element.setAttribute('font-size', String(size));
  element.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
  const x = element.getAttribute('x') ?? '0';
  element.replaceChildren(...text.split(/\r?\n/).map((line, index) => {
    const span = element.ownerDocument.createElementNS(SVG_NS, 'tspan');
    span.setAttribute('x', x);
    span.setAttribute('dy', index ? String(size * 1.22) : '0');
    // An empty span otherwise consumes no positioning in an SVG text run.
    span.textContent = line || '\u00a0';
    return span;
  }));
}
