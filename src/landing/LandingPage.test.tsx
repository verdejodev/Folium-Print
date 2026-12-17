import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import LandingPage, { A4SheetProof, LivePreview } from './LandingPage';
import { RouterContext } from '../router/routerUtils';
import { workspacePaths } from '../router/workspacePages';

it('clears the sample barcode and associates invalid input with its explanation', () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previous = env.IS_REACT_ACT_ENVIRONMENT;
  env.IS_REACT_ACT_ENVIRONMENT = true;
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    measureText: (value: string) => ({ width: 8 * value.length }),
  } as CanvasRenderingContext2D);
  try {
    act(() => root.render(<LivePreview />));
    const field = host.querySelector<HTMLInputElement>('#fp-demo-code')!;
    const setValue = (value: string) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, value);
      act(() => field.dispatchEvent(new Event('input', { bubbles: true })));
    };
    expect(host.querySelector('.fp-demo__paper svg text')?.textContent).toBe(field.value);
    setValue('');
    expect(host.querySelector('.fp-demo__paper svg')).toBeNull();
    expect(field.getAttribute('aria-invalid')).toBeNull();
    setValue('Café');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(host.querySelector(`#${field.getAttribute('aria-describedby')}`)?.textContent).toContain('sem acento');
    expect(host.querySelector('.fp-demo__paper svg')).toBeNull();
    setValue('CAFE-01');
    expect(host.querySelector('.fp-demo__paper svg text')?.textContent).toBe('CAFE-01');
  } finally {
    act(() => root.unmount());
    canvas.mockRestore();
    env.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});

it('updates X/Y calibration offset, label size, and resets offsets to zero', () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previous = env.IS_REACT_ACT_ENVIRONMENT;
  env.IS_REACT_ACT_ENVIRONMENT = true;
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    measureText: (value: string) => ({ width: 8 * value.length }),
  } as CanvasRenderingContext2D);

  try {
    act(() => root.render(<LivePreview />));

    const offsetXInput = host.querySelector<HTMLInputElement>('#fp-demo-offset-x')!;
    const offsetYInput = host.querySelector<HTMLInputElement>('#fp-demo-offset-y')!;
    const resetBtn = host.querySelector<HTMLButtonElement>('#fp-demo-offset-reset')!;
    const sizeSelect = host.querySelector<HTMLSelectElement>('#fp-demo-size')!;
    const contentLayer = host.querySelector<HTMLDivElement>('.fp-demo__paper-content')!;

    expect(resetBtn.disabled).toBe(true);
    expect(contentLayer.style.transform).toBe('translate(0mm, 0mm)');

    const setRange = (input: HTMLInputElement, value: string) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      act(() => input.dispatchEvent(new Event('input', { bubbles: true })));
    };

    setRange(offsetXInput, '1.5');
    setRange(offsetYInput, '-2');

    expect(resetBtn.disabled).toBe(false);
    expect(contentLayer.style.transform).toBe('translate(1.5mm, -2mm)');
    expect(host.querySelector('[data-testid="fp-demo-offset-readout"]')?.textContent).toContain('+1.5 mm');
    expect(host.querySelector('[data-testid="fp-demo-offset-readout"]')?.textContent).toContain('-2.0 mm');

    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(sizeSelect, '100x50');
    act(() => sizeSelect.dispatchEvent(new Event('change', { bubbles: true })));
    expect(host.querySelector<HTMLDivElement>('.fp-demo__paper')?.style.width).toBe('100mm');
    expect(host.querySelector('.fp-demo__stage-foot')?.textContent).toContain('100 mm × 50 mm');

    act(() => resetBtn.click());
    expect(resetBtn.disabled).toBe(true);
    expect(contentLayer.style.transform).toBe('translate(0mm, 0mm)');
  } finally {
    act(() => root.unmount());
    canvas.mockRestore();
    env.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});

it('allows selecting the start position on the 3x7 A4 sheet proof', () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previous = env.IS_REACT_ACT_ENVIRONMENT;
  env.IS_REACT_ACT_ENVIRONMENT = true;

  try {
    act(() => root.render(<A4SheetProof />));

    const cells = Array.from(host.querySelectorAll<HTMLButtonElement>('.fp-a4__cell'));
    expect(cells).toHaveLength(21);
    expect(cells[4].getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('[data-testid="fp-a4-status"]')?.textContent).toBe(
      'Posição inicial: 5 · 17 de 21 etiquetas aproveitadas'
    );

    act(() => {
      cells[7].click();
    });

    expect(cells[4].getAttribute('aria-pressed')).toBe('false');
    expect(cells[4].className).toContain('fp-a4__cell--used');
    expect(cells[7].getAttribute('aria-pressed')).toBe('true');
    expect(cells[7].className).toContain('fp-a4__cell--start');
    expect(cells[8].className).toContain('fp-a4__cell--ready');
    expect(host.querySelector('[data-testid="fp-a4-status"]')?.textContent).toBe(
      'Posição inicial: 8 · 14 de 21 etiquetas aproveitadas'
    );
  } finally {
    act(() => root.unmount());
    env.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});

it('renders "Abrir app" CTAs pointing to home, spec table, and zero slop elements', () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previous = env.IS_REACT_ACT_ENVIRONMENT;
  env.IS_REACT_ACT_ENVIRONMENT = true;
  const navigate = vi.fn();
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    measureText: (value: string) => ({ width: 8 * value.length }),
  } as CanvasRenderingContext2D);

  try {
    act(() =>
      root.render(
        <RouterContext.Provider value={{ pathname: '/', search: '', route: { name: 'landing' }, navigate }}>
          <LandingPage />
        </RouterContext.Provider>
      )
    );

    const links = Array.from(host.querySelectorAll<HTMLAnchorElement>('a'));
    const openAppLinks = links.filter((link) => link.textContent?.includes('Abrir app'));
    const openEditorLinks = links.filter((link) => link.textContent?.includes('Abrir editor'));

    expect(openEditorLinks).toHaveLength(0);
    expect(openAppLinks).toHaveLength(3);
    for (const link of openAppLinks) {
      expect(link.getAttribute('href')).toBe(workspacePaths.home);
    }

    const previewLink = links.find(link => link.textContent?.includes('Testar prévia'));
    expect(previewLink?.getAttribute('href')).toBe('#editor-vivo');
    for (const link of links.filter(link => link.hash && link.getAttribute('href')?.startsWith('#'))) {
      expect(host.querySelector(link.hash)?.getAttribute('tabindex')).toBe('-1');
    }
    expect(host.querySelectorAll('#especificacoes tbody tr')).toHaveLength(5);
    expect(host.querySelectorAll('.fp-eyebrow')).toHaveLength(0);
    expect(host.querySelectorAll('.fp-bento')).toHaveLength(0);
    expect(host.querySelectorAll('.fp-specs')).toHaveLength(0);

    act(() => {
      openAppLinks[0].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    });
    expect(navigate).toHaveBeenCalledWith('/modelos');
  } finally {
    act(() => root.unmount());
    canvas.mockRestore();
    env.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});
