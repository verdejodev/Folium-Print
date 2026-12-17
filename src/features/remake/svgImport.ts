export const SVG_NS = 'http://www.w3.org/2000/svg';

const supportedTags = new Set([
  'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'defs', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'mask',
  'title', 'desc', 'symbol', 'use', 'image', 'pattern', 'marker',
]);

const presentation = new Set([
  'color', 'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-linecap',
  'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-miterlimit', 'stroke-opacity',
  'opacity', 'text-anchor', 'dominant-baseline', 'alignment-baseline', 'font-family', 'font-size',
  'font-weight', 'font-style', 'font-stretch', 'font-variant', 'letter-spacing', 'word-spacing',
  'text-decoration', 'white-space', 'stop-color', 'stop-opacity', 'clip-path', 'clip-rule',
  'mask', 'display', 'visibility', 'paint-order', 'vector-effect', 'shape-rendering',
  'marker-start', 'marker-mid', 'marker-end', 'overflow',
]);

const geometry = new Set([
  'id', 'viewBox', 'width', 'height', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r',
  'rx', 'ry', 'fx', 'fy', 'fr', 'dx', 'dy', 'd', 'points', 'rotate', 'textLength', 'lengthAdjust',
  'transform', 'preserveAspectRatio', 'offset', 'gradientUnits', 'gradientTransform', 'spreadMethod',
  'clipPathUnits', 'maskUnits', 'maskContentUnits', 'patternUnits', 'patternContentUnits',
  'patternTransform', 'markerWidth', 'markerHeight', 'markerUnits', 'refX', 'refY', 'orient',
]);

const metadata = new Set([
  'data-folium-id', 'data-folium-text', 'data-folium-width', 'data-folium-height', 'data-folium-size',
  'data-folium-fit', 'data-folium-field', 'data-folium-label', 'data-folium-type',
  'data-folium-required', 'data-folium-default', 'data-folium-prefix', 'data-folium-grid',
  'data-folium-cell', 'data-folium-repeat', 'data-folium-format', 'data-folium-kind',
  'data-folium-code', 'data-folium-date-prefix', 'data-folium-copy-tokens',
  'data-folium-hide-empty', 'data-folium-legacy',
]);

const fragment = /^#[\w.:-]+$/;
const localUrl = /^url\(\s*(['"]?)(#[\w.:-]+)\1\s*\)$/i;
const raster = /^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z\d+/=\s]+$/i;
const color = /^(?:[a-z-]+|#[\da-f]+|(?:rgba?|hsla?)\([\d.,%+\s/-]+\))$/i;

function safePresentation(name: string, value: string): boolean {
  if (/^(fill|stroke|color|stop-color)$/.test(name)) return color.test(value) || localUrl.test(value);
  if (name === 'clip-path' || name === 'mask' || name.startsWith('marker-')) {
    return value === 'none' || localUrl.test(value);
  }
  return /^[\p{L}\d .,%*#'"+\s-]+$/u.test(value);
}

function copySafeAttributes(source: Element, target: Element) {
  // Inkscape commonly stores appearance inline. Copy the supported declarations as SVG attributes.
  for (const attr of Array.from(source.attributes)) {
    const value = attr.value.trim();
    if (attr.name === 'xml:space' && (value === 'preserve' || value === 'default')) {
      target.setAttributeNS('http://www.w3.org/XML/1998/namespace', attr.name, value);
    } else if (attr.localName === 'href') {
      if ((target.localName === 'image' && raster.test(value)) ||
        (['use', 'linearGradient', 'radialGradient', 'pattern'].includes(target.localName) && fragment.test(value))) {
        target.setAttribute('href', value);
        target.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', value);
      }
    } else if (geometry.has(attr.name) || metadata.has(attr.name) ||
      (presentation.has(attr.name) && safePresentation(attr.name, value))) {
      target.setAttribute(attr.name, metadata.has(attr.name) ? attr.value : value);
    }
  }

  for (const declaration of (source.getAttribute('style') ?? '').split(';')) {
    const separator = declaration.indexOf(':');
    if (separator < 0) continue;
    const name = declaration.slice(0, separator).trim().toLowerCase();
    const value = declaration.slice(separator + 1).trim();
    if (presentation.has(name) && safePresentation(name, value)) target.setAttribute(name, value);
  }
}

export function parseSvg(source: string): SVGSVGElement {
  if (source.length > 32 * 1024 * 1024) throw new Error('O SVG deve ter até 32 MB.');
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw new Error('O SVG contém uma declaração XML externa.');
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
  const original = doc.documentElement;
  if (original.localName !== 'svg' || (original.namespaceURI && original.namespaceURI !== SVG_NS) ||
    doc.querySelector('parsererror')) {
    throw new Error('O arquivo não contém um SVG válido.');
  }

  const clean = document.implementation.createDocument(SVG_NS, 'svg');
  const root = clean.documentElement as unknown as SVGSVGElement;
  const pending: { source: Element; target: Element }[] = [{ source: original, target: root }];
  for (let index = 0; index < pending.length; index += 1) {
    if (index >= 150000) throw new Error('O SVG excede o limite de elementos.');
    const { source: from, target: to } = pending[index];
    copySafeAttributes(from, to);
    if (to.localName === 'title' || to.localName === 'desc') {
      to.textContent = from.textContent;
      continue;
    }
    for (const child of Array.from(from.childNodes)) {
      if (child.nodeType === 3 || child.nodeType === 4) {
        to.appendChild(clean.createTextNode(child.textContent ?? ''));
      } else if (child.nodeType === 1) {
        const element = child as Element;
        if ((element.namespaceURI && element.namespaceURI !== SVG_NS) || !supportedTags.has(element.localName)) continue;
        const next = clean.createElementNS(SVG_NS, element.localName);
        to.appendChild(next);
        pending.push({ source: element, target: next });
      }
    }
  }
  return root;
}

export function physicalLength(value: string | null): number | undefined {
  const match = value?.trim().match(/^([+]?\d*\.?\d+(?:e[+-]?\d+)?)\s*(mm|cm|in|px|pt|pc|q)?$/i);
  if (!match) return undefined;
  const factors = { mm: 1, cm: 10, in: 25.4, px: 25.4 / 96, pt: 25.4 / 72, pc: 25.4 / 6, q: 0.25 };
  const unit = (match[2]?.toLowerCase() || 'px') as keyof typeof factors;
  const mm = Number(match[1]) * factors[unit];
  return Number.isFinite(mm) && mm > 0 ? mm : undefined;
}

export function svgViewBox(root: Element): number[] {
  const values = (root.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  if (values.length === 4 && values.every(Number.isFinite) && values[2] > 0 && values[3] > 0) return values;
  const lengthToUnits = (name: string) => (physicalLength(root.getAttribute(name)) ?? 0) / (25.4 / 96);
  return [0, 0, lengthToUnits('width') || 300, lengthToUnits('height') || 150];
}

const drawables = new Set(['g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'text', 'image', 'svg', 'use']);

export function identifyDrawables(root: SVGSVGElement) {
  const used = new Set<string>();
  let ordinal = 0;
  for (const node of Array.from(root.querySelectorAll('*'))) {
    if (!drawables.has(node.localName) || node.closest('defs, [data-folium-repeat]')) continue;
    const id = node.getAttribute('data-folium-id');
    if (id && !used.has(id)) {
      used.add(id);
      continue;
    }
    let replacement: string;
    do {
      ordinal += 1;
      replacement = `elemento-${ordinal}`;
    } while (used.has(replacement));
    used.add(replacement);
    node.setAttribute('data-folium-id', replacement);
  }
}

export function serializeSvg(root: SVGSVGElement): string {
  identifyDrawables(root);
  return new XMLSerializer().serializeToString(root);
}
