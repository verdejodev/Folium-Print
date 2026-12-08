import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { LivePreview } from './LandingPage';

vi.mock('gsap', () => ({ default: { registerPlugin: vi.fn() } }));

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
