import { useCallback } from 'react';
import { CustomTemplateDefinition } from '../types/template';
import { importTemplateFromFile } from '../utils/templateFileIO';
import { createSafeId } from '../domain/template/templateFactory';

interface UseTemplateImportOptions {
  onImportSuccess: (def: CustomTemplateDefinition) => void;
  showToast: (message: string) => void;
}

/**
 * Hook unificado para importação de arquivos (.folium, .json, .svg, .html),
 * substituindo diálogos síncronos `alert()` por notificações toast acessíveis.
 */
export function useTemplateImport({ onImportSuccess, showToast }: UseTemplateImportOptions) {
  return useCallback(
    async (file: File) => {
      const res = await importTemplateFromFile(file);
      if (res.success) {
        const newDef: CustomTemplateDefinition = {
          ...res.data,
          id: createSafeId('custom'),
          isCustom: true,
        };
        onImportSuccess(newDef);
      } else {
        showToast(res.error);
      }
    },
    [onImportSuccess, showToast]
  );
}
