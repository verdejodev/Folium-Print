import { createBlankTemplateDefinition, createDefaultField } from './templateFactory';

export const SIMULATOR_PREFIX = '#folium-v1?';

export function templateFromSimulation(hash: string) {
  if (!hash.startsWith(SIMULATOR_PREFIX) || hash.length > 512) return null;
  const params = new URLSearchParams(hash.slice(SIMULATOR_PREFIX.length));
  const name = params.get('name')?.trim();
  const format = params.get('format');
  const copies = params.get('copies');
  if (!name || name.length > 24 || /[\r\n\uFFFD]/u.test(name) ||
      (format !== '60x40' && format !== '100x50') ||
      !copies || !/^[123]$/.test(copies)) return null;

  const wide = format === '100x50';
  const widthMm = wide ? 100 : 60;
  const heightMm = wide ? 50 : 40;
  const inset = wide ? 5 : 4;
  const width = widthMm - 2 * inset;
  const model = createBlankTemplateDefinition('thermal', name);
  model.dimensions = { widthMm, heightMm, orientation: 'landscape' };
  model.defaultThermalCopies = Number(copies);
  const text = (label: string, value: string) => ({
    ...createDefaultField('text', model), label, defaultValue: value,
    xMm: inset, widthMm: width, yMm: heightMm - 9, heightMm: 6,
    fontSizePt: wide ? 10 : 8,
  });
  model.fields = [
    {
      ...text('Produto', name), yMm: inset, heightMm: wide ? 13 : 10,
      fontWeight: 'bold', fontSizePt: Math.min(wide ? 25 : 19, width * 2.8 / name.length),
    },
    {
      ...createDefaultField('barcode', model), defaultValue: '748920',
      barcodeDisplayValue: false, xMm: inset, widthMm: width,
      yMm: wide ? 20 : 15, heightMm: wide ? 16 : 12,
    },
    { ...text('Lote', 'LOT: 748920'), widthMm: width * 0.65 },
    { ...text('Quantidade por etiqueta', 'QT: 01'), textAlign: 'right',
      xMm: inset + width * 0.65, widthMm: width * 0.35 },
  ];
  return model;
}
