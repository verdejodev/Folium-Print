import { Template, TemplateFormData } from '../types/template';
import { getTodayIso, getTodayFormatted } from '../utils/dateUtils';

/**
 * Catálogo de modelos do sistema.
 * Atualmente vazio por solicitação do usuário, priorizando modelos criados e salvos pelo usuário.
 */
export const ALL_TEMPLATES: Template[] = [];

/**
 * Extrai os valores padrão dos campos de um modelo para preencher o formulário.
 */
export const getDefaultFormData = (template?: Template | null): TemplateFormData => {
  if (!template) return {};
  const data: TemplateFormData = {};
  template.fields.forEach((field) => {
    if (field.type === 'date') {
      if (field.defaultValue === 'today' || !field.defaultValue || field.isAutoDate) {
        data[field.key] = getTodayIso();
      } else {
        data[field.key] = field.defaultValue;
      }
    } else if (field.isAutoDate) {
      data[field.key] = getTodayFormatted(field.dateFormat, field.datePrefix);
    } else {
      data[field.key] = field.defaultValue ?? '';
    }
  });

  if (template.grid) {
    data._gridCopies = template.grid.rows * template.grid.cols;
    data._gridStartPosition = 0;
  } else {
    const copies = template.defaultThermalCopies;
    data._thermalCopies = template.category === 'thermal' && copies && Number.isInteger(copies) &&
      copies >= 1 && copies <= 999 ? copies : 1;
    data._previewCopyIndex = 1;
  }

  data._hideSingleCopy = true;

  return data;
};
