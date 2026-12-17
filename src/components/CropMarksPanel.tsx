import React, { useId } from 'react';
import { Switch } from 'radix-ui';
import { CropMarkSettings } from '../types/template';
import { Scissors, Target, Grid } from 'lucide-react';
import styles from '../styles/inspector.module.css';

interface CropMarksPanelProps {
  settings: CropMarkSettings;
  onChangeSettings: (settings: CropMarkSettings) => void;
  hasGrid?: boolean;
}

export const CropMarksPanel: React.FC<CropMarksPanelProps> = ({
  settings,
  onChangeSettings,
  hasGrid = false,
}) => {
  const regMarksId = useId();
  const gridMarksId = useId();
  const markLengthId = useId();

  const handleToggleEnabled = (enabled: boolean) => {
    onChangeSettings({ ...settings, enabled });
  };

  const handleUpdate = (partial: Partial<CropMarkSettings>) => {
    onChangeSettings({ ...settings, ...partial });
  };

  return (
    <div className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>
          <Scissors size={14} strokeWidth={2} aria-hidden="true" />
          <span>Marcas de Corte</span>
        </h2>
        <Switch.Root
          checked={settings.enabled}
          onCheckedChange={handleToggleEnabled}
          aria-label="Ativar marcas de corte"
          className="fp-switch"
        >
          <Switch.Thumb className="fp-switch-thumb" />
        </Switch.Root>
      </div>

      {settings.enabled ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className={styles.fieldRow}>
            <div className={styles.fieldHead}>
              <span style={{ fontSize: '11.5px', color: 'var(--foreground-secondary)', fontWeight: 500 }}>
                Sangria (Bleed)
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 600 }}>
                {settings.bleedMm} mm
              </span>
            </div>
            <div role="group" aria-label="Sangria (Bleed)" className={styles.grid4}>
              {[0, 1.5, 2, 3].map((val) => (
                <button
                  key={val}
                  type="button"
                  aria-pressed={settings.bleedMm === val}
                  onClick={() => handleUpdate({ bleedMm: val })}
                  className={`btn-tactile fp-btn ${settings.bleedMm === val ? 'fp-btn--primary' : 'fp-btn--secondary'}`}
                  style={{ fontSize: '11px', padding: '5px 4px' }}
                >
                  {val === 0 ? 'Sem sangria' : `${val} mm`}
                </button>
              ))}
            </div>
            <p className={styles.helperText}>
              A sangria expande a área de segurança para que o corte na guilhotina mecânica não deixe filetes brancos.
            </p>
          </div>

          <div
            className={styles.cardSubtle}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px' }}
          >
            <label htmlFor={regMarksId} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', flex: 1 }}>
              <Target size={15} style={{ color: 'var(--foreground-muted)' }} aria-hidden="true" />
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--foreground-primary)' }}>
                  Alvos de Registro
                </div>
                <div style={{ fontSize: '11px', color: 'var(--foreground-muted)' }}>
                  Cruzetas nos eixos centrais
                </div>
              </div>
            </label>
            <input
              id={regMarksId}
              type="checkbox"
              checked={settings.showRegistrationMarks}
              onChange={(e) => handleUpdate({ showRegistrationMarks: e.target.checked })}
              style={{ width: '15px', height: '15px', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
            />
          </div>

          {hasGrid && (
            <div
              className={styles.cardSubtle}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px' }}
            >
              <label htmlFor={gridMarksId} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', flex: 1 }}>
                <Grid size={15} style={{ color: 'var(--foreground-muted)' }} aria-hidden="true" />
                <div>
                  <div style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--foreground-primary)' }}>
                    Marcas na Grade Interna
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--foreground-muted)' }}>
                    Traços entre cada etiqueta/cartão
                  </div>
                </div>
              </label>
              <input
                id={gridMarksId}
                type="checkbox"
                checked={settings.showGridMarks}
                onChange={(e) => handleUpdate({ showGridMarks: e.target.checked })}
                style={{ width: '15px', height: '15px', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
              />
            </div>
          )}

          <div className={styles.fieldRow}>
            <div className={styles.fieldHead}>
              <label htmlFor={markLengthId} style={{ fontSize: '11.5px', color: 'var(--foreground-secondary)', fontWeight: 500 }}>
                Tamanho do Traço
              </label>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--foreground-muted)' }}>
                {settings.markLengthMm} mm
              </span>
            </div>
            <input
              id={markLengthId}
              type="range"
              min={2}
              max={8}
              step={1}
              value={settings.markLengthMm}
              onChange={(e) => handleUpdate({ markLengthMm: Number(e.target.value) })}
              style={{ width: '100%', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
            />
          </div>
        </div>
      ) : (
        <div className={styles.cardSubtle} style={{ borderStyle: 'dashed', textAlign: 'center' }}>
          <p className={styles.helperText}>
            Marcas de corte desativadas. Ative a chave acima para incluir linhas guia de corte e cruzetas de registro.
          </p>
        </div>
      )}
    </div>
  );
};
