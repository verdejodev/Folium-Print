import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { App } from '../../App';
import { createBlankTemplateDefinition } from '../../domain/template/templateFactory';
import { saveCustomTemplate } from '../../utils/customTemplatesStorage';

it('selects and imports models from the print catalog without returning to the editor', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previous = env.IS_REACT_ACT_ENVIRONMENT;
  env.IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
    matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }));
  const onRouteSync = vi.fn();

  function click(text: string) {
    const button = [...document.querySelectorAll('button')].find((button) => button.textContent?.includes(text));
    expect(button, text).toBeDefined();
    act(() => button?.click());
  }

  try {
    const original = createBlankTemplateDefinition('thermal', 'Modelo original');
    saveCustomTemplate(original);
    saveCustomTemplate(createBlankTemplateDefinition('thermal', 'Modelo alternativo'));
    await act(async () => root.render(<App initialView="print" initialTemplateId={original.id} onRouteSync={onRouteSync} />));

    click('Impressoras');
    expect(onRouteSync.mock.lastCall?.[0]).toBe('printers');
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, cancelable: true })));
    expect(onRouteSync.mock.lastCall?.[0]).toBe('print');

    click('Trocar modelo');
    const alternate = [...document.querySelectorAll('button')].find((button) => button.textContent?.includes('Modelo alternativo'));
    expect(alternate?.textContent).toContain('Usar na tiragem');
    act(() => alternate?.click());
    expect(host.querySelector('main h3')?.textContent).toBe('Modelo alternativo');
    expect(onRouteSync.mock.lastCall?.[0]).toBe('print');

    click('Trocar modelo');
    const input = host.querySelector('input[type="file"]')!;
    const definition = createBlankTemplateDefinition('thermal', 'Modelo importado');
    Object.defineProperty(input, 'files', { value: [new File([JSON.stringify(definition)], 'modelo.json')] });
    await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
    expect(host.querySelector('main h3')?.textContent).toBe('Modelo importado');
    expect(onRouteSync.mock.lastCall?.[0]).toBe('print');
  } finally {
    act(() => root.unmount());
    host.remove();
    window.localStorage.clear();
    vi.unstubAllGlobals();
    env.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});
