import { describe, expect, it } from 'vitest';
import { templateFromSimulation } from '../../domain/template/simulator';
import { parseTemplateDefinition } from '../templateValidation';
import { getDefaultFormData } from '../../templates';
import { createDynamicRenderer } from '../dynamicRenderer';

describe('transferência do simulador', () => {
  it.each(['60x40', '100x50'])('cria um modelo editável em %s', (format) => {
    const hash = '#folium-v1?' + new URLSearchParams({ name: 'Café & Mel #2', format, copies: '2' });
    const model = parseTemplateDefinition(templateFromSimulation(hash));
    expect(model.name).toBe('Café & Mel #2');
    expect(model.id).not.toBe(templateFromSimulation(hash)?.id);
    const { widthMm, heightMm } = model.dimensions;
    expect(`${widthMm}x${heightMm}`).toBe(format);
    const data = getDefaultFormData({ ...model, render: createDynamicRenderer(model) });
    expect(data._thermalCopies).toBe(2);
    expect(data[model.fields[0].key]).toBe(model.name);
    for (const field of model.fields) {
      expect(field.xMm! + field.widthMm!).toBeLessThanOrEqual(widthMm);
      expect(field.yMm! + field.heightMm!).toBeLessThanOrEqual(heightMm);
    }
  });

  it.each(['', '#inicio', '#folium-v1?name=a&copies=4&format=60x40',
    '#folium-v1?name=a&copies=1&format=30x40', '#folium-v1?name=+&format=60x40&copies=1'])(
    'ignora uma entrada inválida (%s)', (hash) => expect(templateFromSimulation(hash)).toBeNull()
  );
});
