import React from 'react';
import { CheckCircle2, Save } from 'lucide-react';

interface TemplatePersistenceFooterProps {
  hasUnsavedChanges: boolean;
  isCustom: boolean;
  onSaveTemplate: () => void;
}

export const TemplatePersistenceFooter: React.FC<TemplatePersistenceFooterProps> = ({
  hasUnsavedChanges,
  isCustom,
  onSaveTemplate,
}) => {
  return (
    <div
      style={{
        padding: '12px',
        borderTop: '1px solid var(--border-default)',
        background: 'var(--surface-elevated)',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px' }}>
        <span style={{ color: 'var(--foreground-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          {hasUnsavedChanges ? (
            <>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--feedback-warning)' }} />
              <span style={{ color: 'var(--feedback-warning)', fontWeight: 500 }}>
                Não foi possível salvar. Tente novamente.
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 size={14} style={{ color: 'var(--feedback-success)' }} aria-hidden="true" />
              <span style={{ color: 'var(--feedback-success)' }}>Salvo automaticamente</span>
            </>
          )}
        </span>

        {!isCustom && <span className="fp-badge fp-badge--accent">Nativo Protegido</span>}
      </div>

      <button
        type="button"
        onClick={onSaveTemplate}
        className={`btn-tactile fp-btn ${hasUnsavedChanges ? 'fp-btn--accent' : 'fp-btn--secondary'}`}
        style={{ width: '100%' }}
      >
        <Save size={14} aria-hidden="true" />
        <span>{hasUnsavedChanges ? 'Tentar salvar novamente' : 'Salvar agora'}</span>
      </button>
    </div>
  );
};
