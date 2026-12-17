import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { createBlankTemplateDefinition } from '../../../domain/template/templateFactory';
import { useDesignCanvasShortcuts } from '../useDesignCanvasShortcuts';

it('moves and deletes the focused field, leaving controls and dialogs alone', () => {
  const definition = createBlankTemplateDefinition();
  const [first, second] = definition.fields;
  const template = { ...definition, render: () => null };
  const onUpdateTemplateFields = vi.fn();
  const onRemoveField = vi.fn();
  const onUndo = vi.fn();

  function Harness() {
    useDesignCanvasShortcuts({
      studioMode: 'design', template, widthMm: 100, heightMm: 50, selectedField: first,
      editingInlineKey: null, isGestureActive: false, canUndo: true, canRedo: false,
      onUndo, onRemoveField, onUpdateTemplateFields, onSelectField: vi.fn(),
      onCancelGesture: vi.fn(), onCancelInlineEdit: vi.fn(),
    });
    return <>
      <button type="button">Ferramenta</button>
      <button type="button" data-editor-field-key={second.key}>Camada</button>
      <div role="dialog"><button type="button">Fechar diálogo</button></div>
    </>;
  }

  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previous = env.IS_REACT_ACT_ENVIRONMENT;
  env.IS_REACT_ACT_ENVIRONMENT = true;
  try {
    act(() => root.render(<Harness />));
    const [toolbar, layer, dialog] = host.querySelectorAll('button');
    function press(button: HTMLButtonElement, key: string, options: KeyboardEventInit = {}) {
      button.focus();
      act(() => button.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })));
    }
    press(toolbar, 'Delete');
    press(toolbar, 'ArrowRight');
    press(dialog, 'z', { ctrlKey: true });
    expect(onUpdateTemplateFields).not.toHaveBeenCalled();
    expect(onRemoveField).not.toHaveBeenCalled();
    expect(onUndo).not.toHaveBeenCalled();

    press(layer, 'ArrowRight');
    expect(onUpdateTemplateFields).toHaveBeenCalledWith([first, { ...second, xMm: (second.xMm ?? 0) + 1 }]);
    press(layer, 'Delete');
    expect(onRemoveField).toHaveBeenCalledWith(second.key);
  } finally {
    act(() => root.unmount());
    host.remove();
    env.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});
