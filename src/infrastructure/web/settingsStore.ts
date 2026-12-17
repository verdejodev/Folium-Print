import { SettingsStorePort } from '../../ports/storage';
import {
  CalibrationOffset,
  ColorAdjustments,
  CropMarkSettings,
  PaperSelection,
} from '../../types/template';

export const DEFAULT_COLOR_ADJUSTMENTS: ColorAdjustments = {
  mode: 'rgb',
  brightness: 0,
  contrast: 0,
  saturation: 0,
};

export const DEFAULT_CROP_MARKS: CropMarkSettings = {
  enabled: false,
  bleedMm: 2,
  showRegistrationMarks: true,
  showGridMarks: true,
  markLengthMm: 4,
};

const KEYS = {
  lastActiveTemplate: 'folium-last-active-template',
  printerName: 'folium-printer-name',
  legacyPrinterName: 'folium_printer_name',
  colorAdjustments: 'folium-color-settings',
  cropMarks: 'folium-crop-marks',
  paperSelection: 'folium-paper-selection',
  offsetPrefix: 'folium-offset-',
} as const;

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Mantém funcionamento em memória caso o storage esteja bloqueado ou cheio */
  }
}

export const webSettingsStore: SettingsStorePort = {
  getLastActiveTemplateId(): string {
    try {
      return localStorage.getItem(KEYS.lastActiveTemplate) ?? '';
    } catch {
      return '';
    }
  },

  setLastActiveTemplateId(id: string): void {
    try {
      localStorage.setItem(KEYS.lastActiveTemplate, id || '');
    } catch {}
  },

  getPrinterName(): string {
    try {
      const current = localStorage.getItem(KEYS.printerName);
      if (current) return current;
      const legacy = localStorage.getItem(KEYS.legacyPrinterName);
      if (legacy) {
        localStorage.setItem(KEYS.printerName, legacy);
        localStorage.removeItem(KEYS.legacyPrinterName);
        return legacy;
      }
      return '';
    } catch {
      return '';
    }
  },

  setPrinterName(name: string): void {
    try {
      const trimmed = name.trim();
      if (trimmed) {
        localStorage.setItem(KEYS.printerName, trimmed);
      } else {
        localStorage.removeItem(KEYS.printerName);
      }
      localStorage.removeItem(KEYS.legacyPrinterName);
    } catch {}
  },

  getOffset(templateId: string): CalibrationOffset {
    const parsed = safeReadJson<Partial<CalibrationOffset>>(`${KEYS.offsetPrefix}${templateId}`, {});
    return {
      offsetX: typeof parsed.offsetX === 'number' && Number.isFinite(parsed.offsetX) ? parsed.offsetX : 0,
      offsetY: typeof parsed.offsetY === 'number' && Number.isFinite(parsed.offsetY) ? parsed.offsetY : 0,
    };
  },

  setOffset(templateId: string, offset: CalibrationOffset): void {
    safeWriteJson(`${KEYS.offsetPrefix}${templateId}`, offset);
  },

  removeTemplateOffset(templateId: string): void {
    try {
      localStorage.removeItem(`${KEYS.offsetPrefix}${templateId}`);
    } catch {}
  },

  getColorAdjustments(): ColorAdjustments {
    return safeReadJson<ColorAdjustments>(KEYS.colorAdjustments, DEFAULT_COLOR_ADJUSTMENTS);
  },

  setColorAdjustments(adjustments: ColorAdjustments): void {
    safeWriteJson(KEYS.colorAdjustments, adjustments);
  },

  getCropMarks(): CropMarkSettings {
    return safeReadJson<CropMarkSettings>(KEYS.cropMarks, DEFAULT_CROP_MARKS);
  },

  setCropMarks(marks: CropMarkSettings): void {
    safeWriteJson(KEYS.cropMarks, marks);
  },

  getPaperSelection(): PaperSelection | null {
    return safeReadJson<PaperSelection | null>(KEYS.paperSelection, null);
  },

  setPaperSelection(selection: PaperSelection): void {
    safeWriteJson(KEYS.paperSelection, selection);
  },
};
