import { describe, it, expect, beforeEach } from 'vitest';
import { webSettingsStore } from '../settingsStore';

describe('webSettingsStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('migrates legacy printer key and removes empty printer names', () => {
    localStorage.setItem('folium_printer_name', 'Zebra ZD220');
    expect(webSettingsStore.getPrinterName()).toBe('Zebra ZD220');
    expect(localStorage.getItem('folium-printer-name')).toBe('Zebra ZD220');
    expect(localStorage.getItem('folium_printer_name')).toBeNull();

    webSettingsStore.setPrinterName('   ');
    expect(webSettingsStore.getPrinterName()).toBe('');
    expect(localStorage.getItem('folium-printer-name')).toBeNull();
  });

  it('persists and cleans up template offsets', () => {
    webSettingsStore.setOffset('tpl-1', { offsetX: 1.5, offsetY: -0.5 });
    expect(webSettingsStore.getOffset('tpl-1')).toEqual({ offsetX: 1.5, offsetY: -0.5 });

    webSettingsStore.removeTemplateOffset('tpl-1');
    expect(webSettingsStore.getOffset('tpl-1')).toEqual({ offsetX: 0, offsetY: 0 });
  });
});
