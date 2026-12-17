import {
  CalibrationOffset,
  ColorAdjustments,
  CropMarkSettings,
  PaperSelection,
} from '../types/template';

export interface SettingsStorePort {
  getLastActiveTemplateId(): string;
  setLastActiveTemplateId(id: string): void;
  getPrinterName(): string;
  setPrinterName(name: string): void;
  getOffset(templateId: string): CalibrationOffset;
  setOffset(templateId: string, offset: CalibrationOffset): void;
  removeTemplateOffset(templateId: string): void;
  getColorAdjustments(): ColorAdjustments;
  setColorAdjustments(adjustments: ColorAdjustments): void;
  getCropMarks(): CropMarkSettings;
  setCropMarks(marks: CropMarkSettings): void;
  getPaperSelection(): PaperSelection | null;
  setPaperSelection(selection: PaperSelection): void;
}

