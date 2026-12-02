import { renderToStaticMarkup } from 'react-dom/server';
import regular from '@fontsource/geist-sans/files/geist-sans-latin-400-normal.woff2?inline';
import bold from '@fontsource/geist-sans/files/geist-sans-latin-700-normal.woff2?inline';
import extraBold from '@fontsource/geist-sans/files/geist-sans-latin-800-normal.woff2?inline';
import { CustomTemplateDefinition, Template } from '../../types/template';
import { getDefaultFormData } from '../../templates';
import { createDynamicRenderer } from '../../utils/dynamicRenderer';
import { escapeHtml } from '../../utils/htmlEscape';
import { PrintableDocument } from './PrintableDocument';
import { RequirePrintableArtwork } from './printableArtwork';
import styles from './standalonePrint.css?inline';

const fontStyles = [[400, regular], [700, bold], [800, extraBold]].map(([weight, source]) =>
  `@font-face { font-family: 'Geist Sans'; font-style: normal; font-weight: ${weight}; src: url(${source}) format('woff2'); }`
).join('\n');

export function generatePrintableHtml(source: CustomTemplateDefinition | Template): string {
  const template = 'render' in source ? source : { ...source, render: createDynamicRenderer(source) };
  const { widthMm, heightMm } = template.dimensions;
  if (!Number.isFinite(widthMm) || !Number.isFinite(heightMm) || widthMm <= 0 || heightMm <= 0) {
    throw new Error('Dimensões inválidas para exportação.');
  }

  const content = renderToStaticMarkup(
    <RequirePrintableArtwork.Provider value={true}>
      <PrintableDocument template={template} formData={getDefaultFormData(template)} offset={{ offsetX: 0, offsetY: 0 }} />
    </RequirePrintableArtwork.Provider>
  );

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:">
  <title>${escapeHtml(template.name)} - Folium Print</title>
  <style>
    ${fontStyles}
    @page { size: ${widthMm}mm ${heightMm}mm; margin: 0; }
    html { line-height: 1.5; }
    body { width: ${widthMm}mm; margin: 0; background: #fff; font-family: 'Geist Sans', system-ui, sans-serif; }
    *, *::before, *::after { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    @media print {
      .print-page { break-after: page; }
      .print-page:last-child { break-after: avoid; }
    }
    ${styles}
  </style>
</head>
<body class="wrap-print">
${content}
</body>
</html>`;
}
