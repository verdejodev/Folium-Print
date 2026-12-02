import { sanitizeSvg } from './sanitizeSvg';

export interface SvgAdjustmentOptions {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  rotation?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
  opacity?: number;
}

const SAFE_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|none|currentColor|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/;

function toSafeSvgColor(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : undefined;
}

/**
 * Paleta de cores recomendadas para uso em carimbos, etiquetas térmicas e logotipos.
 */
export const SVG_PRESET_COLORS = [
  { label: 'Preto', value: '#000000' },
  { label: 'Branco', value: '#ffffff' },
  { label: 'Cinza Escuro', value: '#3f3f46' },
  { label: 'Cinza Médio', value: '#71717a' },
  { label: 'Azul Folium', value: '#3a86ff' },
  { label: 'Laranja Alerta', value: '#fb5607' },
  { label: 'Vermelho Perigo', value: '#ff006e' },
  { label: 'Transparente', value: 'none' },
];

/**
 * Aplica ajustes de cor (fill/stroke) e espessura diretamente na marcação SVG via DOM.
 */
export function applySvgAdjustments(svgRaw: string, options: SvgAdjustmentOptions = {}): string {
  if (!svgRaw || typeof svgRaw !== 'string') return '<svg></svg>';

  const clean = sanitizeSvg(svgRaw);
  if (!clean) return '<svg></svg>';

  const fill = toSafeSvgColor(options.fill);
  const stroke = toSafeSvgColor(options.stroke);
  const strokeWidth =
    typeof options.strokeWidth === 'number' && Number.isFinite(options.strokeWidth) && options.strokeWidth >= 0
      ? options.strokeWidth
      : undefined;
  const opacity =
    typeof options.opacity === 'number' && Number.isFinite(options.opacity) && options.opacity >= 0 && options.opacity <= 1
      ? options.opacity
      : undefined;

  if (!fill && !stroke && strokeWidth === undefined && opacity === undefined) {
    return clean;
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(clean, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl) return clean;

    const elements = svgEl.querySelectorAll('*');
    elements.forEach((el) => {
      if (fill) {
        const currentFill = el.getAttribute('fill');
        if (currentFill && currentFill !== 'none') {
          el.setAttribute('fill', fill);
        }
      }
      if (stroke) {
        const currentStroke = el.getAttribute('stroke');
        if (currentStroke && currentStroke !== 'none') {
          el.setAttribute('stroke', stroke);
        }
      }
      if (strokeWidth !== undefined && el.hasAttribute('stroke-width')) {
        el.setAttribute('stroke-width', String(strokeWidth));
      }
    });

    const hasGroupAttrs =
      (fill && fill !== 'none') ||
      (stroke && stroke !== 'none') ||
      (strokeWidth !== undefined && strokeWidth > 0) ||
      opacity !== undefined;

    if (hasGroupAttrs) {
      const group = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
      if (fill && fill !== 'none') group.setAttribute('fill', fill);
      if (stroke && stroke !== 'none') group.setAttribute('stroke', stroke);
      if (strokeWidth !== undefined && strokeWidth > 0) group.setAttribute('stroke-width', String(strokeWidth));
      if (opacity !== undefined) group.setAttribute('opacity', String(opacity));

      while (svgEl.firstChild) {
        group.appendChild(svgEl.firstChild);
      }
      svgEl.appendChild(group);
    }

    const serialized = new XMLSerializer().serializeToString(svgEl);
    return sanitizeSvg(serialized);
  } catch (err) {
    console.warn('Erro ao aplicar ajustes ao SVG:', err);
    return clean;
  }
}

/**
 * Gera a string de estilo CSS transform para rotação e espelhamento de SVGs com aceleração de GPU.
 */
export function getSvgTransformStyle(options: {
  rotation?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
}): React.CSSProperties {
  const { rotation = 0, flipH = false, flipV = false } = options;

  const transforms: string[] = [];

  if (rotation) {
    transforms.push(`rotate(${rotation}deg)`);
  }
  if (flipH) {
    transforms.push('scaleX(-1)');
  }
  if (flipV) {
    transforms.push('scaleY(-1)');
  }

  if (transforms.length === 0) {
    return {};
  }

  return {
    transform: transforms.join(' '),
    transformOrigin: 'center center',
    transition: 'transform var(--duration-snappy) var(--ease-out)',
  };
}
