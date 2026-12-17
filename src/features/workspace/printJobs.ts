import type { CalibrationOffset, ColorAdjustments, CropMarkSettings, Template, TemplateFormData } from '../../types/template';

export interface PrintJob {
  id: string;
  template: Template;
  records: TemplateFormData[];
  offset: CalibrationOffset;
  colorAdjustments: ColorAdjustments;
  cropMarks: CropMarkSettings;
  printerName: string;
  quantity: number;
  time: number;
  status: 'queued' | 'opening' | 'opened' | 'error' | 'cancelled';
}

export const jobStatus: Record<PrintJob['status'], string> = {
  queued: 'Na fila',
  opening: 'Abrindo diálogo',
  opened: 'Diálogo aberto',
  error: 'Falha ao abrir',
  cancelled: 'Cancelado',
};

export function countCopies(template: Template, data: TemplateFormData) {
  const grid = template.grid;
  if (grid) {
    const slots = grid.rows * grid.cols;
    const start = Number(data._gridStartPosition) || 0;
    return Math.max(0, Math.min(Number(data._gridCopies ?? slots), slots - start));
  }
  return Math.max(1, Number(data._thermalCopies ?? 1));
}
