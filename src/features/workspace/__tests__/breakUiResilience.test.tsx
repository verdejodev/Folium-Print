import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { createBlankTemplateDefinition } from '../../../domain/template/templateFactory';
import type { Template } from '../../../types/template';
import { HomeDashboard } from '../../../components/HomeDashboard';
import { FilaDeImpressao } from '../FilaDeImpressao';
import { FonteDeDados } from '../FonteDeDados';
import type { PrintJob } from '../printJobs';

function makeTemplate(name: string, id?: string): Template {
  const def = createBlankTemplateDefinition('thermal', name);
  return {
    ...def,
    id: id ?? def.id,
    isCustom: true,
    render: () => null,
  };
}

function makeJob(overrides: Partial<PrintJob> & Pick<PrintJob, 'id' | 'template' | 'quantity' | 'status'>): PrintJob {
  return {
    records: [],
    offset: { offsetX: 0, offsetY: 0 },
    colorAdjustments: { mode: 'rgb', brightness: 0, contrast: 0, saturation: 0 },
    cropMarks: { enabled: false, bleedMm: 0, showRegistrationMarks: false, showGridMarks: false, markLengthMm: 3 },
    printerName: '',
    time: Date.now(),
    ...overrides,
  };
}

function withRoot(run: (host: HTMLDivElement, root: Root) => void): void {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previous = env.IS_REACT_ACT_ENVIRONMENT;
  env.IS_REACT_ACT_ENVIRONMENT = true;
  try {
    run(host, root);
  } finally {
    act(() => {
      root.unmount();
    });
    host.remove();
    env.IS_REACT_ACT_ENVIRONMENT = previous;
  }
}

describe('Resiliência de interface (/break-ui)', () => {
  it('FilaDeImpressao formata singular, milhares e fallback de nome vazio com nomes compostos e e-mail longo', () => {
    const emptyTemplate = makeTemplate('   ', 'tpl-empty');
    const longTemplate = makeTemplate(
      '👩🏽‍💻 Aleksandra Wiśniewska-Kowalczyk — bartholomew.fitzgerald@northwind-industries-holdings.example.com',
      'tpl-long',
    );

    const jobs: PrintJob[] = [
      makeJob({
        id: 'job-1',
        template: emptyTemplate,
        quantity: 1,
        printerName: '',
        status: 'opening',
      }),
      makeJob({
        id: 'job-2',
        template: longTemplate,
        quantity: 1284,
        printerName: 'Zebra ZD421-Thermal-Line-Production-Warehouse-01',
        status: 'opened',
      }),
    ];

    withRoot((host, root) => {
      act(() => {
        root.render(
          <FilaDeImpressao
            jobs={jobs}
            paused={false}
            onPause={vi.fn()}
            onClear={vi.fn()}
            onCancel={vi.fn()}
            onPrioritize={vi.fn()}
            onRetry={vi.fn()}
            onPreparePrint={vi.fn()}
          />,
        );
      });

      expect(host.textContent).toContain('Abrindo diálogo · Etiqueta sem título');
      expect(host.textContent).toContain('1 etiqueta');
      expect(host.textContent).not.toContain('1 etiquetas');
      expect(host.textContent).toContain('1.284');

      const longHeader = Array.from(host.querySelectorAll('tbody th[scope="row"]')).find((el) =>
        el.textContent?.includes('Aleksandra Wiśniewska-Kowalczyk'),
      );
      expect(longHeader?.getAttribute('title')).toContain(
        'bartholomew.fitzgerald@northwind-industries-holdings.example.com',
      );
    });
  });

  it('FonteDeDados aplica singular/plural para 1 registro e informa total formatado acima de 100 linhas', () => {
    const template = makeTemplate('Lote', 'tpl-lote');
    withRoot((host, root) => {
      act(() => {
        root.render(
          <FonteDeDados
            source={{ name: 'unico.csv', columns: ['Codigo'], rows: [['FP-0001']] }}
            template={template}
            mapping={{}}
            onSource={vi.fn()}
            onMap={vi.fn()}
            onApply={vi.fn()}
          />,
        );
      });
      expect(host.textContent).toContain('1 registro · 1 coluna');
      expect(host.textContent).not.toContain('1 registros');

      const manyRows = Array.from({ length: 105 }, (_, idx) => [
        `item-${idx + 1}@northwind-industries-holdings.example.com`,
      ]);
      act(() => {
        root.render(
          <FonteDeDados
            source={{ name: 'lote-grande.csv', columns: ['Identificador'], rows: manyRows }}
            template={template}
            mapping={{}}
            onSource={vi.fn()}
            onMap={vi.fn()}
            onApply={vi.fn()}
          />,
        );
      });
      expect(host.textContent).toContain('105 registros · 1 coluna');
      expect(host.textContent).toContain('Exibindo os primeiros 100 de 105 registros filtrados.');
      const firstCell = host.querySelector('tbody td');
      expect(firstCell?.getAttribute('title')).toBe(
        'item-1@northwind-industries-holdings.example.com',
      );
    });
  });

  it('HomeDashboard aplica fallback para nome em branco e preserva title para nome longo', () => {
    const emptyNameTemplate = makeTemplate('   ', 'empty-name');
    const longName =
      'Christopher Alexander Montgomery III — Benachrichtigungseinstellungen';
    const longNameTemplate = makeTemplate(longName, 'long-name');

    withRoot((host, root) => {
      act(() => {
        root.render(
          <HomeDashboard
            currentTemplate={null}
            templates={[emptyNameTemplate, longNameTemplate]}
            onCreateTemplate={vi.fn()}
            onSelectTemplate={vi.fn()}
            onImportFile={vi.fn()}
            onDeleteCustomTemplate={vi.fn()}
            onDuplicateTemplate={vi.fn()}
          />,
        );
      });

      const headings = Array.from(host.querySelectorAll('h3')).map((h) => h.textContent);
      expect(headings).toEqual(['Etiqueta sem título', longName]);
      expect(host.querySelector('button[aria-label="Duplicar modelo Etiqueta sem título"]')).not.toBeNull();
    });
  });
});
