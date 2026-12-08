import { useState } from 'react';
import { AlertDialog } from 'radix-ui';
import { Plus, Upload, ArrowRight, Trash2, Copy } from 'lucide-react';
import type { Template } from '../types/template';
import { LabelMiniature } from './LabelMiniature';
import styles from './HomeDashboard.module.css';

interface HomeDashboardProps {
  currentTemplate: Template | null;
  templates: Template[];
  purpose?: 'edit' | 'print';
  onCreateTemplate: () => void;
  onSelectTemplate: (templateId: string) => void;
  onImportFile: () => void;
  onDeleteCustomTemplate: (templateId: string) => void;
  onDuplicateTemplate: (template: Template) => void;
}

export function HomeDashboard({
  currentTemplate,
  templates,
  purpose = 'edit',
  onCreateTemplate,
  onSelectTemplate,
  onImportFile,
  onDeleteCustomTemplate,
  onDuplicateTemplate,
}: HomeDashboardProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const templateToDelete = templates.find((template) => template.id === confirmDeleteId);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleTemplates = templates.filter((template) => {
    if (!normalizedQuery) return true;
    const dims = `${template.dimensions?.widthMm ?? ''}x${template.dimensions?.heightMm ?? ''}`;
    return template.name.toLowerCase().includes(normalizedQuery) || dims.includes(normalizedQuery);
  });

  return (
    <>
      <AlertDialog.Root open={!!confirmDeleteId} onOpenChange={(open) => { if (!open) setConfirmDeleteId(null); }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fp-dialog-overlay" />
          <AlertDialog.Content className={`fp-dialog-content ${styles.alertContent}`}>
              <AlertDialog.Title className={styles.alertTitle}>Excluir modelo?</AlertDialog.Title>
              <AlertDialog.Description className={styles.alertDesc}>
                Excluir “{templateToDelete?.name.trim() || 'Etiqueta sem título'}” do armazenamento local? Esta ação não pode ser desfeita.
              </AlertDialog.Description>
              <div className={styles.alertActions}>
                <AlertDialog.Cancel asChild>
                  <button type="button" className="btn-tactile fp-btn fp-btn--secondary">
                    Cancelar
                  </button>
                </AlertDialog.Cancel>
                <AlertDialog.Action asChild>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmDeleteId) onDeleteCustomTemplate(confirmDeleteId);
                      setConfirmDeleteId(null);
                    }}
                    className="btn-tactile fp-btn fp-btn--danger"
                  >
                    Excluir
                  </button>
                </AlertDialog.Action>
              </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>

      <div className={styles.listHeader}>
        <button type="button" className="btn-tactile fp-btn fp-btn--primary" onClick={onCreateTemplate}>
          <Plus size={14} aria-hidden="true" />
          {purpose === 'print' ? 'Criar etiqueta no editor' : 'Criar etiqueta'}
        </button>
        <button type="button" className="btn-tactile fp-btn fp-btn--secondary" onClick={onImportFile}>
          <Upload size={14} aria-hidden="true" />
          Importar arquivo
        </button>
        {templates.length > 0 && (
          <input
            type="search"
            enterKeyHint="search"
            aria-label="Filtrar modelos de etiquetas"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Buscar modelo..."
            className="fp-input"
            style={{ width: 'min(100%, 220px)', flex: '1 1 180px', maxWidth: '240px', marginLeft: 'auto' }}
          />
        )}
      </div>

      <div className={styles.cardsGrid}>
        {visibleTemplates.map((template) => {
          const isCurrent = currentTemplate?.id === template.id;
          const displayName = template.name.trim() || 'Etiqueta sem título';
          const fieldCount = template.fields?.length || 0;
          const widthMm = template.dimensions?.widthMm ?? 80;
          const heightMm = template.dimensions?.heightMm ?? 50;

          return (
            <article
              key={template.id}
              className={`${styles.templateCard} ${isCurrent ? styles.templateCardActive : ''}`}
            >
              <button
                type="button"
                onClick={() => onSelectTemplate(template.id)}
                className={styles.cardMainBtn}
                title={displayName}
              >
                <div className={styles.cardTop}>
                  <LabelMiniature template={template} variant="card" />
                  <div className={styles.cardMeta}>
                    <div className={styles.cardTitleRow}>
                      <h3 className={styles.cardName}>{displayName}</h3>
                      {isCurrent && <span className="fp-badge fp-badge--accent">{purpose === 'print' ? 'Na tiragem' : 'Selecionado'}</span>}
                    </div>
                    <span className={styles.cardDim}>
                      {widthMm} × {heightMm} mm
                    </span>
                  </div>
                </div>

                <div className={styles.cardFooter}>
                  <span className={styles.fieldCount}>
                    {fieldCount.toLocaleString('pt-BR')} {fieldCount === 1 ? 'campo' : 'campos'}
                  </span>
                  <span className={`${styles.openIndicator} ${isCurrent ? styles.openIndicatorActive : ''}`}>
                    <span>{purpose === 'print' ? 'Usar na tiragem' : 'Abrir no editor'}</span>
                    <ArrowRight size={12} aria-hidden="true" />
                  </span>
                </div>
              </button>

              {template.isCustom && (
                <div className={styles.cardActions}>
                  <button
                    type="button"
                    onClick={() => onDuplicateTemplate(template)}
                    className={`btn-tactile ${styles.cardActionBtn}`}
                    title="Duplicar modelo"
                    aria-label={`Duplicar modelo ${displayName}`}
                  >
                    <Copy size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(template.id)}
                    className={`btn-tactile ${styles.cardActionBtn} ${styles.cardActionDelete}`}
                    title="Excluir modelo salvo"
                    aria-label={`Excluir modelo ${displayName}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              )}
            </article>
          );
        })}
        {templates.length > 0 && visibleTemplates.length === 0 && (
          <p className={styles.emptySearch}>Nenhum modelo corresponde a &ldquo;{searchQuery}&rdquo;.</p>
        )}
      </div>
    </>
  );
}
