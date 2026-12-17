import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { PrivacySettingsModal } from '../PrivacySettingsModal';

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

describe('Hold-to-confirm em PrivacySettingsModal', () => {
  it('cancela a exclusão se soltar antes de 1500ms e executa apenas ao segurar o tempo completo', () => {
    vi.useFakeTimers();
    const onDataPurged = vi.fn();
    const showToast = vi.fn();
    const onClose = vi.fn();

    try {
      withRoot((_host, root) => {
        act(() => {
          root.render(
            <PrivacySettingsModal
              isOpen
              onClose={onClose}
              showToast={showToast}
              onDataPurged={onDataPurged}
            />,
          );
        });

        const armBtn = Array.from(document.body.querySelectorAll('button')).find((el) =>
          el.textContent?.includes('Restaurar Padrões de Fábrica'),
        );
        expect(armBtn).toBeDefined();

        act(() => {
          armBtn!.click();
        });

        const holdBtn = Array.from(document.body.querySelectorAll('button')).find((el) =>
          el.textContent?.includes('Segure para confirmar exclusão'),
        );
        expect(holdBtn).toBeDefined();

        // Soltar cedo (600ms) NÃO deve confirmar exclusão
        act(() => {
          holdBtn!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
        });
        expect(holdBtn!.getAttribute('data-holding')).toBe('true');

        act(() => {
          vi.advanceTimersByTime(600);
          holdBtn!.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
          vi.advanceTimersByTime(1200);
        });
        expect(onDataPurged).not.toHaveBeenCalled();

        // Segurar por 1500ms completos confirma a exclusão definitiva
        act(() => {
          holdBtn!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
        });
        act(() => {
          vi.advanceTimersByTime(1500);
        });

        expect(onDataPurged).toHaveBeenCalledTimes(1);
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
