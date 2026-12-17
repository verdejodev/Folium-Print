import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BarcodeSvg, QRCodeSvg } from '../../components/CodeRenderer';
import { computeGridCells } from '../../domain/template/gridLayout';
import type { DateFormat, TemplateField, TemplateGrid } from '../../types/template';
import { formatDate, getTodayIso } from '../../utils/dateUtils';
import { normalizeFontWeight } from '../../utils/fontUtils';
import { resolveCopyTokens } from '../../utils/paginationTokens';
import { applySvgAdjustments } from '../../utils/svgTransform';
import { parseTemplateDefinition } from '../../utils/templateValidation';
import { physicalLength, parseSvg, serializeSvg, SVG_NS, svgViewBox } from './svgImport';
import { setTextBlock } from './textBlock';

export { parseSvg, serializeSvg, svgViewBox, SVG_NS, setTextBlock };
export { fitTextBlock } from './textBlock';

export interface SvgModel {
  name: string;
  svg: string;
  widthMm: number;
  heightMm: number;
}

export interface ModelField {
  key: string;
  label: string;
  type: 'text' | 'date' | 'number';
  required: boolean;
  defaultValue: string;
}

type Values = Record<string, string>;

function node(parent: Element, name: string, attributes: Record<string, string | number | undefined> = {}): SVGElement {
  const element = parent.ownerDocument.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== undefined) element.setAttribute(key, String(value));
  }
  parent.appendChild(element);
  return element;
}

function assertDimensions(width: number, height: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('Informe dimensões positivas em milímetros.');
  }
}

export function blankModel(widthMm = 100, heightMm = 70): SvgModel {
  assertDimensions(widthMm, heightMm);
  return {
    name: 'Nova etiqueta',
    widthMm,
    heightMm,
    svg: `<svg xmlns="${SVG_NS}" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${widthMm} ${heightMm}"/>`,
  };
}

export function importSvg(source: string, name: string): SvgModel {
  const root = parseSvg(source);
  const [x, y, viewWidth, viewHeight] = svgViewBox(root);
  const widthMm = physicalLength(root.getAttribute('width')) ?? viewWidth * 25.4 / 96;
  const heightMm = physicalLength(root.getAttribute('height')) ?? viewHeight * 25.4 / 96;
  assertDimensions(widthMm, heightMm);
  root.setAttribute('width', `${widthMm}mm`);
  root.setAttribute('height', `${heightMm}mm`);
  root.setAttribute('viewBox', [x, y, viewWidth, viewHeight].join(' '));
  root.querySelectorAll('[data-folium-repeat]').forEach((element) => element.remove());
  gridFrom(root);
  return { name: name.replace(/\.svg$/i, '') || 'SVG importado', widthMm, heightMm, svg: serializeSvg(root) };
}

export function editSvg(model: SvgModel, callback: (root: SVGSVGElement) => void): SvgModel {
  const root = parseSvg(model.svg);
  callback(root);
  return { ...model, svg: serializeSvg(root) };
}

export function resizeModel(model: SvgModel, widthMm: number, heightMm: number): SvgModel {
  assertDimensions(widthMm, heightMm);
  const resized = editSvg(model, (root) => {
    const [x, y, width, height] = svgViewBox(root);
    const grid = gridFrom(root);
    if (grid && (widthMm < grid.marginLeftMm + grid.cols * grid.labelWidthMm + (grid.cols - 1) * grid.gapX + (grid.marginRightMm ?? 0) ||
      heightMm < grid.marginTopMm + grid.rows * grid.labelHeightMm + (grid.rows - 1) * grid.gapY + (grid.marginBottomMm ?? 0))) {
      throw new Error('As dimensões não comportam a grade atual.');
    }
    root.setAttribute('width', `${widthMm}mm`);
    root.setAttribute('height', `${heightMm}mm`);
    root.setAttribute('viewBox', [x, y, width * widthMm / model.widthMm, height * heightMm / model.heightMm].join(' '));
  });
  return { ...resized, widthMm, heightMm };
}

function fieldAttributes(field: ModelField, prefix = '') {
  return {
    'data-folium-field': field.key, 'data-folium-label': field.label, 'data-folium-type': field.type,
    'data-folium-default': field.defaultValue, 'data-folium-required': String(field.required),
    'data-folium-prefix': prefix,
  };
}

export function modelFields(model: SvgModel): ModelField[] {
  const root = parseSvg(model.svg);
  const fields = new Map<string, ModelField>();
  for (const element of root.querySelectorAll('[data-folium-field]')) {
    const key = element.getAttribute('data-folium-field') ?? '';
    const automaticVolume = key === 'volume' && root.getAttribute('data-folium-kind') === 'volumes';
    if (!key || automaticVolume || fields.has(key) || element.closest('[data-folium-repeat]')) continue;
    const type = element.getAttribute('data-folium-type');
    const value = element.getAttribute('data-folium-default') ?? '';
    fields.set(key, {
      key, label: element.getAttribute('data-folium-label') || key,
      type: type === 'date' || type === 'number' ? type : 'text',
      required: element.getAttribute('data-folium-required') === 'true',
      defaultValue: type === 'date' && value === 'today' ? getTodayIso() : value,
    });
  }
  return [...fields.values()];
}

export function isVolumeModel(model: SvgModel): boolean {
  return parseSvg(model.svg).getAttribute('data-folium-kind') === 'volumes';
}

function gridFrom(root: SVGSVGElement): TemplateGrid | undefined {
  const value = root.getAttribute('data-folium-grid');
  if (!value) return undefined;
  try {
    const cells = root.querySelectorAll('[data-folium-cell]');
    if (cells.length !== 1 || cells[0].parentNode !== root || cells[0].localName !== 'svg') {
      throw new Error('A grade não tem uma célula de origem.');
    }
    // Use the legacy parser as the dimension and capacity validator for migrated grids.
    const model = parseTemplateDefinition({
      category: 'a4-sheet', fields: [], grid: JSON.parse(value),
      dimensions: { widthMm: physicalLength(root.getAttribute('width')), heightMm: physicalLength(root.getAttribute('height')) },
    }, { importName: 'Grade A4' });
    return model.grid;
  } catch {
    throw new Error('A grade Folium do SVG é inválida.');
  }
}

export function modelGrid(model: SvgModel) {
  return gridFrom(parseSvg(model.svg));
}

function textBlock(parent: Element, value: string, options: {
  x: number; y: number; width: number; height: number; size: number;
  weight?: number; autoFit?: boolean; align?: string; attributes?: Record<string, string>;
}) {
  const { x, y, width, height, size, weight = 600, autoFit = true, align = 'start', attributes } = options;
  const text = node(parent, 'text', {
    x, y, fill: '#111111', 'font-family': 'Arial, sans-serif', 'font-weight': weight, 'text-anchor': align, ...attributes,
  });
  setTextBlock(text, value, { width, height, fontSize: size, autoFit });
  return text;
}

export const exampleSvg = `<svg xmlns="${SVG_NS}" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="100mm" height="70mm" viewBox="0 0 100 70"><g inkscape:groupmode="layer" inkscape:label="Etiqueta" stroke="#202020"><rect x="5" y="5" width="90" height="60" rx="3" fill="#fff"/><text x="12" y="22" style="font-family:Arial;font-size:8px;fill:#202020;stroke:none">Folium</text><path d="M 12,45 C 30,20 62,62 86,37" style="fill:none;stroke:#222;stroke-width:1.7"/><path d="M 55,18 L 55,29 L 57,29 L 57,24 C 63,25 65,18 59,18 Z" style="fill:#222;stroke:none"/></g></svg>`;

export function textModel(): SvgModel {
  const model = blankModel();
  return editSvg({ ...model, name: 'Etiqueta de texto livre' }, (root) => {
    textBlock(root, 'PAPEL\nCOLOR\nA4', { x: 50, y: 20, width: 88, height: 49, size: 14, weight: 700, align: 'middle' });
  });
}

export function volumeModel(): SvgModel {
  const model = blankModel();
  return editSvg({ ...model, name: 'Envio · Volumes' }, (root) => {
    root.setAttribute('data-folium-kind', 'volumes');
    node(root, 'rect', { x: 4, y: 4, width: 92, height: 62, fill: 'none', stroke: '#111111', 'stroke-width': 0.45 });
    node(root, 'line', { x1: 4, y1: 16, x2: 96, y2: 16, stroke: '#111111', 'stroke-width': 0.45 });
    textBlock(root, 'ETIQUETA DE ENVIO', { x: 8, y: 12, width: 70, height: 6, size: 4.8, weight: 700 });
    textBlock(root, '01/01', {
      x: 92, y: 12, width: 19, height: 6, size: 4.8, weight: 700, align: 'end',
      attributes: fieldAttributes({ key: 'volume', label: 'Volume', type: 'text', defaultValue: '01/01', required: false }),
    });
    const fields: (ModelField & { y: number; prefix: string })[] = [
      { key: 'cliente', label: 'Cliente', type: 'text', defaultValue: '', required: true, y: 26, prefix: 'Cliente: ' },
      { key: 'cidade', label: 'Cidade', type: 'text', defaultValue: '', required: true, y: 35, prefix: 'Cidade: ' },
      { key: 'data', label: 'Data de envio', type: 'date', defaultValue: 'today', required: true, y: 44, prefix: 'Data: ' },
      { key: 'nfe', label: 'NF-e', type: 'text', defaultValue: '', required: false, y: 53, prefix: 'NF-e: ' },
      { key: 'ordem', label: 'Ordem de compra', type: 'text', defaultValue: '', required: false, y: 62, prefix: 'Ordem de compra: ' },
    ];
    for (const field of fields) {
      const attributes = fieldAttributes(field, field.prefix);
      const text = textBlock(root, '', { x: 8, y: field.y, width: 84, height: 7, size: 5, attributes });
      if (!field.required) text.setAttribute('data-folium-hide-empty', '');
    }
    const date = root.querySelector('[data-folium-field="data"]');
    const total = node(root, 'desc', fieldAttributes({ key: 'total', label: 'Total de volumes', type: 'number', required: true, defaultValue: '1' }));
    root.insertBefore(total, date);
  });
}

function artworkSvg(parent: Element, source: string, x: number, y: number, width: number, height: number, rotation = 0, flipH = false, flipV = false) {
  const parsed = parseSvg(source);
  const wrapper = node(parent, 'g');
  if (rotation || flipH || flipV) {
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    wrapper.setAttribute('transform', `translate(${centerX} ${centerY}) rotate(${rotation}) scale(${flipH ? -1 : 1} ${flipV ? -1 : 1}) translate(${-centerX} ${-centerY})`);
  }
  const artwork = parent.ownerDocument.importNode(parsed, true);
  artwork.setAttribute('viewBox', svgViewBox(parsed).join(' '));
  artwork.setAttribute('x', String(x));
  artwork.setAttribute('y', String(y));
  artwork.setAttribute('width', String(width));
  artwork.setAttribute('height', String(height));
  wrapper.appendChild(artwork);
  return wrapper;
}

function legacyDefault(field: TemplateField): string {
  return String(field.defaultValue ?? ((field.type === 'date' || field.isAutoDate) ? 'today' : ''));
}

function drawCode(element: Element, value: string) {
  element.replaceChildren();
  if (!value) return;
  const rawConfig = element.getAttribute('data-folium-code');
  if (!rawConfig) return;
  const [kind, format, x, y, width, height, displayValue] = rawConfig.split('|');
  const [boxX, boxY, boxWidth, boxHeight] = [x, y, width, height].map(Number);
  if (![boxX, boxY, boxWidth, boxHeight].every(Number.isFinite) || boxWidth <= 0 || boxHeight <= 0) return;
  const component = kind === 'qrcode'
    ? createElement(QRCodeSvg, { value })
    : createElement(BarcodeSvg, {
      value, format: format === 'EAN13' || format === 'GS1-128' ? format : 'CODE128',
      displayValue: displayValue !== 'false',
    });
  const markup = renderToStaticMarkup(component);
  const match = markup.match(/<svg(?:\s[^>]*)?>[\s\S]*?<\/svg>/);
  if (match) artworkSvg(element, match[0], boxX, boxY, boxWidth, boxHeight);
}

function legacyField(scope: Element, field: TemplateField, index: number, scopeWidth: number, positioned: boolean, defaultWeight: Parameters<typeof normalizeFontWeight>[1]) {
  const x = field.xMm ?? 2;
  const y = field.yMm ?? (positioned ? 2 : 2 + index * 9);
  const width = field.widthMm ?? Math.max(1, scopeWidth - 4);
  const height = field.heightMm ?? 8;
  const group = node(scope, 'g');
  if (field.showBorder) node(group, 'rect', { x, y, width, height, fill: 'none', stroke: '#000', 'stroke-width': 0.1323 });
  const value = legacyDefault(field);
  if (field.type === 'svg') {
    const source = field.svgContent || value;
    if (source) artworkSvg(group, applySvgAdjustments(source, {
      fill: field.svgFill, stroke: field.svgStroke, strokeWidth: field.svgStrokeWidth,
    }), x, y, width, height, field.svgRotation, field.svgFlipH, field.svgFlipV);
    return;
  }
  const date = field.type === 'date' || field.isAutoDate;
  const attrs = fieldAttributes({
    key: field.key, type: date ? 'date' : field.type === 'number' ? 'number' : 'text',
    label: field.label, required: field.required, defaultValue: value,
  }, field.showLabel || !positioned ? `${field.label.replace(/:$/, '')}: ` : '');
  if (field.locked) delete (attrs as Partial<typeof attrs>)['data-folium-field'];
  if (field.type === 'qrcode' || field.type === 'barcode') {
    const size = field.type === 'qrcode' && field.showLabel ? height * 0.7 : height;
    const code = node(group, 'g', {
      ...attrs,
      'data-folium-code': [field.type, field.barcodeFormat, x, y, width, size, field.barcodeDisplayValue].join('|'),
    });
    drawCode(code, value);
    if (size !== height) textBlock(group, field.label, { x: x + width / 2, y: y + height, width, height: height - size, size: height - size, align: 'middle' });
    return;
  }
  const size = (field.fontSizePt || 8.5) * 25.4 / 72;
  const align = field.textAlign === 'center' ? 'middle' : field.textAlign === 'right' ? 'end' : 'start';
  const textX = align === 'middle' ? x + width / 2 : align === 'end' ? x + width - 0.2 : x + 0.2;
  const textY = field.verticalAlign === 'bottom' ? y + height - 0.5 : field.verticalAlign === 'middle' ? y + (height + size * 0.7) / 2 : y + size + 0.2;
  const display = date && value ? formatDate(value === 'today' ? getTodayIso() : value, field.dateFormat, field.datePrefix) : value;
  const text = textBlock(group, attrs['data-folium-prefix'] + display, {
    x: textX, y: textY, width: Math.max(0.1, width - 0.4), height, size, align,
    weight: normalizeFontWeight(field.fontWeight, defaultWeight), autoFit: field.autoScaleFont === true, attributes: attrs,
  });
  if (date) {
    text.setAttribute('data-folium-format', field.dateFormat ?? 'DD/MM/YYYY');
    text.setAttribute('data-folium-date-prefix', field.datePrefix ?? '');
  }
  text.setAttribute('data-folium-copy-tokens', '');
}

export function convertLegacy(input: unknown): SvgModel {
  const definition = parseTemplateDefinition(input, { importName: 'Modelo legado' });
  const { widthMm, heightMm } = definition.dimensions;
  const { grid, fields, backgroundSvg, name } = definition;
  const model = { ...blankModel(widthMm, heightMm), name };
  return editSvg(model, (root) => {
    node(root, 'title').textContent = name;
    node(root, 'desc', { 'data-folium-legacy': '' }).textContent = JSON.stringify(definition);
    if (backgroundSvg) {
      const background = artworkSvg(root, applySvgAdjustments(backgroundSvg, {
        fill: definition.backgroundSvgFill, stroke: definition.backgroundSvgStroke, strokeWidth: definition.backgroundSvgStrokeWidth,
      }), 0, 0, widthMm, heightMm, definition.backgroundSvgRotation, definition.backgroundSvgFlipH, definition.backgroundSvgFlipV);
      background.setAttribute('opacity', String(definition.backgroundSvgOpacity ?? 0.9));
    }
    const scope = grid ? node(root, 'svg', {
      x: grid.marginLeftMm, y: grid.marginTopMm, width: grid.labelWidthMm, height: grid.labelHeightMm,
      viewBox: `0 0 ${grid.labelWidthMm} ${grid.labelHeightMm}`, 'data-folium-cell': '',
    }) : root;
    if (grid) root.setAttribute('data-folium-grid', JSON.stringify(grid));
    const positioned = fields.some((field) => typeof field.xMm === 'number' && typeof field.yMm === 'number');
    fields.forEach((field, index) => legacyField(scope, field, index, grid?.labelWidthMm ?? widthMm, positioned, definition.defaultFontWeight));
  });
}

function paintValues(scope: Element, values: Values, index = 1, total = 1) {
  for (const element of scope.querySelectorAll('[data-folium-field], [data-folium-copy-tokens]')) {
    const key = element.getAttribute('data-folium-field');
    const saved = element.getAttribute('data-folium-default') ?? '';
    let value = key && Object.prototype.hasOwnProperty.call(values, key) ? values[key] : saved;
    if (element.localName === 'desc') continue;
    if (element.hasAttribute('data-folium-code')) {
      drawCode(element, value);
      continue;
    }
    if (element.localName !== 'text') continue;
    if (element.getAttribute('data-folium-type') === 'date' && value) {
      const format = element.getAttribute('data-folium-format') as DateFormat | null;
      value = formatDate(value === 'today' ? getTodayIso() : value, format ?? undefined, element.getAttribute('data-folium-date-prefix') ?? '');
    }
    if (element.hasAttribute('data-folium-copy-tokens')) value = resolveCopyTokens(value, index, total, true);
    if (!value.trim() && element.hasAttribute('data-folium-hide-empty')) {
      element.replaceChildren();
      continue;
    }
    const label = element.getAttribute('data-folium-prefix') ?? '';
    const width = Number(element.getAttribute('data-folium-width')) || 60;
    const height = Number(element.getAttribute('data-folium-height')) || 8;
    const fontSize = Number(element.getAttribute('data-folium-size')) || Number(element.getAttribute('font-size')) || 4;
    setTextBlock(element, label + value, {
      width, height, fontSize, autoFit: element.getAttribute('data-folium-fit') === 'auto',
    });
  }
}

function separateIds(scope: Element, suffix: number) {
  const nodes = Array.from(scope.querySelectorAll('*'));
  const names = new Map<string, string>();
  for (const item of nodes) {
    const id = item.getAttribute('id');
    if (id) {
      const unique = `${id}-folium-${suffix}`;
      names.set(id, unique);
      item.setAttribute('id', unique);
    }
  }
  for (const item of nodes) {
    for (const attr of Array.from(item.attributes)) {
      const value = attr.value;
      const linked = attr.localName === 'href' && value.startsWith('#') ? names.get(value.slice(1)) : undefined;
      const painted = value.match(/^url\(\s*['"]?#([\w.:-]+)['"]?\s*\)$/i);
      if (linked) attr.value = `#${linked}`;
      else if (painted && names.has(painted[1])) attr.value = `url(#${names.get(painted[1])})`;
    }
  }
}

function checkPrintSize(markupLength: number, repetitions: number) {
  if (markupLength * repetitions > 48 * 1024 * 1024) {
    throw new Error('A tiragem é grande demais para preparar de uma vez. Reduza a quantidade ou o tamanho das imagens.');
  }
}

function renderPage(model: SvgModel, values: Values, copies?: number, start = 0, preceding = 0, total = copies ?? 1): string {
  const root = parseSvg(model.svg);
  const grid = gridFrom(root);
  const cell = grid && root.querySelector('[data-folium-cell]');
  if (!grid || !cell) {
    paintValues(root, values, preceding + 1, total);
    return serializeSvg(root);
  }
  const capacity = grid.rows * grid.cols;
  const number = copies ?? capacity;
  checkPrintSize(new XMLSerializer().serializeToString(cell).length, number);
  const template = cell.cloneNode(true) as Element;
  const cells = computeGridCells(grid, number, start).filter((entry) => entry.isActive);
  if (start > 0) cell.remove();
  for (const [index, { xMm, yMm }] of cells.entries()) {
    const useOriginal = index === 0 && start === 0;
    const element = useOriginal ? cell : template.cloneNode(true) as Element;
    if (!useOriginal) {
      element.removeAttribute('data-folium-cell');
      element.setAttribute('data-folium-repeat', '');
      separateIds(element, index + 1);
      root.appendChild(element);
    }
    element.setAttribute('x', String(xMm));
    element.setAttribute('y', String(yMm));
    paintValues(element, values, preceding + index + 1, copies === undefined ? capacity : total);
  }
  return serializeSvg(root);
}

export function composeSvg(model: SvgModel, values: Values = {}): string {
  return renderPage(model, values);
}

export function exportSvg(model: SvgModel): string {
  return composeSvg(model);
}

export function composeSheets(model: SvgModel, values: Values = {}, copies?: number, start = 0): string[] {
  const grid = modelGrid(model);
  const capacity = grid ? grid.rows * grid.cols : 1;
  const requested = copies ?? capacity;
  if (!Number.isSafeInteger(requested) || requested < 1 || requested > Math.max(1000, capacity)) {
    throw new Error('Informe uma quantidade válida de etiquetas.');
  }
  if (!Number.isSafeInteger(start) || start < 0 || start >= capacity) throw new Error('Posição inicial inválida.');
  checkPrintSize(model.svg.length + Object.values(values).join('').length, requested);
  const pages: string[] = [];
  let printed = 0;
  while (printed < requested) {
    const pageStart = printed ? 0 : start;
    const count = Math.min(requested - printed, capacity - pageStart);
    pages.push(renderPage(model, values, count, pageStart, printed, requested));
    printed += count;
  }
  return pages;
}

export function volumePages(model: SvgModel, values: Values, total: number, only?: number): string[] {
  if (!Number.isSafeInteger(total) || total < 1 || total > 999) throw new Error('Informe de 1 a 999 volumes.');
  if (only !== undefined && (!Number.isSafeInteger(only) || only < 1 || only > total)) {
    throw new Error('O número do volume deve estar entre 1 e o total original.');
  }
  const padded = (n: number) => String(n).padStart(2, '0');
  const indices = only === undefined ? Array.from({ length: total }, (_, index) => index + 1) : [only];
  checkPrintSize(model.svg.length + Object.values(values).join('').length, indices.length);
  return indices.map((index) => composeSvg(model, { ...values, total: String(total), volume: `${padded(index)}/${padded(total)}` }));
}
