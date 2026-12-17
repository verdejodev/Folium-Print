import { act, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { createBlankTemplateDefinition } from '../../domain/template/templateFactory';
import { Imprimir, type PrintAdjustment } from './Imprimir';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';

it('keeps the CSV range, current record and copies when print adjustments are switched', () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  const environment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previousActEnvironment = environment.IS_REACT_ACT_ENVIRONMENT;
  environment.IS_REACT_ACT_ENVIRONMENT = true;
  const onPrint = vi.fn();

  function PrintHarness() {
    const [adjustment, setAdjustment] = useState<PrintAdjustment | null>(null);
    const [copies, setCopies] = useState(1);
    const submitFormRef = useRef<HTMLFormElement>(null);
    useKeyboardShortcuts({
      onPrint: () => submitFormRef.current?.requestSubmit(),
      onNextTemplate: () => {},
      onToggleShortcutsModal: () => {},
      isModalOpen: false,
      onCloseModal: () => {},
    });
    return (
      <Imprimir template={{ ...createBlankTemplateDefinition(), render: () => null }} printerName=""
        source={{ name: 'pedidos.csv', columns: ['pedido'], rows: [['A'], ['B'], ['C'], ['D']] }}
        useSource canUseSource submitFormRef={submitFormRef} copies={copies} count={1} disabled={false} onCopies={setCopies}
        onUseSource={vi.fn()} onChooseModel={vi.fn()} onPrinters={vi.fn()} onData={vi.fn()}
        adjustment={adjustment} onAdjustment={setAdjustment} mediaSettings={<p>Opções de mídia</p>}
        calibrationSettings={<p>Opções de calibração</p>} onPrint={onPrint}
        renderPreview={(index) => <output>Prévia do registro {(index ?? 0) + 1}</output>} />
    );
  }

  const button = (name: string) => [...container.querySelectorAll('button')]
    .find((element) => (element.getAttribute('aria-label') ?? element.textContent?.trim()) === name)!;
  const numberField = (name: string) => [...container.querySelectorAll('label')]
    .find((label) => label.querySelector('span')?.textContent === name)!.querySelector('input')!;
  const setNumber = (name: string, value: string) => {
    const input = numberField(name);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    act(() => input.dispatchEvent(new Event('input', { bubbles: true })));
  };
  const click = (name: string) => act(() => button(name).click());
  document.body.append(container);
  try {
    act(() => root.render(<PrintHarness />));

    setNumber('Cópias por registro', '2');
    setNumber('Primeiro registro', '2');
    setNumber('Último registro', '3');
    click('Próximo registro');

    click('Ajustar mídia');
    expect(button('Ajustar mídia').getAttribute('aria-expanded')).toBe('true');
    expect(container.textContent).toContain('Opções de mídia');
    click('Calibrar');
    expect(button('Ajustar mídia').getAttribute('aria-expanded')).toBe('false');
    expect(container.textContent).not.toContain('Opções de mídia');
    expect(container.textContent).toContain('Opções de calibração');

    click('Calibrar');
    expect(container.textContent).not.toContain('Opções de calibração');
    expect(container.textContent).toContain('Prévia do registro 3');
    expect(numberField('Cópias por registro').value).toBe('2');
    expect(numberField('Primeiro registro').value).toBe('2');
    expect(numberField('Último registro').value).toBe('3');
    click('Imprimir 4 etiquetas');
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, cancelable: true })));
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', metaKey: true, cancelable: true })));
    expect(onPrint.mock.calls).toEqual(Array.from({ length: 3 }, () => [{ copies: 2, start: 2, end: 3 }]));
  } finally {
    act(() => root.unmount());
    container.remove();
    environment.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});
