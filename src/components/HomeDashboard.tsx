import { useState } from 'react';
import { AlertDialog } from 'radix-ui';
import { motion } from 'motion/react';
import { Plus, Upload, ArrowRight, Trash2, Copy } from 'lucide-react';
import type { Template } from '../types/template';
import { LabelMiniature } from './LabelMiniature';
import styles from './HomeDashboard.module.css';

interface HomeDashboardProps {
  currentTemplate: Template | null;
  templates: Template[];
  onCreateTemplate: () => void;
  onSelectTemplate: (templateId: string) => void;
  onImportFile: () => void;
  onDeleteCustomTemplate: (templateId: string) => void;
  onDuplicateTemplate: (template: Template) => void;
}

export function HomeDashboard({
  currentTemplate,
  templates,
  onCreateTemplate,
  onSelectTemplate,
  onImportFile,
  onDeleteCustomTemplate,
  onDuplicateTemplate,
}: HomeDashboardProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const templateToDelete = templates.find((template) => template.id === confirmDeleteId);

  return (
    <>
      <AlertDialog.Root open={!!confirmDeleteId} onOpenChange={(open) => { if (!open) setConfirmDeleteId(null); }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fp-dialog-overlay" />
          <div className="fp-dialog-positioner">
            <AlertDialog.Content asChild>
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                className={`fp-dialog-content ${styles.alertContent}`}
              >
                <AlertDialog.Title className={styles.alertTitle}>Excluir modelo?</AlertDialog.Title>
                <AlertDialog.Description className={styles.alertDesc}>
                  Excluir “{templateToDelete?.name}” do armazenamento local? Esta ação não pode ser desfeita.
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
              </motion.div>
            </AlertDialog.Content>
          </div>
        </AlertDialog.Portal>
      </AlertDialog.Root>

      <div className={styles.listHeader}>
        {templates.length === 0 && (
          <button type="button" className="btn-tactile fp-btn fp-btn--primary" onClick={onCreateTemplate}>
            <Plus size={14} aria-hidden="true" />
            Criar etiqueta
          </button>
        )}
        <button type="button" className="btn-tactile fp-btn fp-btn--secondary" onClick={onImportFile}>
          <Upload size={14} aria-hidden="true" />
          Importar arquivo
        </button>
      </div>

      <div className={styles.cardsGrid}>
        {templates.map((template) => {
          const isCurrent = currentTemplate?.id === template.id;
          const fieldCount = template.fields?.length || 0;
          const widthMm = template.dimensions?.widthMm ?? 80;
          const heightMm = template.dimensions?.heightMm ?? 50;

          return (
            <article
              key={template.id}
              className={`hover-lift ${styles.templateCard} ${isCurrent ? styles.templateCardActive : ''}`}
            >
              <button
                type="button"
                onClick={() => onSelectTemplate(template.id)}
                className={styles.cardMainBtn}
              >
                <div className={styles.cardTop}>
                  <LabelMiniature template={template} variant="card" />
                  <div className={styles.cardMeta}>
                    <div className={styles.cardTitleRow}>
                      <h3 className={styles.cardName}>{template.name}</h3>
                      {isCurrent && <span className="fp-badge fp-badge--accent">Em edição</span>}
                    </div>
                    <span className={styles.cardDim}>
                      {widthMm} × {heightMm} mm
                    </span>
                  </div>
                </div>

                <div className={styles.cardFooter}>
                  <span className={styles.fieldCount}>
                    {fieldCount} {fieldCount === 1 ? 'campo' : 'campos'}
                  </span>
                  <span className={`${styles.openIndicator} ${isCurrent ? styles.openIndicatorActive : ''}`}>
                    <span>{isCurrent ? 'Continuar editando' : 'Abrir'}</span>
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
                    aria-label={`Duplicar modelo ${template.name}`}
                  >
                    <Copy size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(template.id)}
                    className={`btn-tactile ${styles.cardActionBtn} ${styles.cardActionDelete}`}
                    title="Excluir modelo salvo"
                    aria-label={`Excluir modelo ${template.name}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
