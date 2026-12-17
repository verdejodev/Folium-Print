import { isMacPlatform } from '../infrastructure/runtime';

/**
 * Utilitário de detecção de plataforma e formatação de atalhos operacionais.
 * Evita glifos quebrados em sistemas Linux/Windows renderizando 'Ctrl+' nativo.
 */
export const isMac = isMacPlatform();

export const formatShortcut = (key: string, hasShift = false): string => {
  if (isMacPlatform()) {
    return hasShift ? `⌘⇧${key}` : `⌘${key}`;
  }
  return hasShift ? `Ctrl+Shift+${key}` : `Ctrl+${key}`;
};
