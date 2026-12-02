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

function sanitizeNode(element: Element): void {
  const children = Array.from(element.children);
  for (const child of children) {
    const tag = child.tagName.toLowerCase();
    if (!ALLOWED_SVG_TAGS.has(tag)) {
      child.remove();
      continue;
    }

    const attrs = Array.from(child.attributes);
    for (const attr of attrs) {
      const attrName = attr.name.toLowerCase();

      if (attrName.startsWith('on') || attrName === 'style') {
        child.removeAttribute(attr.name);
        continue;
      }

      if (attrName === 'href' || attrName === 'xlink:href') {
        if (tag !== 'use' || !LOCAL_FRAGMENT_REF_REGEX.test(attr.value.trim())) {
          child.removeAttribute(attr.name);
        }
        continue;
      }

      if (!ALLOWED_ATTRS.has(attrName)) {
        child.removeAttribute(attr.name);
      }
    }

    sanitizeNode(child);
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
    if (!root || root.tagName.toLowerCase() !== 'svg') {
      return '';
    }

    const rootAttrs = Array.from(root.attributes);
    for (const attr of rootAttrs) {
      const attrName = attr.name.toLowerCase();
      if (attrName.startsWith('on') || attrName === 'style' || !ALLOWED_ATTRS.has(attrName)) {
        root.removeAttribute(attr.name);
      }
    }

    sanitizeNode(root);

    return new XMLSerializer().serializeToString(root).trim();
  } catch {
    return '';
  }
}
