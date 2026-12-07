import React, { useContext, useMemo } from 'react';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import type { BarcodeFormat } from '../types/template';
import { encodeGs1 } from '../features/workspace/identifiers';
import { sanitizeSvg } from '../utils/sanitizeSvg';
import { RequirePrintableArtwork } from '../features/printing/printableArtwork';

interface BarcodeProps {
  value: string;
  format?: BarcodeFormat;
  width?: number;
  height?: number;
  displayValue?: boolean;
  fontSize?: number;
  className?: string;
}

export const BarcodeSvg: React.FC<BarcodeProps> = ({
  value,
  format = 'CODE128',
  width = 2,
  height = 50,
  displayValue = true,
  fontSize = 12,
  className = '',
}) => {
  const strict = useContext(RequirePrintableArtwork);
  const result = useMemo(() => {
    if (!value.trim()) return { error: 'Código vazio' };
    if (format === 'EAN13' && !/^\d{12,13}$/.test(value)) {
      return { error: 'EAN-13 requer 12 ou 13 dígitos' };
    }

    const gs1 = format === 'GS1-128' ? encodeGs1(value) : null;
    if (format === 'GS1-128' && !gs1) return { error: 'Identificadores GS1-128 inválidos' };

    try {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const gs1Options = gs1 ? { ean128: true, text: gs1.display } : {};
      JsBarcode(svg, gs1?.data.split('\x1d').join('\xcf') ?? value, {
        ...gs1Options,
        format: gs1 ? 'CODE128' : format,
        width,
        height,
        displayValue,
        fontSize,
        font: 'JetBrains Mono, monospace',
        fontOptions: 'bold',
        textAlign: 'center',
        textPosition: 'bottom',
        textMargin: 3,
        margin: gs1 ? 10 * width : 0,
        background: 'transparent',
        lineColor: '#000000',
      });
      return { svg };
    } catch (error) {
      return { error: typeof error === 'string' ? error : 'Código inválido' };
    }
  }, [value, format, width, height, displayValue, fontSize]);

  if ('error' in result) {
    if (strict) throw new Error(`Código de barras: ${result.error}.`);
    return (
      <div
        className={className}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px dashed #ef4444',
          backgroundColor: 'rgba(254, 242, 242, 0.7)',
          padding: '0.5rem',
          fontSize: '0.75rem',
          color: '#c81e3a',
          borderRadius: '4px',
          fontFamily: "'Geist Mono', ui-monospace, monospace",
        }}
      >
        {result.error}: &quot;{value}&quot;
      </div>
    );
  }

  const { svg } = result;
  return (
    <svg
      xmlns={svg.namespaceURI ?? undefined}
      width={svg.getAttribute('width') ?? undefined}
      height={svg.getAttribute('height') ?? undefined}
      viewBox={svg.getAttribute('viewBox') ?? undefined}
      className={className}
      style={{
        maxWidth: '100%',
        maxHeight: '100%',
        width: 'auto',
        height: 'auto',
        display: 'block',
      }}
      dangerouslySetInnerHTML={{ __html: svg.innerHTML }}
    />
  );
};

interface QRCodeProps {
  value: string;
  size?: number;
  className?: string;
}

export const QRCodeSvg: React.FC<QRCodeProps> = ({ value, size = 64, className = '' }) => {
  const strict = useContext(RequirePrintableArtwork);
  const svg = useMemo(() => {
    let markup = '';
    if (value.trim()) {
      // O gerador vetorial executa o callback de forma síncrona.
      QRCode.toString(value, {
        type: 'svg',
        margin: 0,
        errorCorrectionLevel: 'M',
        color: { dark: '#000000', light: '#00000000' },
      }, (error, result) => {
        if (!error) markup = sanitizeSvg(result);
      });
    }
    return markup;
  }, [value]);

  if (!svg) {
    const error = value.trim() ? 'Erro ao gerar QR Code' : 'QR Code vazio';
    if (strict) throw new Error(error);
    return (
      <div
        className={className}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px dashed #ef4444',
          backgroundColor: '#fef2f2',
          padding: '0.5rem',
          fontSize: '0.75rem',
          color: '#c81e3a',
          borderRadius: '4px',
          fontFamily: "'Geist Mono', ui-monospace, monospace",
        }}
      >
        {error}
      </div>
    );
  }

  return (
    <div
      style={{ width: `${size}px`, height: `${size}px`, display: 'inline-block', overflow: 'hidden' }}
      className={className}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
};
