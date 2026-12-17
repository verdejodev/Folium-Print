import { CustomTemplateDefinition, TemplateField, TemplateGrid } from '../types/template';
import { sanitizeSvg } from './sanitizeSvg';

type RecordValue = Record<string, unknown>;
type Validator = (value: unknown) => boolean;

const isRecord = (value: unknown): value is RecordValue =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isBoolean: Validator = (value) => typeof value === 'boolean';
const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isPositive = (value: unknown): value is number => isFiniteNumber(value) && value > 0;
const isNonnegative: Validator = (value) => isFiniteNumber(value) && value >= 0;
const isCount = (value: unknown): value is number => isFiniteNumber(value) && Number.isSafeInteger(value) && value > 0;
const oneOf = (...values: (string | number)[]): Validator => (value) =>
  (typeof value === 'string' || typeof value === 'number') && values.includes(value);

const orientation = oneOf('portrait', 'landscape');
const fieldType = oneOf('text', 'number', 'date', 'barcode', 'qrcode', 'svg', 'textarea');
const fontWeight = oneOf('normal', 'bold', 'extra-bold', 'bolder');
const rotation = oneOf(0, 90, 180, 270);
const reservedKeys = new Set([
  '__proto__', 'constructor', 'prototype',
  '_gridCopies', '_gridStartPosition', '_thermalCopies', '_previewCopyIndex', '_hideSingleCopy',
]);

function optionalProperties(source: RecordValue, rules: Record<string, Validator>, label: string) {
  const result: RecordValue = {};
  for (const [key, validate] of Object.entries(rules)) {
    const value = source[key];
    if (value === undefined) continue;
    if (!validate(value)) throw new Error(`${label}: propriedade ${key} inválida.`);
    result[key] = value;
  }
  return result;
}

const fieldProperties = {
  defaultValue: (value: unknown) => isString(value) || isFiniteNumber(value),
  placeholder: isString,
  barcodeFormat: oneOf('CODE128', 'EAN13', 'GS1-128'),
  barcodeDisplayValue: isBoolean,
  helperText: isString,
  min: isFiniteNumber,
  max: isFiniteNumber,
  step: isPositive,
  xMm: isFiniteNumber,
  yMm: isFiniteNumber,
  widthMm: isPositive,
  heightMm: isPositive,
  fontSizePt: isPositive,
  fontWeight,
  textAlign: oneOf('left', 'center', 'right'),
  verticalAlign: oneOf('top', 'middle', 'bottom'),
  showBorder: isBoolean,
  showLabel: isBoolean,
  svgContent: isString,
  svgFill: isString,
  svgStroke: isString,
  svgStrokeWidth: isNonnegative,
  svgRotation: rotation,
  svgFlipH: isBoolean,
  svgFlipV: isBoolean,
  dateFormat: oneOf('DD/MM/YYYY', 'DD/MM/AA', 'DD/MM', 'YYYY-MM-DD', 'extended'),
  datePrefix: isString,
  isAutoDate: isBoolean,
  locked: isBoolean,
  autoScaleFont: isBoolean,
};

function parseFields(value: unknown, importing: boolean): TemplateField[] {
  if (!Array.isArray(value)) throw new Error('O modelo deve conter uma lista de campos válida.');
  const keys = new Set<string>();
  return value.map((field: unknown, index) => {
    const label = `Campo ${index + 1}`;
    if (!isRecord(field) || !isString(field.key) || !field.key.trim() || keys.has(field.key) ||
        reservedKeys.has(field.key) || !isString(field.label) || !isBoolean(field.required) ||
        !fieldType(field.type)) {
      throw new Error(`${label}: chave, rótulo, tipo ou obrigatoriedade inválidos.`);
    }
    keys.add(field.key);
    const parsed = {
      key: field.key, label: field.label, type: field.type, required: field.required,
      ...optionalProperties(field, fieldProperties, label),
    } as TemplateField;
    if (importing) {
      if (parsed.svgContent) parsed.svgContent = sanitizeImportedSvg(parsed.svgContent, label);
      if (parsed.type === 'svg' && typeof parsed.defaultValue === 'string' && parsed.defaultValue) {
        parsed.defaultValue = sanitizeImportedSvg(parsed.defaultValue, label);
      }
    }
    return parsed;
  });
}

function sanitizeImportedSvg(svg: string, label: string): string {
  const sanitized = sanitizeSvg(svg);
  if (!sanitized) throw new Error(`${label}: SVG inválido.`);
  return sanitized;
}

function parseGrid(value: unknown, width: number, height: number, importing: boolean): TemplateGrid {
  if (!isRecord(value) || !isCount(value.rows) || !isCount(value.cols) || value.rows * value.cols > 10000 ||
      !isPositive(value.labelWidthMm) || !isPositive(value.labelHeightMm) ||
      !isNonnegative(value.marginTopMm) || !isNonnegative(value.marginLeftMm) ||
      !isNonnegative(value.gapX) || !isNonnegative(value.gapY)) {
    throw new Error('Grade inválida. Verifique linhas, colunas, margens, espaçamentos e tamanho das etiquetas.');
  }
  const grid = {
    rows: value.rows, cols: value.cols,
    labelWidthMm: value.labelWidthMm, labelHeightMm: value.labelHeightMm,
    marginTopMm: value.marginTopMm, marginLeftMm: value.marginLeftMm,
    gapX: value.gapX, gapY: value.gapY,
    ...optionalProperties(value, { marginRightMm: isNonnegative, marginBottomMm: isNonnegative }, 'Grade'),
  } as TemplateGrid;
  const usedWidth = grid.marginLeftMm + grid.cols * grid.labelWidthMm + (grid.cols - 1) * grid.gapX + (grid.marginRightMm ?? 0);
  const usedHeight = grid.marginTopMm + grid.rows * grid.labelHeightMm + (grid.rows - 1) * grid.gapY + (grid.marginBottomMm ?? 0);
  if (importing && (usedWidth - width > 1e-7 || usedHeight - height > 1e-7)) {
    throw new Error('A grade de etiquetas ultrapassa as dimensões da folha.');
  }
  return grid;
}

/** Valida dados externos antes de o catálogo tentar usá-los ou regravá-los. */
export function parseTemplateDefinition(
  value: unknown,
  { importName }: { importName?: string } = {}
): CustomTemplateDefinition {
  const importing = importName !== undefined;
  if (!isRecord(value)) throw new Error('O arquivo não contém uma estrutura JSON de modelo válida.');
  const { dimensions, category } = value;
  if (!isRecord(dimensions) || !isPositive(dimensions.widthMm) || !isPositive(dimensions.heightMm) ||
      !(orientation(dimensions.orientation) || (importing && dimensions.orientation === undefined))) {
    throw new Error('Dimensões inválidas. Largura e altura devem ser positivas e finitas, com orientação válida.');
  }
  if (category !== 'thermal' && category !== 'a4-sheet' && category !== 'document') {
    throw new Error('Categoria de modelo inválida.');
  }
  if (importing && ((category === 'a4-sheet' && value.grid === undefined) || (category === 'thermal' && value.grid !== undefined))) {
    throw new Error('Grade incompatível com a categoria do modelo.');
  }
  const name = value.name ?? importName;
  const description = value.description ?? (importing ? 'Modelo importado de arquivo' : undefined);
  const id = importing ? '' : value.id;
  if (!isString(id) || (!importing && !id.trim()) || !isString(name) || !isString(description)) {
    throw new Error('Identificação, nome ou descrição de modelo inválidos.');
  }

  const parsed = {
    id, name, description, category,
    dimensions: {
      widthMm: dimensions.widthMm,
      heightMm: dimensions.heightMm,
      orientation: dimensions.orientation ?? (dimensions.widthMm >= dimensions.heightMm ? 'landscape' : 'portrait'),
    },
    ...(value.grid === undefined ? {} : { grid: parseGrid(value.grid, dimensions.widthMm, dimensions.heightMm, importing) }),
    fields: parseFields(value.fields, importing),
    ...optionalProperties(value, {
      defaultFontWeight: fontWeight,
      defaultThermalCopies: (n) => isFiniteNumber(n) && Number.isInteger(n) && n >= 1 && n <= 999,
      backgroundSvg: isString,
      backgroundSvgFill: isString,
      backgroundSvgStroke: isString,
      backgroundSvgStrokeWidth: isNonnegative,
      backgroundSvgRotation: rotation,
      backgroundSvgFlipH: isBoolean,
      backgroundSvgFlipV: isBoolean,
      backgroundSvgOpacity: (opacity) => isFiniteNumber(opacity) && opacity >= 0 && opacity <= 1,
    }, 'Modelo'),
    isCustom: true,
  } as CustomTemplateDefinition;

  if (importing && parsed.backgroundSvg) parsed.backgroundSvg = sanitizeImportedSvg(parsed.backgroundSvg, 'Fundo');
  return parsed;
}
