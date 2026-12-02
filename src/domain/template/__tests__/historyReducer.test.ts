import { describe, it, expect } from 'vitest';
import {
  INITIAL_HISTORY_STATE,
  MAX_HISTORY_ENTRIES,
  templateHistoryReducer,
} from '../historyReducer';
import { CustomTemplateDefinition } from '../../../types/template';

const baseTemplate: CustomTemplateDefinition = {
  id: 'tpl-1',
  name: 'Etiqueta Teste',
  category: 'thermal',
  description: 'Teste',
  dimensions: { widthMm: 100, heightMm: 50, orientation: 'landscape' },
  fields: [
    {
      key: 'titulo',
      label: 'Título',
      type: 'text',
      required: true,
      defaultValue: 'Original',
      xMm: 5,
      yMm: 5,
      widthMm: 50,
      heightMm: 8,
    },
  ],
};

describe('templateHistoryReducer', () => {
  it('restores both template field defaultValue and formData on UNDO after inline edit', () => {
    let state = templateHistoryReducer(INITIAL_HISTORY_STATE, {
      type: 'INIT',
      template: baseTemplate,
      formData: { titulo: 'Original' },
    });

    const editedTemplate: CustomTemplateDefinition = {
      ...baseTemplate,
      fields: [{ ...baseTemplate.fields[0], defaultValue: 'Editado' }],
    };

    state = templateHistoryReducer(state, {
      type: 'PUSH',
      template: editedTemplate,
      formData: { titulo: 'Editado' },
    });

    expect(state.index).toBe(1);
    expect(state.stack[state.index].formData.titulo).toBe('Editado');

    state = templateHistoryReducer(state, { type: 'UNDO' });
    expect(state.index).toBe(0);
    expect(state.stack[state.index].template.fields[0].defaultValue).toBe('Original');
    expect(state.stack[state.index].formData.titulo).toBe('Original');

    state = templateHistoryReducer(state, { type: 'REDO' });
    expect(state.index).toBe(1);
    expect(state.stack[state.index].formData.titulo).toBe('Editado');
  });

  it('caps stack at MAX_HISTORY_ENTRIES without corrupting index', () => {
    let state = templateHistoryReducer(INITIAL_HISTORY_STATE, {
      type: 'INIT',
      template: baseTemplate,
      formData: { titulo: 'v0' },
    });

    for (let i = 1; i <= MAX_HISTORY_ENTRIES + 5; i++) {
      state = templateHistoryReducer(state, {
        type: 'PUSH',
        template: baseTemplate,
        formData: { titulo: `v${i}` },
      });
    }

    expect(state.stack.length).toBe(MAX_HISTORY_ENTRIES);
    expect(state.index).toBe(MAX_HISTORY_ENTRIES - 1);
    expect(state.stack[state.index].formData.titulo).toBe(`v${MAX_HISTORY_ENTRIES + 5}`);
  });
});
