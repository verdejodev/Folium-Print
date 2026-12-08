import { describe, expect, it } from 'vitest';
import { cn } from '../cn';

describe('cn', () => {
  it('combina classes condicionais ignorando valores falsy', () => {
    const isActive = true;
    const isDisabled = false;
    expect(cn('a', isDisabled && 'b', undefined, null, isActive && 'c')).toBe('a c');
  });

  it('resolve conflitos de utilitários Tailwind preservando o último', () => {
    expect(cn('px-2 py-1 text-xs', 'px-4 text-sm')).toBe('py-1 px-4 text-sm');
  });
});
