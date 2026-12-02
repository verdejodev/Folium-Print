import { describe, it, expect } from 'vitest';
import {
  createBlankTemplateDefinition,
  createDefaultField,
  createSafeId,
  duplicateField,
  duplicateTemplateDefinition,
} from '../templateFactory';

describe('templateFactory', () => {
  it('generates unique IDs with prefix', () => {
    const a = createSafeId('custom');
    const b = createSafeId('custom');
    expect(a).toMatch(/^custom_/);
    expect(a).not.toBe(b);
  });

  it('creates thermal and a4-sheet blank templates with valid dimensions', () => {
    const thermal = createBlankTemplateDefinition('thermal');
    expect(thermal.dimensions).toEqual({ widthMm: 100, heightMm: 50, orientation: 'landscape' });
    expect(thermal.grid).toBeUndefined();

    const sheet = createBlankTemplateDefinition('a4-sheet');
    expect(sheet.dimensions).toEqual({ widthMm: 210, heightMm: 297, orientation: 'portrait' });
    expect(sheet.grid).toBeDefined();
    expect(sheet.grid?.rows).toBe(5);
  });

  it('duplicates template and fields cleanly without mutating original', () => {
    const original = createBlankTemplateDefinition('thermal', 'Original');
    const copy = duplicateTemplateDefinition(original);
    expect(copy.id).not.toBe(original.id);
    expect(copy.name).toBe('Original (Cópia)');
    expect(copy.isCustom).toBe(true);

    const svgField = createDefaultField('svg', original);
    expect(svgField.svgContent).toContain('<svg');
    const dupField = duplicateField(svgField, original);
    expect(dupField.key).not.toBe(svgField.key);
    expect(dupField.xMm).toBe((svgField.xMm ?? 0) + 4);
  });
});
