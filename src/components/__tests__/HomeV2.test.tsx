import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { HomeV2 } from '../HomeV2';
import type { Template } from '../../types/template';
import type { PrintJob } from '../../features/workspace/printJobs';

function makeTemplate(overrides: Partial<Template> = {}): Template {
  return {
    id: overrides.id ?? 'tpl-thermal',
    name: overrides.name ?? 'Etiqueta Produto 60x40',
    category: overrides.category ?? 'thermal',
    description: '',
    dimensions: overrides.dimensions ?? { widthMm: 60, heightMm: 40, orientation: 'landscape' },
    fields: overrides.fields ?? [
      { key: 'title', label: 'Título', type: 'text', required: true },
      { key: 'code', label: 'Código', type: 'barcode', required: false },
    ],
    isCustom: overrides.isCustom ?? true,
    render: () => null,
    ...overrides,
  };
}

function renderHome(props: Partial<Parameters<typeof HomeV2>[0]> = {}) {
  const host = document.createElement('div');
  const root = createRoot(host);
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previous = env.IS_REACT_ACT_ENVIRONMENT;
  env.IS_REACT_ACT_ENVIRONMENT = true;

  const baseProps: Parameters<typeof HomeV2>[0] = {
    currentTemplate: null,
    customTemplates: [],
    templates: [],
    printerName: '',
    lastPrintJob: null,
    calibration: { offsetX: 0, offsetY: 0 },
    onSelectTemplate: vi.fn(),
    onNavigate: vi.fn(),
    onCreateTemplate: vi.fn(),
    onImportTemplate: vi.fn(),
    onDeleteCustomTemplate: vi.fn(),
    onDuplicateTemplate: vi.fn(),
    showToast: vi.fn(),
    ...props,
  };

  act(() => {
    root.render(<HomeV2 {...baseProps} />);
  });

  return {
    host,
    props: baseProps,
    cleanup: () => {
      act(() => root.unmount());
      env.IS_REACT_ACT_ENVIRONMENT = previous;
    },
  };
}

describe('HomeV2 operational workstation', () => {
  it('renders gallery tiles, filters by search and media, and triggers open, duplicate, delete, and queue shortcut', () => {
    const thermal = makeTemplate({ id: 'tpl-1', name: 'Café Especial', category: 'thermal' });
    const sheetA4 = makeTemplate({
      id: 'tpl-2',
      name: 'Folha Endereço A4',
      category: 'a4-sheet',
      dimensions: { widthMm: 210, heightMm: 297, orientation: 'portrait' },
      grid: {
        rows: 7,
        cols: 3,
        marginTopMm: 10,
        marginLeftMm: 7,
        gapX: 2,
        gapY: 0,
        labelWidthMm: 63.5,
        labelHeightMm: 38.1,
      },
    });
    const lastPrintJob: PrintJob = {
      id: 'job-1',
      time: Date.now(),
      status: 'opened',
      template: thermal,
      records: [{ title: 'Lote 01' }],
      quantity: 3,
      printerName: 'Zebra ZD220',
      offset: { offsetX: 0, offsetY: 0 },
      colorAdjustments: { mode: 'rgb', brightness: 0, contrast: 0, saturation: 0 },
      cropMarks: { enabled: false, bleedMm: 2, showRegistrationMarks: true, showGridMarks: true, markLengthMm: 4 },
    };

    const { host, props, cleanup } = renderHome({
      currentTemplate: thermal,
      customTemplates: [thermal, sheetA4],
      templates: [thermal, sheetA4],
      printerName: 'Zebra ZD220',
      calibration: { offsetX: 0.5, offsetY: -1 },
      lastPrintJob,
    });

    try {
      expect(host.textContent).toContain('2 modelos salvos');
      expect(host.textContent).toContain('Café Especial (3 cópias)');
      expect(host.textContent).toContain('Zebra ZD220 · ΔX +0.5 · ΔY -1.0 mm');
      expect(host.querySelectorAll('li')).toHaveLength(2);

      const search = host.querySelector<HTMLInputElement>('input[type="search"]')!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(search, 'Café');
      act(() => search.dispatchEvent(new Event('input', { bubbles: true })));
      expect(host.querySelectorAll('li')).toHaveLength(1);

      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(search, '');
      act(() => search.dispatchEvent(new Event('input', { bubbles: true })));

      const a4Filter = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
        (btn) => btn.textContent === 'A4'
      )!;
      act(() => a4Filter.click());
      expect(host.querySelectorAll('li')).toHaveLength(1);
      expect(host.textContent).toContain('Folha Endereço A4');

      const allFilter = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
        (btn) => btn.textContent === 'Todos'
      )!;
      act(() => allFilter.click());
      expect(host.querySelectorAll('li')).toHaveLength(2);

      const firstOpenBtn = host.querySelector<HTMLButtonElement>('button[aria-label="Abrir modelo Café Especial"]')!;
      act(() => firstOpenBtn.click());
      expect(props.onSelectTemplate).toHaveBeenCalledWith('tpl-1');

      const duplicateBtn = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find((btn) =>
        btn.textContent?.includes('Duplicar')
      )!;
      act(() => duplicateBtn.click());
      expect(props.onDuplicateTemplate).toHaveBeenCalledWith(thermal);

      const deleteBtn = host.querySelector<HTMLButtonElement>('button[aria-label="Excluir Café Especial"]')!;
      act(() => deleteBtn.click());
      expect(props.onDeleteCustomTemplate).toHaveBeenCalledWith('tpl-1');

      const queueShortcut = Array.from(host.querySelectorAll<HTMLButtonElement>('nav button')).find((btn) =>
        btn.textContent?.includes('Fila / Reimprimir')
      )!;
      act(() => queueShortcut.click());
      expect(props.onNavigate).toHaveBeenCalledWith('queue');
    } finally {
      cleanup();
    }
  });

  it('renders clean empty state and triggers onCreateTemplate', () => {
    const { host, props, cleanup } = renderHome({ templates: [], customTemplates: [] });
    try {
      expect(host.textContent).toContain('Nenhum modelo salvo');
      const buttons = Array.from(host.querySelectorAll('button'));
      expect(buttons.filter(button => button.textContent?.includes('Importar arquivo'))).toHaveLength(1);
      expect(buttons.some(button => button.textContent?.includes('Nova etiqueta'))).toBe(false);
      const createBtn = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find((btn) =>
        btn.textContent?.includes('+ Criar primeira etiqueta')
      )!;
      act(() => createBtn.click());
      expect(props.onCreateTemplate).toHaveBeenCalledTimes(1);
    } finally {
      cleanup();
    }
  });
});
