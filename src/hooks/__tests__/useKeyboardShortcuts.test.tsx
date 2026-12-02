import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useKeyboardShortcuts } from '../useKeyboardShortcuts';

let container: HTMLDivElement;
let root: Root;

function Harness({ onToggleShortcutsModal }: { onToggleShortcutsModal: () => void }) {
  useKeyboardShortcuts({
    onPrint: vi.fn(),
    onNextTemplate: vi.fn(),
    onToggleShortcutsModal,
    isModalOpen: false,
    onCloseModal: vi.fn(),
  });
  return <input aria-label="Campo" />;
}

describe('useKeyboardShortcuts', () => {
  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('does not trigger shortcuts modal on "?" or F1 when focus is inside an input', () => {
    const onToggleShortcutsModal = vi.fn();
    act(() => root.render(<Harness onToggleShortcutsModal={onToggleShortcutsModal} />));

    const input = container.querySelector('input')!;
    input.focus();

    input.dispatchEvent(new KeyboardEvent('keydown', { key: '?', shiftKey: true, bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'F1', bubbles: true }));
    expect(onToggleShortcutsModal).not.toHaveBeenCalled();

    input.blur();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F1', bubbles: true }));
    expect(onToggleShortcutsModal).toHaveBeenCalledTimes(1);
  });
});
