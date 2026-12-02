import React from 'react';
import { FontWeightOption } from '../types/template';
import { FONT_WEIGHT_PRESETS } from '../utils/fontUtils';
import styles from '../styles/inspector.module.css';

interface FontWeightControlProps {
  value?: FontWeightOption;
  onChange: (weight: FontWeightOption) => void;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

export const FontWeightControl: React.FC<FontWeightControlProps> = ({
  value = 'normal',
  onChange,
  size = 'sm',
  disabled = false,
  className = '',
  ariaLabel = 'Selecionar peso da fonte',
}) => {
  const normalizedValue: FontWeightOption =
    value === 'bolder' ? 'extra-bold' : value || 'normal';
  const isSmall = size === 'sm';

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`${styles.segmented} ${className}`}
      style={disabled ? { opacity: 0.4, pointerEvents: 'none' } : undefined}
    >
      {FONT_WEIGHT_PRESETS.map((preset) => {
        const isSelected = normalizedValue === preset.id;

        return (
          <button
            key={preset.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={disabled}
            title={preset.title}
            onClick={() => onChange(preset.id)}
            style={{
              fontWeight: preset.numericWeight,
              height: isSmall ? '20px' : '28px',
              minWidth: isSmall ? '22px' : '28px',
              padding: isSmall ? '0 6px' : '0 10px',
              fontSize: isSmall ? '10px' : '12px',
            }}
            className={`btn-tactile ${styles.segBtn} ${isSelected ? styles.segBtnActive : ''}`}
          >
            {preset.label}
          </button>
        );
      })}
    </div>
  );
};
