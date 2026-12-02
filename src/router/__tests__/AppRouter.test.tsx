import { describe, it, expect, afterEach } from 'vitest';
import { parseRoute } from '../routerUtils';

describe('parseRoute (AppRouter)', () => {
  afterEach(() => {
    delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
  });

  it('resolves /, /modelos, /editor/:id with mode, and 404 on web', () => {
    expect(parseRoute('/', '')).toEqual({ name: 'landing' });
    expect(parseRoute('/modelos', '')).toEqual({ name: 'models' });
    expect(parseRoute('/editor', '')).toEqual({
      name: 'editor',
      templateId: undefined,
      mode: undefined,
    });
    expect(parseRoute('/editor/custom-123', '?mode=design')).toEqual({
      name: 'editor',
      templateId: 'custom-123',
      mode: 'design',
    });
    expect(parseRoute('/rota-desconhecida', '')).toEqual({ name: 'not-found' });
  });

  it('redirects / to /modelos inside Tauri desktop runtime', () => {
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
    expect(parseRoute('/', '')).toEqual({ name: 'models' });
  });
});
