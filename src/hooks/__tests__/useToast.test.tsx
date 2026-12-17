import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useToast, type UseToastReturn } from '../useToast';

function mountToastHook(durationMs: number) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  let current!: UseToastReturn;

  function Harness() {
    current = useToast(durationMs);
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

describe('useToast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('dispensa a mensagem sem exigir interação após renderizar', () => {
    const hook = mountToastHook(1000);
    act(() => hook.getCurrent().showToast('Salvo'));
    act(() => { vi.advanceTimersByTime(999); });
    expect(hook.getCurrent().toastState?.message).toBe('Salvo');
    act(() => { vi.advanceTimersByTime(1); });
    expect(hook.getCurrent().toastState).toBeNull();
    hook.unmount();
  });

  it('gera IDs únicos mesmo para mensagens repetidas', () => {
    const hook = mountToastHook(2000);

    act(() => {
      hook.getCurrent().showToast('Salvo!');
    });
    const firstId = hook.getCurrent().toastState?.id;

    act(() => {
      hook.getCurrent().showToast('Salvo!');
    });
    const secondId = hook.getCurrent().toastState?.id;

    expect(firstId).toBeDefined();
    expect(secondId).toBeDefined();
    expect(secondId).not.toBe(firstId);

    hook.unmount();
  });

  it('pausa e retoma o timer com pauseToast e resumeToast', () => {
    const hook = mountToastHook(1000);

    act(() => {
      hook.getCurrent().showToast('Aviso');
    });

    act(() => {
      vi.advanceTimersByTime(600);
      hook.getCurrent().pauseToast();
    });

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(hook.getCurrent().toastState?.message).toBe('Aviso');

    act(() => {
      hook.getCurrent().resumeToast();
      vi.advanceTimersByTime(399);
    });
    expect(hook.getCurrent().toastState?.message).toBe('Aviso');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(hook.getCurrent().toastState).toBeNull();

    hook.unmount();
  });

  it('pausa automaticamente quando a aba fica oculta (visibilitychange)', () => {
    let hidden = false;
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => hidden,
    });

    const hook = mountToastHook(1000);

    act(() => {
      hook.getCurrent().showToast('Impressão enviada');
    });

    act(() => {
      vi.advanceTimersByTime(500);
      hidden = true;
      document.dispatchEvent(new Event('visibilitychange'));
    });

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(hook.getCurrent().toastState?.message).toBe('Impressão enviada');

    act(() => {
      hidden = false;
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(500);
    });
    expect(hook.getCurrent().toastState).toBeNull();

    hook.unmount();
  });
});
