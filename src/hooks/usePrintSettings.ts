import { useState, useCallback, useMemo } from 'react';
import {
  CalibrationOffset,
  ColorAdjustments,
  CropMarkSettings,
  PaperSelection,
  Template,
} from '../types/template';
import { webSettingsStore } from '../infrastructure/web/settingsStore';

export interface UsePrintSettingsReturn {
  offset: CalibrationOffset;
  setOffset: (offset: CalibrationOffset) => void;
  colorAdjustments: ColorAdjustments;
  setColorAdjustments: (adjustments: ColorAdjustments) => void;
  cropMarks: CropMarkSettings;
  setCropMarks: (marks: CropMarkSettings) => void;
  paperSelection: PaperSelection;
  setPaperSelection: (selection: PaperSelection) => void;
}

const ZERO_OFFSET: CalibrationOffset = { offsetX: 0, offsetY: 0 };

/**
 * Hook modular para gerenciamento e persistência das configurações de impressão:
 * Calibração mecânica por modelo, ajustes cromáticos, marcas de corte e substrato.
 */
export function usePrintSettings(currentTemplate: Template | null): UsePrintSettingsReturn {
  const templateId = currentTemplate?.id ?? null;

  // 1. Calibração mecânica por template (estado por ID para evitar setState síncrono em effect)
  const [offsetsByTemplate, setOffsetsByTemplate] = useState<Record<string, CalibrationOffset>>({});

  const offset = useMemo<CalibrationOffset>(() => {
    if (!templateId) return ZERO_OFFSET;
    return offsetsByTemplate[templateId] ?? webSettingsStore.getOffset(templateId);
  }, [templateId, offsetsByTemplate]);

  const setOffset = useCallback(
    (newOffset: CalibrationOffset) => {
      if (!templateId) return;
      setOffsetsByTemplate((prev) => ({ ...prev, [templateId]: newOffset }));
      webSettingsStore.setOffset(templateId, newOffset);
    },
    [templateId]
  );

  // 2. Ajustes cromáticos
  const [colorAdjustments, setColorAdjustmentsState] = useState<ColorAdjustments>(() =>
    webSettingsStore.getColorAdjustments()
  );

  const setColorAdjustments = useCallback((newSettings: ColorAdjustments) => {
    setColorAdjustmentsState(newSettings);
    webSettingsStore.setColorAdjustments(newSettings);
  }, []);

  // 3. Marcas de corte e sangria
  const [cropMarks, setCropMarksState] = useState<CropMarkSettings>(() =>
    webSettingsStore.getCropMarks()
  );

  const setCropMarks = useCallback((newMarks: CropMarkSettings) => {
    setCropMarksState(newMarks);
    webSettingsStore.setCropMarks(newMarks);
  }, []);

  // 4. Seleção de papel e substrato (derivado para térmicos sem useEffect)
  const [storedPaperSelection, setPaperSelectionState] = useState<PaperSelection>(() => {
    const saved = webSettingsStore.getPaperSelection();
    if (saved) return saved;
    if (currentTemplate?.category === 'thermal') {
      return { paperType: 'termico', weightGsm: 75 };
    }
    return { paperType: 'offset', weightGsm: 90 };
  });

  const paperSelection = useMemo<PaperSelection>(() => {
    if (currentTemplate?.category === 'thermal' && storedPaperSelection.paperType !== 'termico') {
      return { paperType: 'termico', weightGsm: 75 };
    }
    return storedPaperSelection;
  }, [currentTemplate?.category, storedPaperSelection]);

  const setPaperSelection = useCallback((newSelection: PaperSelection) => {
    setPaperSelectionState(newSelection);
    webSettingsStore.setPaperSelection(newSelection);
  }, []);

  return {
    offset,
    setOffset,
    colorAdjustments,
    setColorAdjustments,
    cropMarks,
    setCropMarks,
    paperSelection,
    setPaperSelection,
  };
}
