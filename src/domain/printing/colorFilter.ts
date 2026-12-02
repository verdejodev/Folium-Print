import { ColorAdjustments } from '../../types/template';

/**
 * Constrói a string CSS `filter` a partir dos ajustes de cor do painel gráfico.
 */
export function buildColorFilterCss(colorAdjustments: ColorAdjustments): string {
  const filters: string[] = [];

  if (colorAdjustments.brightness !== 0) {
    filters.push(`brightness(${100 + colorAdjustments.brightness}%)`);
  }
  if (colorAdjustments.contrast !== 0) {
    filters.push(`contrast(${100 + colorAdjustments.contrast}%)`);
  }
  if (colorAdjustments.saturation !== 0) {
    filters.push(`saturate(${100 + colorAdjustments.saturation}%)`);
  }
  if (colorAdjustments.mode === 'cmyk-simulated') {
    filters.push('contrast(94%) saturate(85%) sepia(4%)');
  }

  return filters.length > 0 ? filters.join(' ') : 'none';
}
