import { executePixelPerfectPrint } from '../../utils/printService';
import type { SvgModel } from './svg';

export function formatVolume(number: number, total: number) {
  return `${String(number).padStart(2, '0')}/${String(total).padStart(2, '0')}`;
}

export function svgImage(svg: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function printSvgPages(model: SvgModel, pages: string[]) {
  const htmlContent = pages.map((page) =>
    `<div class="print-page"><img alt="" style="display:block;width:100%;height:100%" src="${svgImage(page)}"></div>`
  ).join('');
  return executePixelPerfectPrint({ template: { name: model.name, dimensions: model }, htmlContent, waitForImages: true });
}
