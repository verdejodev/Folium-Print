import React, { useId } from 'react';
import { ColorAdjustments, ColorMode } from '../types/template';
import { Palette, RotateCcw, Sparkles } from 'lucide-react';
import styles from '../styles/inspector.module.css';

interface ColorSettingsPanelProps {
  adjustments: ColorAdjustments;
  onChangeAdjustments: (adjustments: ColorAdjustments) => void;
}

export const ColorSettingsPanel: React.FC<ColorSettingsPanelProps> = ({
  adjustments,
  onChangeAdjustments,
}) => {
  const modeLabelId = useId();
  const brightnessId = useId();
  const contrastId = useId();
  const saturationId = useId();

  const handleModeChange = (mode: ColorMode) => {
    onChangeAdjustments({ ...adjustments, mode });
  };

  const handleSliderChange = (key: keyof Omit<ColorAdjustments, 'mode'>, value: number) => {
    onChangeAdjustments({ ...adjustments, [key]: value });
  };

  const handleReset = () => {
    onChangeAdjustments({ mode: 'rgb', brightness: 0, contrast: 0, saturation: 0 });
  };

  const applyPreset = (preset: { brightness: number; contrast: number; saturation: number; mode?: ColorMode }) => {
    onChangeAdjustments({ ...adjustments, ...preset });
  };

  const isDefault =
    adjustments.mode === 'rgb' &&
    adjustments.brightness === 0 &&
    adjustments.contrast === 0 &&
    adjustments.saturation === 0;

  return (
    <div className={styles.section}>
      <div className={styles.sectionHead}>
        <h3 className={styles.sectionTitle}>
          <Palette size={14} strokeWidth={2} aria-hidden="true" />
          <span>Perfil &amp; Ajustes de Cor</span>
        </h3>
        <button
          type="button"
          onClick={handleReset}
          disabled={isDefault}
          className="btn-tactile fp-btn fp-btn--ghost"
          style={{ padding: '4px 8px', fontSize: '11px' }}
          title="Restaurar valores padrão de cor"
        >
          <RotateCcw size={12} aria-hidden="true" />
          <span>Restaurar</span>
        </button>
      </div>

      <div className={styles.fieldRow}>
        <span id={modeLabelId} style={{ fontSize: '11px', fontWeight: 500, color: 'var(--foreground-secondary)' }}>
          Espaço / Perfil de Cor
        </span>
        <div role="group" aria-labelledby={modeLabelId} className={styles.segmented} style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
          <button
            type="button"
            aria-pressed={adjustments.mode === 'rgb'}
            onClick={() => handleModeChange('rgb')}
            className={`btn-tactile ${styles.segBtn} ${adjustments.mode === 'rgb' ? styles.segBtnActive : ''}`}
            style={{ flexDirection: 'column', padding: '6px 8px', gap: '2px' }}
          >
            <span style={{ fontWeight: 600 }}>RGB Padrão</span>
            <span style={{ fontSize: '11px', color: 'var(--foreground-secondary)' }}>Telas e Digital</span>
          </button>
          <button
            type="button"
            aria-pressed={adjustments.mode === 'cmyk-simulated'}
            onClick={() => handleModeChange('cmyk-simulated')}
            className={`btn-tactile ${styles.segBtn} ${adjustments.mode === 'cmyk-simulated' ? styles.segBtnAccent : ''}`}
            style={{ flexDirection: 'column', padding: '6px 8px', gap: '2px' }}
          >
            <span style={{ fontWeight: 600 }}>CMYK Simulado</span>
            <span style={{ fontSize: '11px', color: adjustments.mode === 'cmyk-simulated' ? 'var(--accent-text)' : 'var(--foreground-secondary)' }}>
              Impressão gráfica (Offset)
            </span>
          </button>
        </div>

        {adjustments.mode === 'cmyk-simulated' && (
          <div
            style={{
              padding: '8px 10px',
              background: 'var(--accent-soft-bg)',
              border: '1px solid var(--accent-soft-border)',
              borderRadius: '6px',
              fontSize: '11px',
              color: 'var(--foreground-primary)',
              lineHeight: 1.4,
            }}
          >
            <strong>Modo Gráfico Ativo:</strong> simula a compressão de gama de tintas de impressão CMYK e
            compensação de ganho de ponto para evitar cores fora do alcance de impressão.
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div className={styles.fieldRow}>
          <div className={styles.fieldHead}>
            <label htmlFor={brightnessId} style={{ fontSize: '11.5px', color: 'var(--foreground-secondary)', fontWeight: 500 }}>
              Brilho
            </label>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--foreground-muted)' }}>
              {adjustments.brightness > 0 ? `+${adjustments.brightness}` : adjustments.brightness}%
            </span>
          </div>
          <input
            id={brightnessId}
            type="range"
            min={-50}
            max={50}
            step={1}
            value={adjustments.brightness}
            onChange={(e) => handleSliderChange('brightness', Number(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
          />
        </div>

        <div className={styles.fieldRow}>
          <div className={styles.fieldHead}>
            <label htmlFor={contrastId} style={{ fontSize: '11.5px', color: 'var(--foreground-secondary)', fontWeight: 500 }}>
              Contraste
            </label>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--foreground-muted)' }}>
              {adjustments.contrast > 0 ? `+${adjustments.contrast}` : adjustments.contrast}%
            </span>
          </div>
          <input
            id={contrastId}
            type="range"
            min={-50}
            max={50}
            step={1}
            value={adjustments.contrast}
            onChange={(e) => handleSliderChange('contrast', Number(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
          />
        </div>

        <div className={styles.fieldRow}>
          <div className={styles.fieldHead}>
            <label htmlFor={saturationId} style={{ fontSize: '11.5px', color: 'var(--foreground-secondary)', fontWeight: 500 }}>
              Saturação
            </label>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--foreground-muted)' }}>
              {adjustments.saturation > 0 ? `+${adjustments.saturation}` : adjustments.saturation}%
            </span>
          </div>
          <input
            id={saturationId}
            type="range"
            min={-50}
            max={50}
            step={1}
            value={adjustments.saturation}
            onChange={(e) => handleSliderChange('saturation', Number(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
          />
        </div>
      </div>

      <div className={styles.fieldRow}>
        <div className={styles.sectionTitle} style={{ fontSize: '11px' }}>
          <Sparkles size={12} aria-hidden="true" />
          <span>Presets Rápidos de Impressão</span>
        </div>
        <div className={styles.grid3}>
          <button
            type="button"
            aria-pressed={adjustments.mode === 'rgb' && adjustments.brightness === -5 && adjustments.contrast === 20 && adjustments.saturation === 0}
            onClick={() => applyPreset({ mode: 'rgb', brightness: -5, contrast: 20, saturation: 0 })}
            className="btn-tactile fp-btn fp-btn--secondary"
            style={{ fontSize: '11px', padding: '6px 8px' }}
          >
            Preto Nítido
          </button>
          <button
            type="button"
            aria-pressed={adjustments.mode === 'rgb' && adjustments.brightness === 15 && adjustments.contrast === -10 && adjustments.saturation === -25}
            onClick={() => applyPreset({ mode: 'rgb', brightness: 15, contrast: -10, saturation: -25 })}
            className="btn-tactile fp-btn fp-btn--secondary"
            style={{ fontSize: '11px', padding: '6px 8px' }}
          >
            Econômico
          </button>
          <button
            type="button"
            aria-pressed={adjustments.mode === 'cmyk-simulated' && adjustments.brightness === 0 && adjustments.contrast === 12 && adjustments.saturation === 25}
            onClick={() => applyPreset({ brightness: 0, contrast: 12, saturation: 25, mode: 'cmyk-simulated' })}
            className="btn-tactile fp-btn fp-btn--secondary"
            style={{ fontSize: '11px', padding: '6px 8px' }}
          >
            Gráfica Viva
          </button>
        </div>
      </div>
    </div>
  );
};
