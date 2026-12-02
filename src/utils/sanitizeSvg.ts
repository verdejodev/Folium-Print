/**
 * Sanitizador seguro de SVG baseado em DOMParser e allowlist estrita
 * para proteção contra ataques de DOM-XSS.
 */

const ALLOWED_SVG_TAGS = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
  'title',
  'desc',
  'symbol',
  'use',
]);

const ALLOWED_ATTRS = new Set([
  'id',
  'class',
  'xmlns',
  'xmlns:xlink',
  'viewbox',
  'width',
  'height',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'dx',
  'dy',
  'd',
  'points',
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-opacity',
  'opacity',
  'transform',
  'preserveaspectratio',
  'text-anchor',
  'dominant-baseline',
  'font-family',
  'font-size',
  'font-weight',
  'letter-spacing',
  'offset',
  'stop-color',
  'stop-opacity',
  'gradientunits',
  'gradienttransform',
  'clip-path',
  'mask',
  'role',
  'aria-label',
  'aria-hidden',
]);

const LOCAL_FRAGMENT_REF_REGEX = /^#[A-Za-z0-9_-]+$/;

const LOCAL_PAINT_REF_REGEX = /^url\(\s*(['"]?)(#[A-Za-z0-9_-]+)\1\s*\)$/i;
const SAFE_PAINT_REGEX = /^(?:[a-z]+|#[0-9a-f]+|(?:rgba?|hsla?)\([\d.,%+\s/-]+\))$/i;
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

function sanitizeNode(element: Element): void {
  const tag = element.localName.toLowerCase();
  for (const attr of Array.from(element.attributes)) {
    const name = attr.name.toLowerCase();
    const value = attr.value.trim();
    let allowed = ALLOWED_ATTRS.has(name);
    if (name === 'href' || name === 'xlink:href') {
      allowed = tag === 'use' && LOCAL_FRAGMENT_REF_REGEX.test(value);
    } else if (name === 'fill' || name === 'stroke' || name === 'stop-color') {
      allowed = SAFE_PAINT_REGEX.test(value) || LOCAL_PAINT_REF_REGEX.test(value);
    } else if (name === 'clip-path' || name === 'mask') {
      allowed = value === 'none' || LOCAL_PAINT_REF_REGEX.test(value);
    }
    if (!allowed) element.removeAttributeNode(attr);
  }

  for (const child of Array.from(element.children)) {
    if ((child.namespaceURI && child.namespaceURI !== SVG_NAMESPACE) ||
        !ALLOWED_SVG_TAGS.has(child.tagName.toLowerCase())) {
      child.remove();
    } else {
      sanitizeNode(child);
    }
  }
}

/**
 * Sanitiza uma string contendo marcação SVG bruta antes da injeção no DOM.
 */
export function sanitizeSvg(svgString: string | null | undefined): string {
  if (!svgString || typeof svgString !== 'string') {
    return '';
  }

  const trimmed = svgString.trim();
  if (!trimmed) {
    return '';
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, 'image/svg+xml');

    if (doc.querySelector('parsererror')) {
      return '';
    }

    const root = doc.documentElement;
    if (!root || root.tagName.toLowerCase() !== 'svg' ||
        (root.namespaceURI && root.namespaceURI !== SVG_NAMESPACE)) {
      return '';
    }
    sanitizeNode(root);

    return new XMLSerializer().serializeToString(root).trim();
  } catch {
    return '';
  }
}
