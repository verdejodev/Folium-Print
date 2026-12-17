import React, { useContext, useMemo } from 'react';
import { CustomTemplateDefinition, TemplateField, TemplateRenderProps } from '../../types/template';
import { BarcodeSvg, QRCodeSvg } from '../../components/CodeRenderer';
import { resolveCopyTokens } from '../../utils/paginationTokens';
import { formatDate, getTodayFormatted } from '../../utils/dateUtils';
import { applySvgAdjustments, getSvgTransformStyle } from '../../utils/svgTransform';
import { normalizeFontWeight } from '../../utils/fontUtils';
import { MM_TO_PX } from '../../utils/units';
import { RequirePrintableArtwork } from '../printing/printableArtwork';
import { sanitizeSvg } from '../../utils/sanitizeSvg';
import { computeGridCells } from '../../domain/template/gridLayout';

interface TemplateRendererProps extends TemplateRenderProps {
  template: CustomTemplateDefinition;
}

const FieldSvgView: React.FC<{ field: TemplateField; fallbackVal: string }> = React.memo(
  ({ field, fallbackVal }) => {
    const strict = useContext(RequirePrintableArtwork);
    const source = field.svgContent || fallbackVal;
    if (strict && !sanitizeSvg(source)) {
      throw new Error(`SVG inválido ou vazio no campo "${field.label}".`);
    }
    const svgHtml = useMemo(
      () =>
        applySvgAdjustments(field.svgContent || fallbackVal || '<svg></svg>', {
          fill: field.svgFill,
          stroke: field.svgStroke,
          strokeWidth: field.svgStrokeWidth,
        }),
      [field.svgContent, fallbackVal, field.svgFill, field.svgStroke, field.svgStrokeWidth]
    );

    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          ...getSvgTransformStyle({
            rotation: field.svgRotation,
            flipH: field.svgFlipH,
            flipV: field.svgFlipV,
          }),
        }}
        dangerouslySetInnerHTML={{ __html: svgHtml }}
      />
    );
  }
);

function LabeledQrCode({ field, value, widthPx, heightPx }: {
  field: TemplateField;
  value: string;
  widthPx: number;
  heightPx: number;
}) {
  const fontSize = field.fontSizePt || 8.5;
  const captionHeight = Math.min(heightPx / 2, fontSize * (96 / 72) * 1.25);
  return (
    <div style={{ display: 'flex', alignItems: 'center', flexDirection: 'column', width: '100%' }}>
      <QRCodeSvg value={value} size={Math.min(widthPx, heightPx - captionHeight)} />
      <span style={{
        alignSelf: 'stretch',
        fontSize: `${fontSize}pt`,
        lineHeight: `${captionHeight}px`,
        height: `${captionHeight}px`,
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
        textAlign: field.textAlign || 'center',
      }}>{field.label}</span>
    </div>
  );
}

export const TemplateRenderer: React.FC<TemplateRendererProps> = ({
  template,
  data,
  offset = { offsetX: 0, offsetY: 0 },
  isPreview = false,
  copyIndex: propCopyIndex,
  copyTotal: propCopyTotal,
  hideSingleCopy: propHideSingleCopy,
}) => {
  const strict = useContext(RequirePrintableArtwork);
  if (strict && template.backgroundSvg && !sanitizeSvg(template.backgroundSvg)) {
    throw new Error('SVG de fundo inválido.');
  }
  const { widthMm, heightMm } = template.dimensions;
  const shouldHideSingle = propHideSingleCopy ?? (data._hideSingleCopy !== false);

  const backgroundSvgHtml = useMemo(() => {
    if (!template.backgroundSvg) return '';
    return applySvgAdjustments(template.backgroundSvg, {
      fill: template.backgroundSvgFill,
      stroke: template.backgroundSvgStroke,
      strokeWidth: template.backgroundSvgStrokeWidth,
    });
  }, [
    template.backgroundSvg,
    template.backgroundSvgFill,
    template.backgroundSvgStroke,
    template.backgroundSvgStrokeWidth,
  ]);

  const renderFields = (
    scopeWidth: number,
    activeCopyIndex: number = 1,
    activeCopyTotal: number = 1
  ) => {
    const hasPositionedFields = template.fields.some(
      (f) => typeof f.xMm === 'number' && typeof f.yMm === 'number'
    );

    if (hasPositionedFields) {
      return template.fields.map((field) => {
        const x = field.xMm ?? 2;
        const y = field.yMm ?? 2;
        const w = field.widthMm ?? scopeWidth - 4;
        const h = field.heightMm ?? 8;
        const rawVal = field.locked
          ? (field.defaultValue ?? '')
          : (data[field.key] !== undefined ? data[field.key] : (field.defaultValue ?? ''));
        const isCodeOrSvg = field.type === 'svg' || field.type === 'qrcode' || field.type === 'barcode';

        let resolvedVal = rawVal;
        if (field.type === 'date' || field.isAutoDate) {
          if (!rawVal && (field.isAutoDate || field.defaultValue === 'today')) {
            resolvedVal = getTodayFormatted(field.dateFormat, field.datePrefix);
          } else if (rawVal) {
            resolvedVal = formatDate(String(rawVal), field.dateFormat, field.datePrefix);
          }
        }

        const val = isCodeOrSvg
          ? rawVal
          : resolveCopyTokens(String(resolvedVal ?? ''), activeCopyIndex, activeCopyTotal, shouldHideSingle);

        const isOmittedBySingleCopy =
          !isCodeOrSvg &&
          !val &&
          shouldHideSingle &&
          activeCopyTotal <= 1 &&
          /\{(?:copia|cópia|volume|total|volumes)\}/i.test(String(rawVal ?? ''));

        if (isOmittedBySingleCopy) {
          return null;
        }

        const vAlign = field.verticalAlign || 'top';
        const justifyContent =
          vAlign === 'bottom' ? 'flex-end' : vAlign === 'middle' ? 'center' : 'flex-start';

        return (
          <div
            key={field.key}
            style={{
              position: 'absolute',
              left: `${x}mm`,
              top: `${y}mm`,
              width: `${w}mm`,
              height: `${h}mm`,
              boxSizing: 'border-box',
              overflow: 'hidden',
              textAlign: field.textAlign || 'left',
              fontSize: `${field.fontSizePt || 8.5}pt`,
              fontWeight: normalizeFontWeight(field.fontWeight, template.defaultFontWeight),
              display: 'flex',
              flexDirection: 'column',
              justifyContent,
              border: field.showBorder ? '0.5px solid #000000' : 'none',
              padding: field.showBorder ? '0.5mm' : '0.2mm',
            }}
          >
            {field.type === 'svg' ? (
              <FieldSvgView field={field} fallbackVal={String(val || '')} />
            ) : field.type === 'qrcode' && field.showLabel ? (
              <LabeledQrCode field={field} value={String(val || (isPreview && !strict ? '00000' : ''))}
                widthPx={Math.max(1, w - 1) * MM_TO_PX} heightPx={Math.max(1, h - 1) * MM_TO_PX} />
            ) : field.type === 'qrcode' ? (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                <QRCodeSvg value={String(val || (isPreview && !strict ? '00000' : ''))} size={Math.min(w, h) * MM_TO_PX} />
              </div>
            ) : field.type === 'barcode' ? (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                <BarcodeSvg
                  value={String(val || (isPreview && !strict ? '000000' : ''))}
                  format={field.barcodeFormat || 'CODE128'}
                  height={Math.max(12, h * 3.2)}
                  width={w > 40 ? 1.6 : 1.1}
                  displayValue={field.barcodeDisplayValue !== false}
                  fontSize={Math.round((field.fontSizePt || 8) * (96 / 72))}
                />
              </div>
            ) : (
              <div
                style={{ width: '100%', color: '#000000', overflowWrap: 'break-word', whiteSpace: 'pre-wrap', lineHeight: '1.25', wordBreak: 'break-word' }}
              >
                {field.showLabel && (
                  <span style={{ marginRight: '0.25rem', opacity: !val && isPreview ? 0.4 : 1 }}>
                    {field.label.endsWith(':') ? field.label : `${field.label}:`}
                  </span>
                )}
                {val ? (
                  <span style={{ overflowWrap: 'break-word' }}>{String(val)}</span>
                ) : isPreview ? (
                  <span style={{ overflowWrap: 'break-word', opacity: 0.3, fontStyle: 'italic', fontWeight: 400 }}>
                    {field.placeholder || field.defaultValue || '—'}
                  </span>
                ) : null}
              </div>
            )}
          </div>
        );
      });
    }

    return (
      <div style={{ padding: '0.5rem', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        {template.fields.map((field) => {
          const rawVal = data[field.key] !== undefined ? data[field.key] : (field.defaultValue ?? '');
          const isCode = field.type === 'barcode' || field.type === 'qrcode';
          let resolvedVal = rawVal;
          if (field.type === 'date' || field.isAutoDate) {
            if (!rawVal && (field.isAutoDate || field.defaultValue === 'today')) {
              resolvedVal = getTodayFormatted(field.dateFormat, field.datePrefix);
            } else if (rawVal) {
              resolvedVal = formatDate(String(rawVal), field.dateFormat, field.datePrefix);
            }
          }
          const val = isCode
            ? rawVal
            : resolveCopyTokens(String(resolvedVal ?? ''), activeCopyIndex, activeCopyTotal, shouldHideSingle);

          const isOmittedBySingleCopy =
            !isCode &&
            !val &&
            shouldHideSingle &&
            activeCopyTotal <= 1 &&
            /\{(?:copia|cópia|volume|total|volumes)\}/i.test(String(rawVal ?? ''));

          if (isOmittedBySingleCopy) return null;

          if (field.type === 'svg') {
            return <FieldSvgView key={field.key} field={field} fallbackVal={String(val ?? '')} />;
          }
          if (field.type === 'barcode') {
            const codeVal = String(val || (isPreview && !strict ? '00000' : ''));
            if (!codeVal && !strict) return null;
            return (
              <div key={field.key} style={{ display: 'flex', justifyContent: 'center', paddingTop: '0.25rem', paddingBottom: '0.25rem' }}>
                <BarcodeSvg value={codeVal} format={field.barcodeFormat} displayValue={field.barcodeDisplayValue !== false} />
              </div>
            );
          }
          if (field.type === 'qrcode') {
            const value = String(val || (isPreview && !strict ? '00000' : ''));
            if (!value && !strict) return null;
            return (
              <div key={field.key} style={{ display: 'flex', justifyContent: 'center', paddingTop: '0.25rem', paddingBottom: '0.25rem' }}>
                {field.showLabel
                  ? <LabeledQrCode field={field} value={value} widthPx={40} heightPx={64} />
                  : <QRCodeSvg value={value} size={40} />}
              </div>
            );
          }
          return (
            <div key={field.key} style={{ fontSize: '0.75rem', lineHeight: '1rem', color: '#000000' }}>
              <span style={{ marginRight: '0.25rem' }}>{field.label.endsWith(':') ? field.label : `${field.label}:`}</span>
              <span>{String(val ?? '')}</span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      style={{
        width: `${widthMm}mm`,
        height: `${heightMm}mm`,
        boxSizing: 'border-box',
        transform: `translate(${offset.offsetX}mm, ${offset.offsetY}mm)`,
        transformOrigin: 'top left',
        fontFamily: "'Geist Sans', system-ui, sans-serif",
        color: '#000000',
        backgroundColor: '#ffffff',
        position: 'relative',
        overflow: 'hidden',
        textAlign: 'left',
        lineHeight: 1.25,
      }}
    >
      {template.backgroundSvg && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: template.backgroundSvgOpacity ?? 0.9,
            ...getSvgTransformStyle({
              rotation: template.backgroundSvgRotation,
              flipH: template.backgroundSvgFlipH,
              flipV: template.backgroundSvgFlipV,
            }),
          }}
          dangerouslySetInnerHTML={{ __html: backgroundSvgHtml }}
        />
      )}

      {template.grid ? (
        (() => {
          const totalCells = template.grid.rows * template.grid.cols;
          const startPosition = Number(data._gridStartPosition ?? 0);
          const copies = Number(data._gridCopies ?? totalCells);
          const cells = computeGridCells(template.grid, copies, startPosition);

          return cells.map((cell) => {
            const currentCopyIndex = cell.isActive ? cell.index - startPosition + 1 : 1;
            return (
              <div
                key={`grid-cell-${cell.index}`}
                style={{
                  position: 'absolute',
                  top: `${cell.yMm}mm`,
                  left: `${cell.xMm}mm`,
                  width: `${cell.widthMm}mm`,
                  height: `${cell.heightMm}mm`,
                  boxSizing: 'border-box',
                  overflow: 'hidden',
                  border: isPreview ? '0.2mm dashed rgba(0,0,0,0.1)' : 'none',
                }}
              >
                {cell.isActive && renderFields(cell.widthMm, currentCopyIndex, copies)}
              </div>
            );
          });
        })()
      ) : (
        (() => {
          const singleCopyIndex = propCopyIndex ?? Number(data._previewCopyIndex ?? 1);
          const singleCopyTotal = propCopyTotal ?? Number(data._thermalCopies ?? 1);
          return renderFields(widthMm, singleCopyIndex, singleCopyTotal);
        })()
      )}
    </div>
  );
};
