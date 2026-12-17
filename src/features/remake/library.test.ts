import { afterEach, describe, expect, it } from 'vitest';
import { deleteModel, deleteRun, LIBRARY_KEY, loadModels, loadRuns, saveModel, saveRun } from './library';
import { convertLegacy, volumeModel } from './svg';

afterEach(() => localStorage.clear());

describe('biblioteca e reposição do V2', () => {
  it('guarda a conversão em uma biblioteca própria, preservando o modelo legado', () => {
    const legacy = {
      id: 'original', name: 'Envio', category: 'thermal', description: '',
      dimensions: { widthMm: 100, heightMm: 70, orientation: 'landscape' },
      fields: [{ key: 'destino', label: 'Destino', type: 'text', defaultValue: 'Porto Alegre', required: true }],
    };
    const raw = JSON.stringify([legacy]);
    localStorage.setItem('folium-custom-templates', raw);
    saveModel(convertLegacy(legacy), 'copia');
    expect(loadModels()).toMatchObject([{ id: 'copia', model: { widthMm: 100, heightMm: 70 } }]);
    expect(localStorage.getItem('folium-custom-templates')).toBe(raw);
  });

  it('mantém a data original da tiragem e protege a biblioteca corrompida de sobrescrita', () => {
    const model = volumeModel();
    saveRun({ id: 'tiragem', model, values: { data: '2025-11-20' }, total: 3 });
    expect(loadRuns()[0]).toMatchObject({ total: 3, values: { data: '2025-11-20' } });
    localStorage.setItem(LIBRARY_KEY, 'dados para recuperar');
    expect(() => saveModel(model, 'nova')).toThrow();
    expect(localStorage.getItem(LIBRARY_KEY)).toBe('dados para recuperar');
  });

  it('remove modelos e tiragens específicas mantendo os demais registros', () => {
    const model = volumeModel();
    saveModel({ ...model, name: 'Modelo A' }, 'a');
    saveModel({ ...model, name: 'Modelo B' }, 'b');
    expect(deleteModel('a').map((entry) => entry.id)).toEqual(['b']);
    expect(loadModels().map((entry) => entry.id)).toEqual(['b']);

    saveRun({ id: 'r1', model, values: { data: '2025-11-20' }, total: 2 });
    saveRun({ id: 'r2', model, values: { data: '2025-11-21' }, total: 5 });
    expect(deleteRun('r1').map((entry) => entry.id)).toEqual(['r2']);
    expect(loadRuns().map((entry) => entry.id)).toEqual(['r2']);
  });
});
