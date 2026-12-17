import { parsePath } from './pathGeometry';

export type ResizeHandle = 'nw' | 'ne' | 'sw' | 'se';

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

const RESIZABLE_TAGS = new Set(['rect', 'image', 'use', 'ellipse', 'circle', 'text']);

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function numAttr(element: Element, attr: string, fallback = 0): number {
  const raw = element.getAttribute(attr);
  const parsed = raw === null ? NaN : parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function findById(root: Element, id: string): Element | undefined {
  return Array.from(root.querySelectorAll('[data-folium-id]'))
    .find((node) => node.getAttribute('data-folium-id') === id);
}

function parseLeadingTranslate(transform: string | null): { tx: number; ty: number; rest: string } {
  if (!transform) return { tx: 0, ty: 0, rest: '' };
  const match = transform.trim().match(/^translate\(\s*([+-]?\d*\.?\d+(?:e[+-]?\d+)?)(?:[\s,]+([+-]?\d*\.?\d+(?:e[+-]?\d+)?))?\s*\)\s*(.*)$/i);
  if (!match) return { tx: 0, ty: 0, rest: transform.trim() };
  const tx = parseFloat(match[1]);
  const ty = match[2] !== undefined ? parseFloat(match[2]) : 0;
  return {
    tx: Number.isFinite(tx) ? tx : 0,
    ty: Number.isFinite(ty) ? ty : 0,
    rest: (match[3] ?? '').trim(),
  };
}

export function isResizableElement(element: Element | undefined): boolean {
  return Boolean(element && RESIZABLE_TAGS.has(element.localName) && !element.hasAttribute('data-folium-cell'));
}

export function moveElement(element: Element, dx: number, dy: number): void {
  if (!dx && !dy) return;
  const tag = element.localName;

  if (tag === 'rect' || tag === 'image' || tag === 'use') {
    element.setAttribute('x', String(round2(numAttr(element, 'x') + dx)));
    element.setAttribute('y', String(round2(numAttr(element, 'y') + dy)));
    return;
  }

  if (tag === 'circle' || tag === 'ellipse') {
    element.setAttribute('cx', String(round2(numAttr(element, 'cx') + dx)));
    element.setAttribute('cy', String(round2(numAttr(element, 'cy') + dy)));
    return;
  }

  if (tag === 'line') {
    element.setAttribute('x1', String(round2(numAttr(element, 'x1') + dx)));
    element.setAttribute('y1', String(round2(numAttr(element, 'y1') + dy)));
    element.setAttribute('x2', String(round2(numAttr(element, 'x2') + dx)));
    element.setAttribute('y2', String(round2(numAttr(element, 'y2') + dy)));
    return;
  }

  if (tag === 'text') {
    const firstSpan = element.querySelector('tspan');
    const baseX = numAttr(element, 'x', firstSpan ? numAttr(firstSpan, 'x', 0) : 0);
    const baseY = numAttr(element, 'y', firstSpan ? numAttr(firstSpan, 'y', 0) : 0);
    const nextX = round2(baseX + dx);
    const nextY = round2(baseY + dy);
    element.setAttribute('x', String(nextX));
    element.setAttribute('y', String(nextY));
    for (const span of Array.from(element.children)) {
      if (span.localName !== 'tspan') continue;
      if (span.hasAttribute('x')) {
        span.setAttribute('x', String(round2(numAttr(span, 'x', baseX) + dx)));
      }
      if (span.hasAttribute('y')) {
        span.setAttribute('y', String(round2(numAttr(span, 'y', baseY) + dy)));
      }
    }
    return;
  }

  const { tx, ty, rest } = parseLeadingTranslate(element.getAttribute('transform'));
  const nextTx = round2(tx + dx);
  const nextTy = round2(ty + dy);
  const translatePart = nextTx === 0 && nextTy === 0 ? '' : `translate(${nextTx} ${nextTy})`;
  const combined = [translatePart, rest].filter(Boolean).join(' ').trim();
  if (combined) element.setAttribute('transform', combined);
  else element.removeAttribute('transform');
}

function pointsBounds(coords: number[]): Bounds | null {
  if (coords.length < 2) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i + 1 < coords.length; i += 2) {
    const x = coords[i];
    const y = coords[i + 1];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  if (!Number.isFinite(minX)) return null;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function getElementBounds(element: Element, fallbackSize: { width: number; height: number }): Bounds | null {
  const tag = element.localName;

  if (tag === 'rect' || tag === 'image' || tag === 'use') {
    return {
      x: numAttr(element, 'x'),
      y: numAttr(element, 'y'),
      width: Math.max(0, numAttr(element, 'width')),
      height: Math.max(0, numAttr(element, 'height')),
    };
  }

  if (tag === 'ellipse') {
    const cx = numAttr(element, 'cx');
    const cy = numAttr(element, 'cy');
    const rx = Math.max(0, numAttr(element, 'rx'));
    const ry = Math.max(0, numAttr(element, 'ry'));
    return { x: cx - rx, y: cy - ry, width: rx * 2, height: ry * 2 };
  }

  if (tag === 'circle') {
    const cx = numAttr(element, 'cx');
    const cy = numAttr(element, 'cy');
    const r = Math.max(0, numAttr(element, 'r'));
    return { x: cx - r, y: cy - r, width: r * 2, height: r * 2 };
  }

  if (tag === 'line') {
    const x1 = numAttr(element, 'x1');
    const y1 = numAttr(element, 'y1');
    const x2 = numAttr(element, 'x2');
    const y2 = numAttr(element, 'y2');
    return {
      x: Math.min(x1, x2),
      y: Math.min(y1, y2),
      width: Math.abs(x2 - x1),
      height: Math.abs(y2 - y1),
    };
  }

  if (tag === 'text') {
    const firstSpan = element.querySelector('tspan');
    const anchorX = numAttr(element, 'x', firstSpan ? numAttr(firstSpan, 'x', 0) : 0);
    const baselineY = numAttr(element, 'y', firstSpan ? numAttr(firstSpan, 'y', 0) : 0);
    const width = Math.max(1, numAttr(element, 'data-folium-width', fallbackSize.width * 0.84));
    const height = Math.max(1, numAttr(element, 'data-folium-height', fallbackSize.height * 0.6));
    const fontSize = numAttr(element, 'font-size', fallbackSize.height * 0.18);
    const anchor = element.getAttribute('text-anchor') ?? 'start';
    const boxX = anchor === 'middle' ? anchorX - width / 2 : anchor === 'end' ? anchorX - width : anchorX;
    const boxY = baselineY - fontSize * 0.85;
    return { x: round2(boxX), y: round2(boxY), width: round2(width), height: round2(height) };
  }

  const { tx, ty } = parseLeadingTranslate(element.getAttribute('transform'));

  if (tag === 'path') {
    const parsed = parsePath(element.getAttribute('d') ?? '');
    if (!parsed) return null;
    const coords = parsed.flatMap((segment) => segment.values);
    const base = pointsBounds(coords);
    return base ? { x: base.x + tx, y: base.y + ty, width: base.width, height: base.height } : null;
  }

  if (tag === 'polygon' || tag === 'polyline') {
    const nums = (element.getAttribute('points') ?? '')
      .trim()
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => Number.isFinite(n));
    const base = pointsBounds(nums);
    return base ? { x: base.x + tx, y: base.y + ty, width: base.width, height: base.height } : null;
  }

  if (tag === 'g') {
    const childBounds = Array.from(element.children)
      .map((child) => getElementBounds(child, fallbackSize))
      .filter((b): b is Bounds => b !== null);
    if (!childBounds.length) return null;
    const minX = Math.min(...childBounds.map((b) => b.x));
    const minY = Math.min(...childBounds.map((b) => b.y));
    const maxX = Math.max(...childBounds.map((b) => b.x + b.width));
    const maxY = Math.max(...childBounds.map((b) => b.y + b.height));
    return { x: minX + tx, y: minY + ty, width: maxX - minX, height: maxY - minY };
  }

  return null;
}

export function resizeElement(
  element: Element,
  handle: ResizeHandle,
  dx: number,
  dy: number,
  minSize = 1,
): boolean {
  const tag = element.localName;
  if (!isResizableElement(element)) return false;

  const east = handle === 'ne' || handle === 'se';
  const south = handle === 'sw' || handle === 'se';

  if (tag === 'rect' || tag === 'image' || tag === 'use') {
    const x = numAttr(element, 'x');
    const y = numAttr(element, 'y');
    const w = numAttr(element, 'width');
    const h = numAttr(element, 'height');
    const nextW = round2(Math.max(minSize, east ? w + dx : w - dx));
    const nextH = round2(Math.max(minSize, south ? h + dy : h - dy));
    const nextX = round2(east ? x : x + (w - nextW));
    const nextY = round2(south ? y : y + (h - nextH));
    element.setAttribute('x', String(nextX));
    element.setAttribute('y', String(nextY));
    element.setAttribute('width', String(nextW));
    element.setAttribute('height', String(nextH));
    return true;
  }

  if (tag === 'ellipse') {
    const cx = numAttr(element, 'cx');
    const cy = numAttr(element, 'cy');
    const rx = numAttr(element, 'rx');
    const ry = numAttr(element, 'ry');
    const x = cx - rx;
    const y = cy - ry;
    const w = rx * 2;
    const h = ry * 2;
    const nextW = Math.max(minSize, east ? w + dx : w - dx);
    const nextH = Math.max(minSize, south ? h + dy : h - dy);
    const nextX = east ? x : x + (w - nextW);
    const nextY = south ? y : y + (h - nextH);
    element.setAttribute('cx', String(round2(nextX + nextW / 2)));
    element.setAttribute('cy', String(round2(nextY + nextH / 2)));
    element.setAttribute('rx', String(round2(nextW / 2)));
    element.setAttribute('ry', String(round2(nextH / 2)));
    return true;
  }

  if (tag === 'circle') {
    const cx = numAttr(element, 'cx');
    const cy = numAttr(element, 'cy');
    const r = numAttr(element, 'r');
    const sx = east ? dx : -dx;
    const sy = south ? dy : -dy;
    const delta = Math.abs(sx) >= Math.abs(sy) ? sx : sy;
    const nextD = Math.max(minSize, r * 2 + delta);
    const nextR = nextD / 2;
    const nextCx = east ? cx - r + nextR : cx + r - nextR;
    const nextCy = south ? cy - r + nextR : cy + r - nextR;
    element.setAttribute('cx', String(round2(nextCx)));
    element.setAttribute('cy', String(round2(nextCy)));
    element.setAttribute('r', String(round2(nextR)));
    return true;
  }

  if (tag === 'text') {
    const firstSpan = element.querySelector('tspan');
    const anchorX = numAttr(element, 'x', firstSpan ? numAttr(firstSpan, 'x', 0) : 0);
    const baselineY = numAttr(element, 'y', firstSpan ? numAttr(firstSpan, 'y', 0) : 0);
    const w = numAttr(element, 'data-folium-width', 40);
    const h = numAttr(element, 'data-folium-height', 20);
    const nextW = round2(Math.max(minSize, east ? w + dx : w - dx));
    const nextH = round2(Math.max(minSize, south ? h + dy : h - dy));
    const anchor = element.getAttribute('text-anchor') ?? 'start';
    let nextX = anchorX;
    if (!east && anchor === 'start') nextX = round2(anchorX + (w - nextW));
    else if (east && anchor === 'end') nextX = round2(anchorX + (nextW - w));
    else if (anchor === 'middle') nextX = round2(anchorX + (east ? (nextW - w) / 2 : (w - nextW) / 2));
    const nextY = round2(south ? baselineY : baselineY + (h - nextH));
    element.setAttribute('x', String(nextX));
    element.setAttribute('y', String(nextY));
    element.setAttribute('data-folium-width', String(nextW));
    element.setAttribute('data-folium-height', String(nextH));
    for (const span of Array.from(element.children)) {
      if (span.localName === 'tspan' && span.hasAttribute('x')) {
        span.setAttribute('x', String(nextX));
      }
    }
    return true;
  }

  return false;
}

export function duplicateElement(svg: SVGSVGElement, id: string, offset = 4): string | null {
  const original = findById(svg, id);
  if (!original || original.hasAttribute('data-folium-cell')) return null;

  const clone = original.cloneNode(true) as Element;
  const nextId = `editor-${crypto.randomUUID()}`;
  clone.setAttribute('data-folium-id', nextId);
  clone.removeAttribute('id');

  for (const child of Array.from(clone.querySelectorAll('[data-folium-id]'))) {
    child.setAttribute('data-folium-id', `editor-${crypto.randomUUID()}`);
    child.removeAttribute('id');
  }

  moveElement(clone, offset, offset);
  original.after(clone);
  return nextId;
}

export function reorderElement(
  svg: SVGSVGElement,
  id: string,
  direction: 'forward' | 'backward',
): boolean {
  const element = findById(svg, id);
  if (!element || element.hasAttribute('data-folium-cell')) return false;

  if (direction === 'forward') {
    const next = element.nextElementSibling;
    if (!next) return false;
    next.after(element);
    return true;
  }

  const previous = element.previousElementSibling;
  if (!previous) return false;
  previous.before(element);
  return true;
}
