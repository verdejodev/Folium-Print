import {
  CustomTemplateDefinition,
  FieldType,
  Template,
  TemplateCategory,
  TemplateField,
} from '../../types/template';

/**
 * Gera um identificador único seguro com `crypto.randomUUID()` (fallback com timestamp + entropia).
 */
export function createSafeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Duplica a definição de um modelo removendo o renderer de UI e atribuindo um novo ID único.
 */
export function duplicateTemplateDefinition(
  source: CustomTemplateDefinition | Template
): CustomTemplateDefinition {
  return {
    id: createSafeId('custom'),
    name: `${source.name} (Cópia)`,
    category: source.category,
    description: source.description,
    dimensions: { ...source.dimensions },
    grid: source.grid ? { ...source.grid } : undefined,
    backgroundSvg: source.backgroundSvg,
    backgroundSvgFill: source.backgroundSvgFill,
    backgroundSvgStroke: source.backgroundSvgStroke,
    backgroundSvgStrokeWidth: source.backgroundSvgStrokeWidth,
    backgroundSvgRotation: source.backgroundSvgRotation,
    backgroundSvgFlipH: source.backgroundSvgFlipH,
    backgroundSvgFlipV: source.backgroundSvgFlipV,
    backgroundSvgOpacity: source.backgroundSvgOpacity,
    defaultFontWeight: source.defaultFontWeight,
    defaultThermalCopies: source.defaultThermalCopies,
    fields: source.fields ? JSON.parse(JSON.stringify(source.fields)) : [],
    isCustom: true,
  };
}

/**
 * Cria um novo modelo em branco com dimensões físicas padrão conforme a categoria.
 */
export function createBlankTemplateDefinition(
  category: TemplateCategory = 'thermal',
  name?: string
): CustomTemplateDefinition {
  const isThermal = category === 'thermal';
  const isSheet = category === 'a4-sheet';

  return {
    id: createSafeId('custom'),
    name: name || (isThermal ? 'Nova Etiqueta Térmica' : isSheet ? 'Nova Folha A4' : 'Novo Documento'),
    category,
    description: isThermal
      ? 'Modelo térmico personalizado em milímetros'
      : isSheet
      ? 'Folha A4 matricial em grade'
      : 'Documento vetorial A4',
    dimensions: isThermal
      ? { widthMm: 100, heightMm: 50, orientation: 'landscape' }
      : { widthMm: 210, heightMm: 297, orientation: 'portrait' },
    grid: isSheet
      ? {
          rows: 5,
          cols: 2,
          marginTopMm: 12,
          marginLeftMm: 8,
          gapX: 4,
          gapY: 2,
          labelWidthMm: 95,
          labelHeightMm: 54,
        }
      : undefined,
    fields: [
      {
        key: createSafeId('titulo'),
        label: 'Título da Etiqueta',
        type: 'text',
        required: true,
        defaultValue: 'Folium Studio',
        xMm: 6,
        yMm: 6,
        widthMm: isThermal ? 88 : 80,
        heightMm: 10,
        fontSizePt: 14,
        fontWeight: 'bold',
        textAlign: 'left',
      },
      {
        key: createSafeId('subtitulo'),
        label: 'Descrição',
        type: 'text',
        required: false,
        defaultValue: 'Duplo clique para editar ou arraste os elementos',
        xMm: 6,
        yMm: 18,
        widthMm: isThermal ? 88 : 80,
        heightMm: 8,
        fontSizePt: 9,
        fontWeight: 'normal',
        textAlign: 'left',
      },
    ],
    isCustom: true,
  };
}

const DEFAULT_SVG_STAR =
  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/></svg>';

/**
 * Cria um novo campo com geometria e valores padrão seguros para o modelo atual.
 */
export function createDefaultField(
  type: FieldType,
  template: Pick<CustomTemplateDefinition, 'dimensions' | 'grid'>
): TemplateField {
  const newKey = createSafeId('campo');
  const maxW = template.grid ? template.grid.labelWidthMm : template.dimensions.widthMm;
  const maxH = template.grid ? template.grid.labelHeightMm : template.dimensions.heightMm;

  const baseX = Math.max(2, Math.round(maxW * 0.1));
  const baseY = Math.max(2, Math.round(maxH * 0.2));

  const baseField: TemplateField = {
    key: newKey,
    label:
      type === 'barcode'
        ? 'Código de Barras'
        : type === 'qrcode'
        ? 'QR Code'
        : type === 'date'
        ? 'Data'
        : type === 'svg'
        ? 'Ícone Vetorial'
        : 'Novo Texto',
    type,
    required: false,
    defaultValue:
      type === 'barcode'
        ? '123456789012'
        : type === 'qrcode'
        ? 'https://folium.app'
        : type === 'date'
        ? 'today'
        : type === 'svg'
        ? ''
        : 'Novo elemento',
    xMm: baseX,
    yMm: baseY,
    widthMm:
      type === 'qrcode'
        ? 22
        : type === 'barcode'
        ? 45
        : type === 'svg'
        ? 18
        : Math.min(50, maxW - 4),
    heightMm:
      type === 'qrcode'
        ? 22
        : type === 'barcode'
        ? 16
        : type === 'svg'
        ? 18
        : 8,
    fontSizePt: 10,
    fontWeight: 'normal',
    textAlign: 'left',
  };

  if (type === 'barcode') {
    baseField.barcodeFormat = 'CODE128';
  }
  if (type === 'date') {
    baseField.dateFormat = 'DD/MM/YYYY';
    baseField.isAutoDate = true;
  }
  if (type === 'svg') {
    baseField.svgContent = DEFAULT_SVG_STAR;
  }

  return baseField;
}

/**
 * Duplica um campo deslocando-o +4mm nos eixos X e Y dentro da área útil.
 */
export function duplicateField(
  sourceField: TemplateField,
  template: Pick<CustomTemplateDefinition, 'dimensions' | 'grid'>
): TemplateField {
  const newKey = createSafeId('campo');
  const maxW = template.grid ? template.grid.labelWidthMm : template.dimensions.widthMm;
  const maxH = template.grid ? template.grid.labelHeightMm : template.dimensions.heightMm;

  return {
    ...JSON.parse(JSON.stringify(sourceField)),
    key: newKey,
    label: `${sourceField.label} (Cópia)`,
    xMm: Math.min(maxW - (sourceField.widthMm ?? 20), (sourceField.xMm ?? 0) + 4),
    yMm: Math.min(maxH - (sourceField.heightMm ?? 8), (sourceField.yMm ?? 0) + 4),
    locked: false,
  };
}
