import { useRef, useState } from 'react';
import type { DragEvent, KeyboardEvent, PointerEvent } from 'react';
import {
  AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, Bold, Circle, Copy,
  ImagePlus, Italic, Maximize2, Minus, MousePointer2, PenTool, Redo2, Square,
  Trash2, Type, Undo2, Waypoints, ZoomIn, ZoomOut,
} from 'lucide-react';
import { EditableSlider } from './EditableSlider';
import {
  duplicateElement, getElementBounds, isResizableElement, moveElement,
  reorderElement, resizeElement, type ResizeHandle,
} from './editorGeometry';
import { LayersPanel } from './LayersPanel';
import { computeSnap, type SnapGuide } from './snapGuides';
import { editSvg, parseSvg, serializeSvg, setTextBlock, SVG_NS, svgViewBox } from './svg';
import type { SvgModel } from './svg';
import { parsePath, penSegment, segmentPoints, serializePath } from './pathGeometry';
import type { PathPoint, PathSegment } from './pathGeometry';
import { useCanvasNavigation } from './useCanvasNavigation';
import styles from './Editor.module.css';

const objectNames: Record<string, string> = {
  svg: 'SVG', g: 'Grupo', text: 'Texto', rect: 'Retângulo', circle: 'Círculo', ellipse: 'Elipse',
  image: 'Imagem', path: 'Caminho', polygon: 'Polígono', polyline: 'Polilinha', line: 'Linha', use: 'Referência',
};

const objectAttributes: Record<string, string[]> = {
  rect: ['x', 'y', 'width', 'height'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  circle: ['cx', 'cy', 'r'],
  line: ['x1', 'y1', 'x2', 'y2'],
  text: ['x', 'y'],
  image: ['x', 'y', 'width', 'height'],
  use: ['x', 'y', 'width', 'height'],
};

const attributeLabels: Record<string, Record<string, string>> = {
  rect: { x: 'Posição X', y: 'Posição Y', width: 'Largura', height: 'Altura' },
  ellipse: { cx: 'Centro X', cy: 'Centro Y', rx: 'Raio horizontal', ry: 'Raio vertical' },
  circle: { cx: 'Centro X', cy: 'Centro Y', r: 'Raio' },
  line: { x1: 'Início X', y1: 'Início Y', x2: 'Fim X', y2: 'Fim Y' },
  text: { x: 'Posição X', y: 'Posição Y' },
  image: { x: 'Posição X', y: 'Posição Y', width: 'Largura', height: 'Altura' },
  use: { x: 'Posição X', y: 'Posição Y', width: 'Largura', height: 'Altura' },
};

const FONT_FAMILIES = [
  { label: 'Sans-serif', value: 'Arial, sans-serif' },
  { label: 'Serifada', value: 'Georgia, serif' },
  { label: 'Monoespaçada', value: 'monospace' },
];

const RESIZE_HANDLES: ResizeHandle[] = ['nw', 'ne', 'sw', 'se'];
const MM_TO_PX = 3.7795;

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

function findObject(root: Element, id: string) {
  return Array.from(root.querySelectorAll('[data-folium-id]'))
    .find((node) => node.getAttribute('data-folium-id') === id);
}

function editableSurface(root: SVGSVGElement) {
  return root.querySelector<SVGSVGElement>(':scope > svg[data-folium-cell]') ?? root;
}

function objectText(element: Element) {
  const stored = element.getAttribute('data-folium-text');
  if (stored !== null) return stored;
  const lines = Array.from(element.children).filter((span) => span.localName === 'tspan');
  if (lines.length && lines.every((span) => span.hasAttribute('y') || span.hasAttribute('dy'))) {
    return lines.map((span) => span.textContent ?? '').join('\n');
  }
  return element.textContent ?? '';
}

function numberAttr(element: Element, attr: string, fallback: number) {
  const attrValue = element.getAttribute(attr);
  const value = attrValue === null ? NaN : parseFloat(attrValue);
  return Number.isFinite(value) ? value : fallback;
}

function pointAt(event: PointerEvent, target: SVGGraphicsElement): PathPoint | null {
  const matrix = target.getScreenCTM();
  if (!matrix) return null;
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
  return { x: Math.round(point.x * 100) / 100, y: Math.round(point.y * 100) / 100 };
}

function textPosition(element: Element, axis: 'x' | 'y') {
  const span = element.querySelector('tspan');
  return numberAttr(element, axis, span ? numberAttr(span, axis, 0) : 0);
}

function textSize(element: Element, fallback: number) {
  const span = element.querySelector('tspan');
  return numberAttr(element, 'data-folium-size', numberAttr(element, 'font-size', span ? numberAttr(span, 'font-size', fallback) : fallback));
}

function textStyleAttr(element: Element, attr: string, fallback: string) {
  const span = element.querySelector('tspan');
  return element.getAttribute(attr) ?? span?.getAttribute(attr) ?? fallback;
}

function editAttributes(element: Element, attributes: Record<string, string | number>) {
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, String(value)));
}

function normalizeFontFamilyOption(value: string) {
  const lower = value.toLowerCase();
  if (lower.includes('mono')) return 'monospace';
  if (lower.includes('serif') && !lower.includes('sans')) return 'Georgia, serif';
  return 'Arial, sans-serif';
}

type History = { svg: string; past: SvgModel[]; future: SvgModel[] };
type Drag = {
  mode: 'move' | 'resize' | 'node';
  id: string;
  target: SVGGraphicsElement;
  origin: PathPoint;
  baseSvg: string;
  handle?: ResizeHandle;
  node?: { segment: number; index: number };
};
type Tool = 'select' | 'pen' | 'nodes';
type InspectorTab = 'properties' | 'layers';

function NumericField({ label, value, onCommit, min }: {
  label: string; value: number; onCommit: (value: number) => void; min?: number;
}) {
  return (
    <label>{label}<input key={value} type="number" step="any" min={min} defaultValue={value}
      onBlur={(event) => {
        const next = event.currentTarget.valueAsNumber;
        if (Number.isFinite(next) && (min === undefined || next >= min)) {
          if (next !== value) onCommit(next);
        } else event.currentTarget.value = String(value);
      }}
      onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
    /></label>
  );
}

export function Editor({ model, onChange }: { model: SvgModel; onChange: (model: SvgModel) => void }) {
  const [selected, setSelected] = useState('');
  const [tool, setTool] = useState<Tool>('select');
  const [tab, setTab] = useState<InspectorTab>('properties');
  const [penPoints, setPenPoints] = useState<PathSegment[]>([]);
  const [curved, setCurved] = useState(false);
  const [penX, setPenX] = useState(10);
  const [penY, setPenY] = useState(10);
  const [nodeIndex, setNodeIndex] = useState(0);
  const [message, setMessage] = useState('');
  const [liveSvg, setLiveSvg] = useState<string | null>(null);
  const [activeGuides, setActiveGuides] = useState<SnapGuide[]>([]);
  const [dragOverImage, setDragOverImage] = useState(false);
  const imageInput = useRef<HTMLInputElement>(null);
  const textInputRef = useRef<HTMLTextAreaElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pointerDrag = useRef<Drag | null>(null);
  const [history, setHistory] = useState<History>(() => ({ svg: model.svg, past: [], future: [] }));

  const {
    zoom, pan, spacePressed, isPanning, resetView, stepZoom,
    handleStagePointerDown, handleStagePointerMove, handleStagePointerUp, handleStageWheel,
  } = useCanvasNavigation({
    stageRef,
    contentWidthPx: model.widthMm * MM_TO_PX,
    contentHeightPx: model.heightMm * MM_TO_PX,
  });

  const activeSvg = liveSvg ?? model.svg;
  const root = parseSvg(activeSvg);
  const element = findObject(root, selected);
  const kind = element?.localName;
  const isText = kind === 'text';
  const isPath = kind === 'path';
  const path = isPath ? parsePath(element?.getAttribute('d') ?? '') : null;
  const surface = editableSurface(root);
  const isGrid = surface !== root;
  const [canvasX, canvasY, canvasWidth, canvasHeight] = svgViewBox(surface);
  const controls = history.svg === model.svg ? history : undefined;
  const selectedBounds = element && !element.hasAttribute('data-folium-cell')
    ? getElementBounds(element, { width: canvasWidth, height: canvasHeight })
    : null;

  function focusObject(id: string, switchTab = false) {
    setSelected(id);
    setNodeIndex(0);
    if (id && switchTab) setTab('properties');
  }

  function apply(callback: (root: SVGSVGElement) => void) {
    const next = editSvg(model, callback);
    if (next.svg === model.svg) return;
    const past = controls?.past ?? [];
    setHistory({ svg: next.svg, past: [...past.slice(-59), model], future: [] });
    onChange(next);
  }

  function goHistory(direction: 'past' | 'future') {
    const current = history;
    if (current.svg !== model.svg) return;
    const value = current[direction].at(-1);
    if (!value) return;
    setHistory(direction === 'past'
      ? { svg: value.svg, past: current.past.slice(0, -1), future: [...current.future, model] }
      : { svg: value.svg, past: [...current.past, model], future: current.future.slice(0, -1) });
    onChange({ ...model, svg: value.svg });
    focusObject('');
    setMessage(direction === 'past' ? 'Alteração desfeita.' : 'Alteração refeita.');
  }

  function addObject(tag: string, attrs: Record<string, number | string>, text?: string) {
    const id = `editor-${crypto.randomUUID()}`;
    apply((svg) => {
      const node = svg.ownerDocument.createElementNS(SVG_NS, tag);
      editAttributes(node, { 'data-folium-id': id, ...attrs });
      editableSurface(svg).append(node);
      if (text !== undefined) setTextBlock(node, text, {
        width: canvasWidth * 0.84, height: canvasHeight * 0.6, fontSize: canvasHeight * 0.18, autoFit: true,
      });
    });
    focusObject(id, true);
    setTool('select');
    setMessage(`${objectNames[tag]} inserido.`);
  }

  function removeSelected() {
    if (!element || element.hasAttribute('data-folium-cell')) return;
    apply((svg) => findObject(svg, selected)?.remove());
    focusObject('');
    setMessage('Elemento removido. Use Desfazer para recuperá-lo.');
  }

  function duplicateSelected() {
    if (!element || element.hasAttribute('data-folium-cell')) return;
    let created: string | null = null;
    apply((svg) => {
      created = duplicateElement(svg, selected, Math.max(2, Math.round(canvasWidth * 0.04)));
    });
    if (created) {
      focusObject(created, true);
      setMessage('Elemento duplicado.');
    }
  }

  function reorderSelected(direction: 'forward' | 'backward') {
    if (!element || element.hasAttribute('data-folium-cell')) return;
    apply((svg) => { reorderElement(svg, selected, direction); });
    setMessage(direction === 'forward' ? 'Elemento trazido para frente.' : 'Elemento enviado para trás.');
  }

  function updateSelected(callback: (object: Element) => void) {
    apply((svg) => {
      const object = findObject(svg, selected);
      if (object) callback(object);
    });
  }

  function toggleVisibility(id: string) {
    apply((svg) => {
      const node = findObject(svg, id);
      if (!node || node.hasAttribute('data-folium-cell')) return;
      if (node.getAttribute('display') === 'none') node.removeAttribute('display');
      else node.setAttribute('display', 'none');
    });
  }

  function toggleLock(id: string) {
    apply((svg) => {
      const node = findObject(svg, id);
      if (!node || node.hasAttribute('data-folium-cell')) return;
      if (node.getAttribute('data-folium-locked') === 'true') node.removeAttribute('data-folium-locked');
      else node.setAttribute('data-folium-locked', 'true');
    });
  }

  function reorderById(draggedId: string, targetId: string, position: 'before' | 'after') {
    apply((svg) => {
      const dragged = findObject(svg, draggedId);
      const target = findObject(svg, targetId);
      if (!dragged || !target || dragged.parentElement !== target.parentElement) return;
      if (position === 'before') target.before(dragged);
      else target.after(dragged);
    });
    setMessage('Ordem das camadas atualizada.');
  }

  function syncTextStyles(object: Element) {
    const span = object.querySelector('tspan');
    for (const attribute of ['fill', 'font-family', 'font-weight', 'font-style', 'text-anchor', 'letter-spacing']) {
      const value = span?.getAttribute(attribute);
      if (value !== undefined && value !== null && !object.hasAttribute(attribute)) object.setAttribute(attribute, value);
    }
  }

  function applyTextResize(object: Element) {
    if (object.localName !== 'text') return;
    syncTextStyles(object);
    setTextBlock(object, objectText(object), {
      width: numberAttr(object, 'data-folium-width', canvasWidth * 0.84),
      height: numberAttr(object, 'data-folium-height', canvasHeight * 0.6),
      fontSize: textSize(object, canvasHeight * 0.18),
      autoFit: object.getAttribute('data-folium-fit') === 'auto',
    });
  }

  function changeText(updates: Partial<{
    width: number; height: number; fontSize: number; autoFit: boolean;
    text: string; x: number; y: number;
    fontFamily: string; fontWeight: string; fontStyle: string; textAnchor: string;
  }>) {
    updateSelected((object) => {
      const hasField = object.hasAttribute('data-folium-field');
      const text = updates.text === undefined || hasField
        ? objectText(object)
        : updates.text;
      const fontSize = updates.fontSize ?? textSize(object, canvasHeight * 0.18);
      const nextText = updates.text !== undefined && hasField
        ? (object.getAttribute('data-folium-prefix') ?? '') + updates.text
        : text;
      syncTextStyles(object);
      if (updates.fontFamily !== undefined) object.setAttribute('font-family', updates.fontFamily);
      if (updates.fontWeight !== undefined) object.setAttribute('font-weight', updates.fontWeight);
      if (updates.fontStyle !== undefined) object.setAttribute('font-style', updates.fontStyle);
      if (updates.textAnchor !== undefined) object.setAttribute('text-anchor', updates.textAnchor);
      editAttributes(object, { x: updates.x ?? textPosition(object, 'x'), y: updates.y ?? textPosition(object, 'y') });
      setTextBlock(object, nextText, {
        width: updates.width ?? numberAttr(object, 'data-folium-width', canvasWidth * 0.84),
        height: updates.height ?? numberAttr(object, 'data-folium-height', canvasHeight * 0.6),
        fontSize,
        autoFit: updates.autoFit ?? object.getAttribute('data-folium-fit') === 'auto',
      });
      if (updates.text !== undefined && hasField) object.setAttribute('data-folium-default', updates.text);
    });
  }

  function updateNodeInSvg(svg: SVGSVGElement, id: string, segment: number, index: number, values: Partial<PathPoint>) {
    const object = findObject(svg, id);
    if (!object) return;
    const currentPath = parsePath(object.getAttribute('d') ?? '');
    if (!currentPath?.[segment]) return;
    const point = [...currentPath[segment].values];
    point[index] = values.x ?? point[index];
    point[index + 1] = values.y ?? point[index + 1];
    const updated = currentPath.map((entry, position) => position === segment ? { ...entry, values: point } : entry);
    object.setAttribute('d', serializePath(updated));
  }

  function updateNode(segment: number, index: number, values: Partial<PathPoint>) {
    updateSelected((object) => {
      const currentPath = parsePath(object.getAttribute('d') ?? '');
      if (!currentPath?.[segment]) return;
      const point = [...currentPath[segment].values];
      point[index] = values.x ?? point[index];
      point[index + 1] = values.y ?? point[index + 1];
      const updated = currentPath.map((entry, position) => position === segment ? { ...entry, values: point } : entry);
      object.setAttribute('d', serializePath(updated));
    });
  }

  function addPenPoint(point: PathPoint) {
    setPenPoints((points) => {
      const previous = points[points.length - 1];
      if (!previous) return [{ command: 'M', values: [point.x, point.y] }];
      const [x, y] = previous.values.slice(-2);
      return [...points, penSegment({ x, y }, point, curved)];
    });
  }

  function finishPen(closed: boolean) {
    if (penPoints.length < 2) {
      setMessage('Marque ao menos dois pontos no papel.');
      return;
    }
    addObject('path', {
      d: serializePath(closed ? [...penPoints, { command: 'Z', values: [] }] : penPoints),
      fill: closed ? '#111111' : 'none',
      stroke: '#111111',
      'stroke-width': Math.max(0.4, Math.round(canvasWidth * 0.007 * 100) / 100),
    });
    setPenPoints([]);
  }

  function handleImageFile(file: File | undefined) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setMessage('Escolha uma imagem PNG, JPEG ou WebP de até 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setMessage('Não foi possível ler a imagem.');
    reader.onload = () => {
      if (typeof reader.result === 'string') addObject('image', {
        x: canvasX + canvasWidth * 0.2, y: canvasY + canvasHeight * 0.2,
        width: canvasWidth * 0.45, height: canvasHeight * 0.45,
        href: reader.result,
      });
    };
    reader.readAsDataURL(file);
  }

  function renderDrawing() {
    const drawing = root.cloneNode(true) as SVGSVGElement;
    const drawingTarget = editableSurface(drawing);
    const selectedEl = findObject(drawing, selected);
    selectedEl?.setAttribute('data-editor-selected', 'true');

    if (activeGuides.length) {
      const guidesGroup = drawing.ownerDocument.createElementNS(SVG_NS, 'g');
      guidesGroup.setAttribute('data-editor-guides', 'true');
      for (const guide of activeGuides) {
        const line = drawing.ownerDocument.createElementNS(SVG_NS, 'line');
        editAttributes(line, guide.axis === 'x'
          ? { x1: guide.position, y1: canvasY, x2: guide.position, y2: canvasY + canvasHeight, class: styles.snapGuide }
          : { x1: canvasX, y1: guide.position, x2: canvasX + canvasWidth, y2: guide.position, class: styles.snapGuide });
        guidesGroup.append(line);
      }
      drawingTarget.append(guidesGroup);
    }

    if (selectedEl && tool !== 'nodes' && !selectedEl.hasAttribute('data-folium-cell')) {
      const bounds = getElementBounds(selectedEl, { width: canvasWidth, height: canvasHeight });
      if (bounds) {
        const overlay = drawing.ownerDocument.createElementNS(SVG_NS, 'g');
        overlay.setAttribute('data-editor-overlay', 'true');
        const box = drawing.ownerDocument.createElementNS(SVG_NS, 'rect');
        editAttributes(box, {
          x: bounds.x, y: bounds.y, width: Math.max(0.5, bounds.width), height: Math.max(0.5, bounds.height),
          class: styles.selectionBox,
        });
        overlay.append(box);

        if (isResizableElement(selectedEl) && selectedEl.getAttribute('data-folium-locked') !== 'true') {
          const handleSize = Math.max(1.6, Math.min(4.5, Math.max(canvasWidth, canvasHeight) * 0.024));
          const coords: Record<ResizeHandle, [number, number]> = {
            nw: [bounds.x, bounds.y],
            ne: [bounds.x + bounds.width, bounds.y],
            sw: [bounds.x, bounds.y + bounds.height],
            se: [bounds.x + bounds.width, bounds.y + bounds.height],
          };
          for (const handle of RESIZE_HANDLES) {
            const [hx, hy] = coords[handle];
            const rect = drawing.ownerDocument.createElementNS(SVG_NS, 'rect');
            editAttributes(rect, {
              x: hx - handleSize / 2, y: hy - handleSize / 2,
              width: handleSize, height: handleSize, rx: handleSize * 0.15,
              class: `${styles.resizeHandle} ${styles[`handle_${handle}`]}`,
              'data-editor-resize': handle,
            });
            overlay.append(rect);
          }
        }
        drawingTarget.append(overlay);
      }
    }

    if (penPoints.length) {
      const guide = drawing.ownerDocument.createElementNS(SVG_NS, 'path');
      editAttributes(guide, { d: serializePath(penPoints), class: styles.penGuide });
      drawingTarget.append(guide);
      for (const point of penPoints) {
        const marker = drawing.ownerDocument.createElementNS(SVG_NS, 'circle');
        editAttributes(marker, { cx: point.values[point.values.length - 2], cy: point.values[point.values.length - 1], r: canvasWidth * 0.009, class: styles.penPoint });
        drawingTarget.append(marker);
      }
    }

    if (tool === 'nodes' && path) {
      const selectedPath = findObject(drawing, selected);
      const overlay = drawing.ownerDocument.createElementNS(SVG_NS, 'g');
      const transform = selectedPath?.getAttribute('transform');
      if (transform) overlay.setAttribute('transform', transform);
      let prior: PathPoint | undefined;
      path.forEach((segment, segmentIndex) => {
        const points = segmentPoints(segment);
        if (!points.length) return;
        const end = points[0].index;
        const endpoint = { x: segment.values[end], y: segment.values[end + 1] };
        const visible = path.length <= 200 || segmentIndex === nodeIndex;
        if (visible) {
          for (const { index } of points.slice(1)) {
            const anchor = index === 0 && prior ? prior : endpoint;
            const line = drawing.ownerDocument.createElementNS(SVG_NS, 'line');
            editAttributes(line, { x1: anchor.x, y1: anchor.y, x2: segment.values[index], y2: segment.values[index + 1], class: styles.controlLine });
            overlay.append(line);
          }
          for (const { index } of points) {
            const marker = drawing.ownerDocument.createElementNS(SVG_NS, 'circle');
            editAttributes(marker, {
              cx: segment.values[index], cy: segment.values[index + 1],
              r: canvasWidth * (index === end ? 0.012 : 0.009),
              class: index === end ? styles.anchor : styles.handle,
              'data-editor-node': segmentIndex,
              'data-editor-index': index,
            });
            overlay.append(marker);
          }
        }
        prior = endpoint;
      });
      selectedPath?.after(overlay);
    }
    return serializeSvg(drawing);
  }

  function applyDragMutation(
    svg: SVGSVGElement,
    drag: Drag,
    current: PathPoint,
    dx: number,
    dy: number,
    snapEnabled: boolean,
  ): SnapGuide[] {
    if (drag.mode === 'node' && drag.node) {
      updateNodeInSvg(svg, drag.id, drag.node.segment, drag.node.index, current);
      return [];
    }
    const node = findObject(svg, drag.id);
    if (!node) return [];
    if (drag.mode === 'resize' && drag.handle) {
      resizeElement(node, drag.handle, dx, dy, 2);
      if (node.localName === 'text') applyTextResize(node);
      return [];
    }
    moveElement(node, dx, dy);
    if (!snapEnabled) return [];

    const surfaceEl = editableSurface(svg);
    const [cx, cy, cw, ch] = svgViewBox(surfaceEl);
    const moving = getElementBounds(node, { width: cw, height: ch });
    if (!moving) return [];

    const siblings = Array.from(surfaceEl.children)
      .filter((child) => {
        const cid = child.getAttribute('data-folium-id');
        return Boolean(cid && cid !== drag.id && !child.hasAttribute('data-folium-cell') && child.getAttribute('display') !== 'none');
      })
      .map((child) => getElementBounds(child, { width: cw, height: ch }))
      .filter((b): b is NonNullable<typeof b> => b !== null);

    const snap = computeSnap(moving, siblings, { x: cx, y: cy, width: cw, height: ch }, 1.5);
    if (snap.dx !== 0 || snap.dy !== 0) moveElement(node, snap.dx, snap.dy);
    return snap.guides;
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (spacePressed || event.button === 1) return;
    if (event.button !== 0 || !(event.target instanceof SVGElement)) return;
    const svg = event.currentTarget.querySelector('svg');
    if (!svg) return;
    if (tool === 'pen') {
      const point = pointAt(event, editableSurface(svg));
      if (point) addPenPoint(point);
      return;
    }
    const resizeTarget = event.target.closest('[data-editor-resize]');
    if (resizeTarget && selected) {
      const handle = resizeTarget.getAttribute('data-editor-resize') as ResizeHandle;
      const target = editableSurface(svg);
      const origin = pointAt(event, target);
      if (!origin) return;
      pointerDrag.current = { mode: 'resize', handle, id: selected, target, origin, baseSvg: model.svg };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    const marker = event.target.closest('[data-editor-node]');
    if (marker) {
      const segment = Number(marker.getAttribute('data-editor-node'));
      const index = Number(marker.getAttribute('data-editor-index'));
      const target = findObject(svg, selected);
      if (!(target instanceof SVGGraphicsElement)) return;
      const origin = pointAt(event, target);
      if (!origin) return;
      pointerDrag.current = { mode: 'node', id: selected, target, origin, baseSvg: model.svg, node: { segment, index } };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    const object = event.target.closest('[data-folium-id]');
    if (object?.getAttribute('data-folium-locked') === 'true') return;
    const id = object?.hasAttribute('data-folium-cell') ? '' : object?.getAttribute('data-folium-id') ?? '';
    focusObject(id, Boolean(id));
    if (!id || tool === 'nodes' || !(object instanceof SVGGraphicsElement)) return;
    const target = object.parentElement;
    if (!(target instanceof SVGGraphicsElement)) return;
    const origin = pointAt(event, target);
    if (!origin) return;
    pointerDrag.current = { mode: 'move', id, target, origin, baseSvg: model.svg };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = pointerDrag.current;
    if (!drag) return;
    const target = drag.target.isConnected ? drag.target : drag.mode === 'node'
      ? findObject(event.currentTarget, drag.id)
      : drag.mode === 'resize'
        ? editableSurface(event.currentTarget.querySelector('svg') as SVGSVGElement)
        : findObject(event.currentTarget, drag.id)?.parentElement;
    if (!(target instanceof SVGGraphicsElement)) return;
    const current = pointAt(event, target);
    if (!current) return;
    const dx = Math.round((current.x - drag.origin.x) * 100) / 100;
    const dy = Math.round((current.y - drag.origin.y) * 100) / 100;
    if (Math.hypot(dx, dy) < 0.1) return;
    const previewRoot = parseSvg(drag.baseSvg);
    const guides = applyDragMutation(previewRoot, drag, current, dx, dy, !event.altKey);
    setActiveGuides(guides);
    setLiveSvg(serializeSvg(previewRoot));
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const drag = pointerDrag.current;
    pointerDrag.current = null;
    setLiveSvg(null);
    setActiveGuides([]);
    if (!drag) return;
    const target = drag.target.isConnected ? drag.target : drag.mode === 'node'
      ? findObject(event.currentTarget, drag.id)
      : drag.mode === 'resize'
        ? editableSurface(event.currentTarget.querySelector('svg') as SVGSVGElement)
        : findObject(event.currentTarget, drag.id)?.parentElement;
    if (!(target instanceof SVGGraphicsElement)) return;
    const current = pointAt(event, target);
    if (!current) return;
    const dx = Math.round((current.x - drag.origin.x) * 100) / 100;
    const dy = Math.round((current.y - drag.origin.y) * 100) / 100;
    if (Math.hypot(dx, dy) < 0.15) {
      if (drag.node) setNodeIndex(drag.node.segment);
      return;
    }
    if (drag.mode === 'node' && drag.node) {
      updateNode(drag.node.segment, drag.node.index, current);
      setNodeIndex(drag.node.segment);
      return;
    }
    apply((svg) => { applyDragMutation(svg, drag, current, dx, dy, !event.altKey); });
  }

  function handlePaperDoubleClick(event: PointerEvent<HTMLDivElement>) {
    if (!(event.target instanceof SVGElement)) return;
    const object = event.target.closest('[data-folium-id]');
    if (!object || object.localName !== 'text' || object.hasAttribute('data-folium-cell') || object.getAttribute('data-folium-locked') === 'true') return;
    const id = object.getAttribute('data-folium-id') ?? '';
    if (!id) return;
    focusObject(id, true);
    requestAnimationFrame(() => {
      textInputRef.current?.focus();
      textInputRef.current?.select();
    });
  }

  function insertText() {
    addObject('text', { x: canvasX + canvasWidth * 0.08, y: canvasY + canvasHeight * 0.25, fill: '#111111', 'font-family': 'Arial, sans-serif' }, 'Novo texto');
  }

  function insertLine() {
    addObject('line', { x1: canvasX + canvasWidth * 0.15, y1: canvasY + canvasHeight * 0.5, x2: canvasX + canvasWidth * 0.85, y2: canvasY + canvasHeight * 0.5, stroke: '#111111', 'stroke-width': Math.max(0.5, Math.round(canvasWidth * 0.008 * 100) / 100) });
  }

  function insertRect() {
    addObject('rect', { x: canvasX + canvasWidth * 0.2, y: canvasY + canvasHeight * 0.2, width: canvasWidth * 0.35, height: canvasHeight * 0.35, fill: '#111111' });
  }

  function insertEllipse() {
    addObject('ellipse', { cx: canvasX + canvasWidth * 0.5, cy: canvasY + canvasHeight * 0.5, rx: canvasWidth * 0.18, ry: canvasHeight * 0.18, fill: '#111111' });
  }

  function handleEditorKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.target instanceof HTMLElement && (event.target.matches('input, select, textarea') || event.target.isContentEditable)) return;

    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && key === 'z') {
      event.preventDefault();
      goHistory(event.shiftKey ? 'future' : 'past');
      return;
    }
    if ((event.ctrlKey || event.metaKey) && key === 'y') {
      event.preventDefault();
      goHistory('future');
      return;
    }
    if ((event.ctrlKey || event.metaKey) && key === 'd' && element) {
      event.preventDefault();
      duplicateSelected();
      return;
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && element) {
      event.preventDefault();
      removeSelected();
      return;
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key) && element && !element.hasAttribute('data-folium-cell')) {
      event.preventDefault();
      const step = event.shiftKey ? 5 : 1;
      const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
      const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
      updateSelected((object) => moveElement(object, dx, dy));
      return;
    }
    if (event.key === 'Escape') {
      setTool('select');
      setPenPoints([]);
      focusObject('');
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (key === 'v') { setTool('select'); setPenPoints([]); }
    else if (key === 't') insertText();
    else if (key === 'l') insertLine();
    else if (key === 'r') insertRect();
    else if (key === 'o') insertEllipse();
    else if (key === 'p') { setTool('pen'); focusObject(''); }
    else if (key === 'n') { setTool('nodes'); setPenPoints([]); }
    else if (key === '0') { event.preventDefault(); resetView(); }
  }

  const fillAttr = element?.getAttribute('fill') ?? '';
  const hasNoFill = fillAttr === 'none';
  const strokeAttr = element?.getAttribute('stroke') ?? '';
  const hasNoStroke = !strokeAttr || strokeAttr === 'none';
  const opacityAttr = element ? numberAttr(element, 'opacity', 1) : 1;
  const opacityPercent = Math.round(Math.max(0, Math.min(1, opacityAttr)) * 100);
  const currentFontFamily = element && isText ? normalizeFontFamilyOption(textStyleAttr(element, 'font-family', 'Arial, sans-serif')) : 'Arial, sans-serif';
  const currentWeight = element && isText ? textStyleAttr(element, 'font-weight', '400') : '400';
  const isBold = currentWeight === 'bold' || Number(currentWeight) >= 600;
  const isItalic = element && isText ? textStyleAttr(element, 'font-style', 'normal') === 'italic' : false;
  const currentAnchor = element && isText ? textStyleAttr(element, 'text-anchor', 'start') : 'start';

  const panTransform = `translate(${pan.x}px, ${pan.y}px)`;
  const paperStyle = zoom === 'fit'
    ? { transform: panTransform, width: `min(100%, ${100 * model.widthMm / model.heightMm}cqh)` }
    : { width: `${Math.round(model.widthMm * MM_TO_PX * zoom)}px`, maxWidth: 'none', transform: panTransform };

  return (
    <section className={styles.editor} aria-label="Editor SVG" onKeyDown={handleEditorKeys}>
      {tool === 'pen' && <div className={styles.penBar} role="group" aria-label="Controles da caneta">
        <p>Marque os pontos no papel e finalize o caminho.</p>
        <label><input type="checkbox" checked={curved} onChange={(event) => setCurved(event.target.checked)} /> Segmento curvo</label>
        <button type="button" disabled={penPoints.length < 2} onClick={() => finishPen(false)}>Finalizar caminho</button>
        <button type="button" disabled={penPoints.length < 3} onClick={() => finishPen(true)}>Fechar caminho</button>
        <button type="button" onClick={() => { setPenPoints([]); setTool('select'); }}>Cancelar</button>
        <details className={styles.penCoordinates}>
          <summary>Coordenadas</summary>
          <div>
            <NumericField label="Ponto X" value={penX} onCommit={setPenX} />
            <NumericField label="Ponto Y" value={penY} onCommit={setPenY} />
            <button type="button" onClick={() => addPenPoint({ x: penX, y: penY })}>Adicionar ponto</button>
          </div>
        </details>
      </div>}

      {isGrid && <p className={styles.instruction}>Elementos inseridos nesta célula se repetem na grade durante a impressão.</p>}
      {tool === 'nodes' && <p className={styles.instruction}>Selecione um caminho. Arraste os nós e as alças ou ajuste suas coordenadas nas propriedades.</p>}
      <p className={styles.status} role="status">{message}</p>

      <div className={styles.layout}>
        <div
          className={styles.stageWrap}
          data-drag-over={dragOverImage || undefined}
          onDragOver={(event: DragEvent<HTMLDivElement>) => {
            if (!event.dataTransfer.types.includes('Files')) return;
            event.preventDefault();
            setDragOverImage(true);
          }}
          onDragLeave={() => setDragOverImage(false)}
          onDrop={(event: DragEvent<HTMLDivElement>) => {
            event.preventDefault();
            setDragOverImage(false);
            handleImageFile(event.dataTransfer.files?.[0]);
          }}
        >
          <div className={styles.floatingIsland} role="group" aria-label="Ferramentas de edição">
            <button type="button" title="Selecionar (V)" aria-pressed={tool === 'select'} onClick={() => { setTool('select'); setPenPoints([]); }}><MousePointer2 aria-hidden="true" /> Selecionar</button>
            <button type="button" title="Texto (T)" onClick={insertText}><Type aria-hidden="true" /> Texto</button>
            <button type="button" title="Linha (L)" onClick={insertLine}><Minus aria-hidden="true" /> Linha</button>
            <button type="button" title="Retângulo (R)" onClick={insertRect}><Square aria-hidden="true" /> Retângulo</button>
            <button type="button" title="Elipse (O)" onClick={insertEllipse}><Circle aria-hidden="true" /> Elipse</button>
            <button type="button" title="Inserir imagem" onClick={() => imageInput.current?.click()}><ImagePlus aria-hidden="true" /> Imagem</button>
            <button type="button" title="Caneta (P)" aria-pressed={tool === 'pen'} onClick={() => { setTool('pen'); focusObject(''); }}><PenTool aria-hidden="true" /> Caneta</button>
            <button type="button" title="Editar nós (N)" aria-pressed={tool === 'nodes'} onClick={() => { setTool('nodes'); setPenPoints([]); }}><Waypoints aria-hidden="true" /> Nós</button>
            <span className={styles.islandDivider} aria-hidden="true" />
            <button type="button" disabled={!controls?.past.length} onClick={() => goHistory('past')} title="Desfazer (Ctrl+Z)" aria-label="Desfazer"><Undo2 aria-hidden="true" /></button>
            <button type="button" disabled={!controls?.future.length} onClick={() => goHistory('future')} title="Refazer (Ctrl+Shift+Z)" aria-label="Refazer"><Redo2 aria-hidden="true" /></button>
            <input hidden ref={imageInput} type="file" aria-label="Arquivo de imagem" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              handleImageFile(file);
            }} />
          </div>

          <div
            ref={stageRef}
            className={styles.stage}
            data-panning={isPanning ? 'active' : spacePressed ? 'ready' : undefined}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerUp}
            onWheel={handleStageWheel}
          >
            <div className={styles.paper} style={paperStyle} aria-label="Área de desenho"
              data-tool={tool} data-zoom={zoom === 'fit' ? 'fit' : 'custom'}
              onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp}
              onPointerCancel={() => { pointerDrag.current = null; setLiveSvg(null); setActiveGuides([]); }}
              onDoubleClick={handlePaperDoubleClick}
              dangerouslySetInnerHTML={{ __html: renderDrawing() }} />
          </div>

          <div className={styles.canvasFooter}>
            <div className={styles.hudReadout} aria-label="Medidas em milímetros">
              {selectedBounds
                ? `X ${round1(selectedBounds.x)} · Y ${round1(selectedBounds.y)} · ${round1(selectedBounds.width)} × ${round1(selectedBounds.height)} mm`
                : `Folha ${model.widthMm} × ${model.heightMm} mm`}
            </div>

            <div className={styles.zoomBar} role="group" aria-label="Zoom do palco">
              <button type="button" onClick={() => stepZoom(-0.25)} aria-label="Diminuir zoom" title="Diminuir zoom"><ZoomOut aria-hidden="true" /></button>
              <span className={styles.zoomValue}>{zoom === 'fit' ? 'Ajuste' : `${Math.round(zoom * 100)}%`}</span>
              <button type="button" onClick={() => stepZoom(0.25)} aria-label="Aumentar zoom" title="Aumentar zoom"><ZoomIn aria-hidden="true" /></button>
              <button type="button" onClick={resetView} aria-pressed={zoom === 'fit'} title="Encaixar na tela (0)"><Maximize2 aria-hidden="true" /> Encaixar</button>
            </div>
          </div>
        </div>

        <aside className={styles.inspector} aria-label="Elementos e propriedades">
          <div className={styles.tabs} role="tablist" aria-label="Painéis do inspetor">
            <button type="button" role="tab" aria-selected={tab === 'properties'} onClick={() => setTab('properties')}>Propriedades</button>
            <button type="button" role="tab" aria-selected={tab === 'layers'} onClick={() => setTab('layers')}>Camadas</button>
          </div>

          {tab === 'layers' && <section role="tabpanel" aria-label="Camadas">
            <h3>Camadas</h3>
            <LayersPanel
              root={root}
              selected={selected}
              onSelect={(id) => focusObject(id, true)}
              onToggleVisibility={toggleVisibility}
              onToggleLock={toggleLock}
              onReorderById={reorderById}
            />
          </section>}

          {tab === 'properties' && (element ? <section key={selected} role="tabpanel" aria-label="Propriedades" className={styles.properties}>
            <div className={styles.propHeader}>
              <h3>{objectNames[kind ?? ''] ?? 'Elemento'}</h3>
              <div className={styles.quickActions} role="group" aria-label="Ações rápidas do elemento">
                <button type="button" onClick={duplicateSelected} title="Duplicar (Ctrl+D)" aria-label="Duplicar elemento"><Copy aria-hidden="true" /></button>
                <button type="button" onClick={() => reorderSelected('forward')} title="Trazer para frente" aria-label="Trazer para frente"><ArrowUp aria-hidden="true" /></button>
                <button type="button" onClick={() => reorderSelected('backward')} title="Enviar para trás" aria-label="Enviar para trás"><ArrowDown aria-hidden="true" /></button>
                <button type="button" className={styles.remove} onClick={removeSelected} title="Remover (Delete)" aria-label="Remover elemento"><Trash2 aria-hidden="true" /></button>
              </div>
            </div>

            {isText && <details open className={styles.propSection}>
              <summary>Conteúdo e tipografia</summary>
              <div className={styles.propSectionBody}>
                <label>{element.hasAttribute('data-folium-field') ? 'Valor padrão' : 'Conteúdo do texto'}
                  <textarea ref={textInputRef} rows={3} value={element.hasAttribute('data-folium-field') ? element.getAttribute('data-folium-default') ?? '' : objectText(element)} onChange={(event) => changeText({ text: event.target.value })} />
                </label>
                <label>Família
                  <select value={currentFontFamily} onChange={(event) => changeText({ fontFamily: event.target.value })}>
                    {FONT_FAMILIES.map((font) => <option key={font.value} value={font.value}>{font.label}</option>)}
                  </select>
                </label>
                <EditableSlider
                  label="Tamanho da fonte"
                  value={round1(textSize(element, canvasHeight * 0.18))}
                  min={1}
                  max={Math.max(40, Math.round(canvasHeight * 0.9))}
                  step={0.5}
                  unit="pt"
                  onChange={(fontSize) => changeText({ fontSize })}
                />
                <div className={styles.formatRow} role="group" aria-label="Formatação de texto">
                  <button type="button" aria-pressed={isBold} onClick={() => changeText({ fontWeight: isBold ? '400' : '700' })} aria-label="Negrito"><Bold aria-hidden="true" /></button>
                  <button type="button" aria-pressed={isItalic} onClick={() => changeText({ fontStyle: isItalic ? 'normal' : 'italic' })} aria-label="Itálico"><Italic aria-hidden="true" /></button>
                  <button type="button" aria-pressed={currentAnchor === 'start'} onClick={() => changeText({ textAnchor: 'start' })} aria-label="Alinhar à esquerda"><AlignLeft aria-hidden="true" /></button>
                  <button type="button" aria-pressed={currentAnchor === 'middle'} onClick={() => changeText({ textAnchor: 'middle' })} aria-label="Centralizar"><AlignCenter aria-hidden="true" /></button>
                  <button type="button" aria-pressed={currentAnchor === 'end'} onClick={() => changeText({ textAnchor: 'end' })} aria-label="Alinhar à direita"><AlignRight aria-hidden="true" /></button>
                </div>
                {element.getAttribute('data-folium-field') !== 'volume' && <label className={styles.checkbox}>
                  <input type="checkbox" checked={element.hasAttribute('data-folium-field')} onChange={(event) => {
                    const fillable = event.target.checked;
                    updateSelected((object) => {
                      if (fillable) editAttributes(object, {
                        'data-folium-field': selected,
                        'data-folium-label': objectText(object).split('\n')[0] || 'Texto',
                        'data-folium-default': objectText(object),
                      });
                      else for (const attribute of ['field', 'label', 'type', 'default', 'required', 'prefix']) {
                        object.removeAttribute(`data-folium-${attribute}`);
                      }
                    });
                  }} /> Preencher na impressão
                </label>}
                {element.hasAttribute('data-folium-field') && element.getAttribute('data-folium-field') !== 'volume' && <>
                  <label>Nome do campo<input value={element.getAttribute('data-folium-label') ?? ''} onChange={(event) => {
                    const label = event.target.value;
                    updateSelected((object) => object.setAttribute('data-folium-label', label));
                  }} /></label>
                  <label className={styles.checkbox}>
                    <input type="checkbox" checked={element.getAttribute('data-folium-required') === 'true'} onChange={(event) => {
                      const required = event.target.checked;
                      updateSelected((object) => object.setAttribute('data-folium-required', String(required)));
                    }} /> Campo obrigatório
                  </label>
                </>}
                <label className={styles.checkbox}><input type="checkbox" checked={element.getAttribute('data-folium-fit') === 'auto'}
                  onChange={(event) => changeText({ autoFit: event.target.checked })} /> Ajustar texto ao bloco</label>
                <div className={styles.columns}>
                  <NumericField label="Largura do bloco" min={0.1} value={numberAttr(element, 'data-folium-width', canvasWidth * 0.84)} onCommit={(width) => changeText({ width })} />
                  <NumericField label="Altura do bloco" min={0.1} value={numberAttr(element, 'data-folium-height', canvasHeight * 0.6)} onCommit={(height) => changeText({ height })} />
                </div>
              </div>
            </details>}

            {kind && (objectAttributes[kind] || kind === 'rect') && <details open className={styles.propSection}>
              <summary>Posição e dimensões</summary>
              <div className={styles.propSectionBody}>
                {objectAttributes[kind] && <div className={styles.columns}>
                  {objectAttributes[kind].map((attribute) => (
                    <NumericField
                      key={attribute}
                      label={attributeLabels[kind]?.[attribute] ?? attribute}
                      min={['width', 'height', 'rx', 'ry', 'r'].includes(attribute) ? 0 : undefined}
                      value={isText && (attribute === 'x' || attribute === 'y') ? textPosition(element, attribute) : numberAttr(element, attribute, 0)}
                      onCommit={(value) => {
                        if (isText && (attribute === 'x' || attribute === 'y')) changeText({ [attribute]: value });
                        else updateSelected((object) => object.setAttribute(attribute, String(value)));
                      }}
                    />
                  ))}
                </div>}
                {kind === 'rect' && (
                  <EditableSlider
                    label="Raio dos cantos"
                    value={numberAttr(element, 'rx', 0)}
                    min={0}
                    max={Math.max(20, Math.round(Math.min(canvasWidth, canvasHeight) / 2))}
                    step={0.5}
                    unit="mm"
                    onChange={(rx) => updateSelected((object) => object.setAttribute('rx', String(rx)))}
                  />
                )}
              </div>
            </details>}

            <details open className={styles.propSection}>
              <summary>Aparência</summary>
              <div className={styles.propSectionBody}>
                {kind !== 'image' && kind !== 'svg' && kind !== 'line' && <div className={styles.colorRow}>
                  <label>Preenchimento
                    <input type="color" disabled={hasNoFill} value={/^#[\da-f]{6}$/i.test(fillAttr) ? fillAttr : '#111111'}
                      onChange={(event) => {
                        const color = event.target.value;
                        updateSelected((object) => object.setAttribute('fill', color));
                      }} />
                  </label>
                  <label className={styles.checkbox}>
                    <input type="checkbox" checked={hasNoFill} onChange={(event) => {
                      const none = event.target.checked;
                      updateSelected((object) => object.setAttribute('fill', none ? 'none' : '#111111'));
                    }} /> Sem preenchimento
                  </label>
                </div>}

                {kind && ['path', 'polygon', 'polyline', 'circle', 'ellipse', 'line', 'rect'].includes(kind) && <div className={styles.strokeGroup}>
                  <div className={styles.colorRow}>
                    <label>Contorno
                      <input type="color" disabled={hasNoStroke} value={/^#[\da-f]{6}$/i.test(strokeAttr) ? strokeAttr : '#111111'}
                        onChange={(event) => {
                          const color = event.target.value;
                          updateSelected((object) => object.setAttribute('stroke', color));
                        }} />
                    </label>
                    <label className={styles.checkbox}>
                      <input type="checkbox" checked={hasNoStroke} onChange={(event) => {
                        const none = event.target.checked;
                        updateSelected((object) => {
                          if (none) object.setAttribute('stroke', 'none');
                          else {
                            object.setAttribute('stroke', '#111111');
                            if (!object.hasAttribute('stroke-width')) object.setAttribute('stroke-width', '1');
                          }
                        });
                      }} /> Sem contorno
                    </label>
                  </div>
                  {!hasNoStroke && (
                    <EditableSlider
                      label="Espessura do contorno"
                      value={numberAttr(element, 'stroke-width', 1)}
                      min={0}
                      max={10}
                      step={0.2}
                      unit="mm"
                      onChange={(value) => updateSelected((object) => {
                        if (!object.hasAttribute('stroke') || object.getAttribute('stroke') === 'none') object.setAttribute('stroke', '#111111');
                        object.setAttribute('stroke-width', String(value));
                      })}
                    />
                  )}
                </div>}

                <EditableSlider
                  label="Opacidade"
                  value={opacityPercent}
                  min={0}
                  max={100}
                  step={1}
                  unit="%"
                  onChange={(pct) => updateSelected((object) => {
                    if (pct >= 100) object.removeAttribute('opacity');
                    else object.setAttribute('opacity', String(Math.round(pct) / 100));
                  })}
                />
              </div>
            </details>

            {isPath && <button type="button" onClick={() => setTool('nodes')}>Editar nós do caminho</button>}
            {tool === 'nodes' && isPath && path?.length ? <>
              <label>Segmento
                <select value={nodeIndex} onChange={(event) => setNodeIndex(Number(event.target.value))}>
                  {path.flatMap((segment, index) => segment.command === 'Z' ? [] : [<option key={index} value={index}>{index + 1} · {segment.command}</option>])}
                </select>
              </label>
              {path[nodeIndex] && segmentPoints(path[nodeIndex]).map(({ index, label }) => (
                <div className={styles.columns} key={index}>
                  <NumericField label={`${label} X`} value={path[nodeIndex].values[index]} onCommit={(x) => updateNode(nodeIndex, index, { x })} />
                  <NumericField label={`${label} Y`} value={path[nodeIndex].values[index + 1]} onCommit={(y) => updateNode(nodeIndex, index, { y })} />
                </div>
              ))}
            </> : null}
            {tool === 'nodes' && isPath && !path && <p>Este caminho não pôde ser interpretado para edição.</p>}
          </section> : <section role="tabpanel" aria-label="Propriedades" className={styles.emptyProp}>
            <p>Clique em um elemento na etiqueta ou escolha uma ferramenta acima.</p>
            <p className={styles.hint}>Atalhos: V Selecionar · T Texto · L Linha · R Retângulo · O Elipse · P Caneta · N Nós · 0 Encaixar · Espaço+Arrastar move o palco · Alt desativa o imã.</p>
          </section>)}
        </aside>
      </div>
    </section>
  );
}
