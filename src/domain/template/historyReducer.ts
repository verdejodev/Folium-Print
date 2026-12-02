import { CustomTemplateDefinition, TemplateFormData } from '../../types/template';

export const MAX_HISTORY_ENTRIES = 30;

export interface HistorySnapshot {
  template: CustomTemplateDefinition;
  formData: TemplateFormData;
}

export interface TemplateHistoryState {
  templateId: string | null;
  stack: HistorySnapshot[];
  index: number;
}

export type TemplateHistoryAction =
  | { type: 'INIT'; template: CustomTemplateDefinition | null; formData: TemplateFormData }
  | { type: 'PUSH'; template: CustomTemplateDefinition; formData: TemplateFormData }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'SYNC_TEMPLATE_ID'; templateId: string };

export const INITIAL_HISTORY_STATE: TemplateHistoryState = {
  templateId: null,
  stack: [],
  index: -1,
};

function cloneSnapshot(
  template: CustomTemplateDefinition,
  formData: TemplateFormData
): HistorySnapshot {
  return {
    template: JSON.parse(JSON.stringify(template)),
    formData: { ...formData },
  };
}

/**
 * Reducer puro para histórico Undo/Redo do modo Design, mantendo `template` e `formData` sincronizados.
 */
export function templateHistoryReducer(
  state: TemplateHistoryState,
  action: TemplateHistoryAction
): TemplateHistoryState {
  switch (action.type) {
    case 'INIT': {
      if (!action.template) {
        return INITIAL_HISTORY_STATE;
      }
      return {
        templateId: action.template.id,
        stack: [cloneSnapshot(action.template, action.formData)],
        index: 0,
      };
    }

    case 'SYNC_TEMPLATE_ID': {
      return {
        ...state,
        templateId: action.templateId,
      };
    }

    case 'PUSH': {
      const base = state.index >= 0 ? state.stack.slice(0, state.index + 1) : [];
      const nextStack = [...base, cloneSnapshot(action.template, action.formData)];
      if (nextStack.length > MAX_HISTORY_ENTRIES) {
        nextStack.shift();
      }
      return {
        templateId: action.template.id,
        stack: nextStack,
        index: nextStack.length - 1,
      };
    }

    case 'UNDO': {
      if (state.index <= 0) return state;
      return {
        ...state,
        index: state.index - 1,
      };
    }

    case 'REDO': {
      if (state.index < 0 || state.index >= state.stack.length - 1) return state;
      return {
        ...state,
        index: state.index + 1,
      };
    }

    default:
      return state;
  }
}
