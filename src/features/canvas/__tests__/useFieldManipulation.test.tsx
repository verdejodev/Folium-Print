import { describe, it, expect, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useFieldManipulation } from '../useFieldManipulation';
import type { Template, TemplateField } from '../../../types/template';

const baseField: TemplateField = {
  key: 'title',
  label: 'Título',
  type: 'text',
  required: false,
  xMm: 10,
  yMm: 10,
  widthMm: 30,
  heightMm: 10,
};

const baseTemplate: Template = {
  id: 'tpl-test',
  name: 'Teste',
  description: 'Teste',
  category: 'thermal',
  dimensions: { widthMm: 100, heightMm: 50, orientation: 'landscape' },
  fields: [baseField],
  render: () => null,
};

function createPointerEvent(
  pointerId: number,
  clientX: number,
  clientY: number
): React.PointerEvent<HTMLDivElement> {
  const el = document.createElement('div');
  el.setPointerCapture = vi.fn();
  el.releasePointerCapture = vi.fn();
  el.hasPointerCapture = vi.fn(() => true);

  return {
    pointerId,
    clientX,
    clientY,
    currentTarget: el,
    stopPropagation: vi.fn(),
    preventDefault: vi.fn(),
  } as unknown as React.PointerEvent<HTMLDivElement>;
}

function mountManipulationHook(options: {
  enabled?: boolean;
  onUpdateTemplateFields?: (fields: TemplateField[]) => void;
  onCommitTemplateFields?: (fields: TemplateField[]) => void;
  onSelectField?: (key: string | null) => void;
}) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  let current!: ReturnType<typeof useFieldManipulation>;

  function Harness() {
    current = useFieldManipulation({
      template: baseTemplate,
      enabled: options.enabled,
      effectiveScale: 1,
      widthMm: 100,
      heightMm: 50,
      selectedFieldKey: 'title',
      onSelectField: options.onSelectField ?? vi.fn(),
      onUpdateTemplateFields: options.onUpdateTemplateFields,
      onCommitTemplateFields: options.onCommitTemplateFields,
    });
    return null;
  }

  let root!: Root;
  act(() => {
    root = createRoot(container);
    root.render(<Harness />);
  });

  return {
    getCurrent: () => current,
    unmount: () => {
      act(() => {
        root.unmount();
      });
      container.remove();
    },
  };
}

describe('useFieldManipulation', () => {
  it('ignora eventos de outro pointerId durante arrasto ativo (proteção multi-touch)', () => {
    const onUpdateTemplateFields = vi.fn();
    const hook = mountManipulationHook({ onUpdateTemplateFields });

    act(() => {
      hook.getCurrent().handlePointerDownBox(createPointerEvent(1, 0, 0), baseField);
    });

    act(() => {
      hook.getCurrent().handlePointerMoveBox(createPointerEvent(2, 100, 100));
    });
    expect(onUpdateTemplateFields).not.toHaveBeenCalled();

    act(() => {
      hook.getCurrent().handlePointerMoveBox(createPointerEvent(1, 40, 20));
    });
    expect(onUpdateTemplateFields).toHaveBeenCalledTimes(1);

    hook.unmount();
  });

  it('reverte alterações e encerra o gesto ao disparar handlePointerCancel', () => {
    const onUpdateTemplateFields = vi.fn();
    const onCommitTemplateFields = vi.fn();
    const hook = mountManipulationHook({
      onUpdateTemplateFields,
      onCommitTemplateFields,
    });

    act(() => {
      hook.getCurrent().handlePointerDownBox(createPointerEvent(1, 0, 0), baseField);
    });

    act(() => {
      hook.getCurrent().handlePointerMoveBox(createPointerEvent(1, 40, 20));
    });

    act(() => {
      hook.getCurrent().handlePointerCancel(createPointerEvent(1, 40, 20));
    });

    expect(hook.getCurrent().activeDraggingKey).toBeNull();
    expect(onCommitTemplateFields).not.toHaveBeenCalled();
    expect(onUpdateTemplateFields).toHaveBeenLastCalledWith(baseTemplate.fields);

    hook.unmount();
  });

  it('foca o elemento clicado para ativar Delete/setas e bloqueia arraste quando enabled=false', () => {
    const onSelectField = vi.fn();
    const hook = mountManipulationHook({
      enabled: true,
      onSelectField,
      onUpdateTemplateFields: vi.fn(),
    });
    const event = createPointerEvent(1, 0, 0);
    event.currentTarget.focus = vi.fn();

    act(() => {
      hook.getCurrent().handlePointerDownBox(event, baseField);
    });

    expect(event.currentTarget.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(onSelectField).toHaveBeenCalledWith(baseField.key);
    hook.unmount();

    const onSelectDisabled = vi.fn();
    const disabledHook = mountManipulationHook({
      enabled: false,
      onSelectField: onSelectDisabled,
      onUpdateTemplateFields: vi.fn(),
    });
    act(() => {
      disabledHook.getCurrent().handlePointerDownBox(createPointerEvent(2, 0, 0), baseField);
    });
    expect(disabledHook.getCurrent().activeDraggingKey).toBeNull();
    expect(onSelectDisabled).not.toHaveBeenCalled();
    disabledHook.unmount();
  });
});
