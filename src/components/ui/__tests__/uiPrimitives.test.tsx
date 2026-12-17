import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from '../index';

function withReactRoot(run: (host: HTMLDivElement, root: Root) => void): void {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previous = env.IS_REACT_ACT_ENVIRONMENT;
  env.IS_REACT_ACT_ENVIRONMENT = true;

  const originalResizeObserver = globalThis.ResizeObserver;
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  try {
    run(host, root);
  } finally {
    act(() => {
      root.unmount();
    });
    host.remove();
    env.IS_REACT_ACT_ENVIRONMENT = previous;
    globalThis.ResizeObserver = originalResizeObserver;
  }
}

describe('Primitivos UI (Base UI + Radix UI + Tailwind CSS)', () => {
  it('abre e fecha o Popover Base UI com classes Tailwind aplicadas no portal', () => {
    withReactRoot((host, root) => {
      act(() => {
        root.render(
          <Popover>
            <PopoverTrigger className="px-3 py-1.5">Abrir popover</PopoverTrigger>
            <PopoverContent className="w-60">
              <PopoverTitle>Calibração térmica</PopoverTitle>
              <PopoverDescription>Ajuste em milímetros aplicado localmente.</PopoverDescription>
              <PopoverClose>Fechar popover</PopoverClose>
            </PopoverContent>
          </Popover>,
        );
      });

      const trigger = host.querySelector('button')!;
      expect(document.body.textContent).not.toContain('Calibração térmica');

      act(() => {
        trigger.click();
      });

      const title = Array.from(document.body.querySelectorAll('*')).find(
        (el) => el.textContent === 'Calibração térmica',
      );
      expect(title).toBeDefined();

      const popup = title?.closest('[class*="bg-surface-card"]');
      expect(popup?.className).toContain('border-border-default');
      expect(popup?.className).toContain('w-60');

      const closeBtn = Array.from(document.body.querySelectorAll('button')).find(
        (el) => el.textContent === 'Fechar popover',
      )!;
      act(() => {
        closeBtn.click();
      });

      expect(document.body.textContent).not.toContain('Calibração térmica');
    });
  });

  it('abre e fecha o Dialog Radix UI com role="dialog" e classes Tailwind aplicadas', () => {
    withReactRoot((host, root) => {
      act(() => {
        root.render(
          <Dialog>
            <DialogTrigger className="px-3 py-1.5">Abrir diálogo</DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogTitle>Preferências locais</DialogTitle>
              <DialogDescription>Configurações salvas no navegador.</DialogDescription>
              <DialogClose>Fechar diálogo</DialogClose>
            </DialogContent>
          </Dialog>,
        );
      });

      const trigger = host.querySelector('button')!;
      expect(document.body.querySelector('[role="dialog"]')).toBeNull();

      act(() => {
        trigger.click();
      });

      const dialog = document.body.querySelector('[role="dialog"]');
      expect(dialog).not.toBeNull();
      expect(dialog?.textContent).toContain('Preferências locais');
      expect(dialog?.textContent).toContain('Configurações salvas no navegador.');
      expect(dialog?.className).toContain('bg-surface-card');
      expect(dialog?.className).toContain('border-border-default');
      expect(dialog?.className).toContain('max-w-md');

      const closeBtn = Array.from(dialog!.querySelectorAll('button')).find(
        (el) => el.textContent === 'Fechar diálogo',
      )!;
      act(() => {
        closeBtn.click();
      });

      expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    });
  });
});
