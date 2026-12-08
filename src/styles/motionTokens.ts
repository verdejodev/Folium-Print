/**
 * Tokens de movimento alinhados com `src/styles/tokens.css` (Emil Kowalski).
 * Nunca defina curvas ou durações paralelas fora deste módulo.
 */
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;

export const DURATION = {
  instant: 0.12,
  snappy: 0.16,
  normal: 0.2,
  modal: 0.22,
  modalExit: 0.15,
} as const;

export const SPRING_INDICATOR = {
  type: 'spring' as const,
  duration: 0.22,
  bounce: 0,
};
