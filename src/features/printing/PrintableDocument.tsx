import React from 'react';
import { CalibrationOffset, CropMarkSettings, Template, TemplateFormData } from '../../types/template';
import { generateCropMarksSvg } from '../../utils/cropMarksGenerator';
import { sanitizeSvg } from '../../utils/sanitizeSvg';

interface PrintableDocumentProps {
  template: Template;
  formData: TemplateFormData;
  offset: CalibrationOffset;
  cropMarks?: CropMarkSettings;
}

/**
 * Renderiza o documento físico (folha A4 com grade ou páginas térmicas sequenciais)
 * com marcas de corte opcionais, pronto para captura e despacho de impressão.
 */
export const PrintableDocument: React.FC<PrintableDocumentProps> = ({
  template,
  formData,
  offset,
  cropMarks,
}) => {
  const { widthMm, heightMm } = template.dimensions;
  const cropMarksHtml = cropMarks?.enabled
    ? sanitizeSvg(
        generateCropMarksSvg({
          widthMm,
          heightMm,
          grid: template.grid,
          settings: cropMarks,
        })
      )
    : '';

  const pageStyle: React.CSSProperties = {
    position: 'relative',
    width: `${widthMm}mm`,
    height: `${heightMm}mm`,
    overflow: 'hidden',
  };

  if (template.grid) {
    return (
      <div className="print-page" style={pageStyle}>
        {template.render({
          data: formData,
          offset,
          isPreview: false,
          hideSingleCopy: formData._hideSingleCopy !== false,
        })}
        {cropMarksHtml && (
          <div
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 50 }}
            dangerouslySetInnerHTML={{ __html: cropMarksHtml }}
          />
        )}
      </div>
    );
  }

  const copies = Math.max(1, Number(formData._thermalCopies ?? 1));
  return (
    <>
      {Array.from({ length: copies }, (_, i) => (
        <div key={`print-page-${i}`} className="print-page" style={pageStyle}>
          {template.render({
            data: formData,
            offset,
            isPreview: false,
            copyIndex: i + 1,
            copyTotal: copies,
            hideSingleCopy: formData._hideSingleCopy !== false,
          })}
          {cropMarksHtml && (
            <div
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 50 }}
              dangerouslySetInnerHTML={{ __html: cropMarksHtml }}
            />
          )}
        </div>
      ))}
    </>
  );
};
