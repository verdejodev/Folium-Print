import { Template, CalibrationOffset, ColorAdjustments } from '../types/template';
import { escapeHtml } from './htmlEscape';
import { buildColorFilterCss } from '../domain/printing/colorFilter';

export interface PrintOptions {
  template: Pick<Template, 'name'> & { dimensions: Pick<Template['dimensions'], 'widthMm' | 'heightMm'> };
  htmlContent: string;
  offset?: CalibrationOffset;
  colorAdjustments?: ColorAdjustments;
  waitForImages?: boolean;
}

export const executePixelPerfectPrint = ({
  template,
  htmlContent,
  colorAdjustments,
  waitForImages = false,
}: PrintOptions): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    try {
      const iframeId = 'folium-print-hidden-iframe';
      const existing = document.getElementById(iframeId);
      if (existing) {
        existing.remove();
      }

      const iframe = document.createElement('iframe');
      iframe.id = iframeId;
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0px';
      iframe.style.height = '0px';
      iframe.style.border = 'none';
      iframe.style.visibility = 'hidden';
      iframe.style.zIndex = '-9999';

      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document;
      if (!doc) {
        iframe.remove();
        throw new Error('Falha ao instanciar contexto de impressão isolado.');
      }

      const styleSheets = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
        .map((node) => node.outerHTML)
        .join('\n');

      const widthMm = template.dimensions.widthMm;
      const heightMm = template.dimensions.heightMm;
      const filterCss = colorAdjustments ? buildColorFilterCss(colorAdjustments) : 'none';

      doc.open();
      doc.write(`
        <!DOCTYPE html>
        <html lang="pt-BR">
          <head>
            <meta charset="utf-8">
            <title>Folium Print - ${escapeHtml(template.name)}</title>
            ${styleSheets}
            <style>
              @page {
                size: ${widthMm}mm ${heightMm}mm;
                margin: 0 !important;
              }
              @media print {
                html, body {
                  width: ${widthMm}mm !important;
                  margin: 0 !important;
                  padding: 0 !important;
                  background-color: #ffffff !important;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
                .print-page {
                  width: ${widthMm}mm !important;
                  height: ${heightMm}mm !important;
                  page-break-after: always !important;
                  break-after: page !important;
                  overflow: hidden !important;
                  position: relative !important;
                }
                .print-page:last-child {
                  page-break-after: avoid !important;
                  break-after: avoid !important;
                }
                .no-print {
                  display: none !important;
                }
              }
              html, body {
                margin: 0;
                padding: 0;
                width: ${widthMm}mm;
                box-sizing: border-box;
                background-color: #ffffff;
                font-family: 'Geist Sans', system-ui, -apple-system, sans-serif;
              }
              .print-page {
                width: ${widthMm}mm;
                height: ${heightMm}mm;
                box-sizing: border-box;
                position: relative;
                overflow: hidden;
              }
              * {
                box-sizing: border-box;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              ${filterCss !== 'none' ? `.print-page > * { filter: ${filterCss}; }` : ''}
            </style>
          </head>
          <body>
            <div id="print-root" style="width:${widthMm}mm;">
              ${htmlContent}
            </div>
          </body>
        </html>
      `);
      doc.close();

      const waitFonts = doc.fonts?.ready.catch(() => undefined) ?? Promise.resolve();
      const waitImages = waitForImages ? Array.from(doc.images, (image) => image.decode()) : [];
      Promise.all([waitFonts, ...waitImages])
        .then(() => {
          requestAnimationFrame(() => {
            setTimeout(() => {
              try {
                iframe.contentWindow?.focus();
                iframe.contentWindow?.print();
                setTimeout(() => iframe.remove(), 500);
                resolve(true);
              } catch (e) {
                iframe.remove();
                reject(e);
              }
            }, 80);
          });
        }, (error: unknown) => {
          iframe.remove();
          reject(error);
        });
    } catch (error) {
      console.error('Print execution failure:', error);
      reject(error);
    }
  });
};
