import { describe, it, expect, beforeEach } from 'vitest';
import {
  detectPotentialPII,
  maskPIIString,
  sanitizeTemplateDefinition,
  auditLocalStorage,
  exportFoliumBackup,
  importFoliumBackup,
  purgeAllFoliumData,
} from '../sanitization';
import { CustomTemplateDefinition } from '../../types/template';

describe('sanitization & LGPD utilities', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('detects and masks CPF, email, phone, and CEP', () => {
    expect(detectPotentialPII('123.456.789-00')).toBe(true);
    expect(detectPotentialPII('joao@empresa.com.br')).toBe(true);
    expect(detectPotentialPII('(11) 98765-4321')).toBe(true);
    expect(detectPotentialPII('01310-100')).toBe(true);
    expect(detectPotentialPII('Produto SKU 99')).toBe(false);

    expect(maskPIIString('CPF 123.456.789-00')).toContain('000.***.***-00');
    expect(maskPIIString('Email: a@b.com')).toContain('usuario@exemplo.com.br');
  });

  it('sanitizes custom template defaultValues containing PII', () => {
    const def: CustomTemplateDefinition = {
      id: 't1',
      name: 'Teste',
      category: 'thermal',
      description: 'Desc',
      dimensions: { widthMm: 50, heightMm: 30, orientation: 'landscape' },
      fields: [
        { key: 'doc', label: 'CPF', type: 'text', required: true, defaultValue: '123.456.789-00' },
        { key: 'sku', label: 'SKU', type: 'text', required: true, defaultValue: 'SKU-100' },
      ],
    };

    const { sanitized, piiCount } = sanitizeTemplateDefinition(def);
    expect(piiCount).toBe(1);
    expect(sanitized.fields[0].defaultValue).toBe('000.***.***-00');
    expect(sanitized.fields[1].defaultValue).toBe('SKU-100');
  });

  it('audits, exports, and purges both folium- and legacy folium_ keys', () => {
    localStorage.setItem('folium-color-settings', '{"mode":"rgb"}');
    localStorage.setItem('folium-printer-name', 'Zebra ZD220');
    localStorage.setItem('folium_printer_name', 'Legacy Printer');
    localStorage.setItem('other-app-key', 'keep-me');

    const report = auditLocalStorage();
    const keys = report.items.map((i) => i.key);
    expect(keys).toContain('folium-color-settings');
    expect(keys).toContain('folium-printer-name');
    expect(keys).toContain('folium_printer_name');
    expect(keys).not.toContain('other-app-key');

    const backup = JSON.parse(exportFoliumBackup());
    expect(backup.data['folium-printer-name']).toBe('Zebra ZD220');
    expect(backup.data['folium_printer_name']).toBe('Legacy Printer');
    expect(backup.data['other-app-key']).toBeUndefined();

    purgeAllFoliumData();
    expect(localStorage.getItem('folium-color-settings')).toBeNull();
    expect(localStorage.getItem('folium-printer-name')).toBeNull();
    expect(localStorage.getItem('folium_printer_name')).toBeNull();
    expect(localStorage.getItem('other-app-key')).toBe('keep-me');
  });

  it('imports valid folium-print-backup-v1 payloads while ignoring non-folium keys and rejecting invalid schemas', () => {
    const validBackup = JSON.stringify({
      _schema: 'folium-print-backup-v1',
      exportedAt: '2026-12-08T00:00:00.000Z',
      data: {
        'folium-printer-name': 'Elgin L42 Pro',
        'folium-workspace-scripts': [{ id: 's1', name: 'teste.js', code: '1+1' }],
        'malicious-other-key': 'should-be-ignored',
      },
    });

    expect(importFoliumBackup(validBackup)).toBe(2);
    expect(localStorage.getItem('folium-printer-name')).toBe('Elgin L42 Pro');
    expect(JSON.parse(localStorage.getItem('folium-workspace-scripts') || '[]')).toHaveLength(1);
    expect(localStorage.getItem('malicious-other-key')).toBeNull();

    expect(() => importFoliumBackup('{"_schema":"unknown","data":{}}')).toThrow('não reconhecido');
  });
});
