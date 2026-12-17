import { importSvg, type SvgModel } from './svg';

export interface SavedModel {
  id: string;
  model: SvgModel;
}

export interface SavedRun {
  id: string;
  model: SvgModel;
  values: Record<string, string>;
  total: number;
}

export const LIBRARY_KEY = 'folium-v2-svg-library';
export const RUNS_KEY = 'folium-v2-volume-runs';

function read(key: string): unknown[] {
  const source = localStorage.getItem(key);
  if (source === null) return [];
  const value: unknown = JSON.parse(source);
  if (!Array.isArray(value)) throw new Error('O armazenamento do Folium V2 precisa de recuperação.');
  return value;
}

function readModel(entry: unknown): SavedModel {
  if (!entry || typeof entry !== 'object') throw new Error('Registro local inválido.');
  const { id, model } = entry as Partial<SavedModel>;
  if (typeof id !== 'string' || typeof model?.svg !== 'string' || typeof model.name !== 'string') {
    throw new Error('Modelo local inválido.');
  }
  return { id, model: importSvg(model.svg, model.name) };
}

export function loadModels(): SavedModel[] {
  return read(LIBRARY_KEY).map(readModel);
}

export function saveModel(model: SvgModel, id: string = crypto.randomUUID()): SavedModel[] {
  const entries = loadModels();
  const next = [...entries.filter((entry) => entry.id !== id), { id, model }];
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
  return next;
}

export function deleteModel(id: string): SavedModel[] {
  const next = loadModels().filter((entry) => entry.id !== id);
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
  return next;
}

export function loadRuns(): SavedRun[] {
  return read(RUNS_KEY).map((entry) => {
    const item = readModel(entry);
    const { values, total } = entry as SavedRun;
    if (!values || typeof values !== 'object' || Array.isArray(values) ||
      Object.values(values).some((value) => typeof value !== 'string') ||
      !Number.isInteger(total) || total < 1 || total > 999) {
      throw new Error('Tiragem local inválida.');
    }
    return { ...item, values, total };
  });
}

export function saveRun(run: SavedRun): SavedRun[] {
  const next = [run, ...loadRuns()].slice(0, 20);
  localStorage.setItem(RUNS_KEY, JSON.stringify(next));
  return next;
}

export function deleteRun(id: string): SavedRun[] {
  const next = loadRuns().filter((entry) => entry.id !== id);
  localStorage.setItem(RUNS_KEY, JSON.stringify(next));
  return next;
}
