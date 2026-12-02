import React, { useState, useRef } from 'react';
import { AlertDialog } from 'radix-ui';
import { motion } from 'motion/react';
import { Plus, Upload, ArrowRight, Trash2, Copy, FolderOpen } from 'lucide-react';
import { Template, CustomTemplateDefinition } from '../types/template';
import { useTemplateImport } from '../hooks/useTemplateImport';
import { LabelMiniature } from './LabelMiniature';
import styles from './HomeDashboard.module.css';

interface HomeDashboardProps {
  currentTemplate: Template | null;
  customTemplates: Template[];
  builtInTemplates?: Template[];
  onSelectTemplate: (templateId: string) => void;
  onOpenCreateModal: () => void;
  onImportTemplate: (templateDef: CustomTemplateDefinition) => void;
  onDeleteCustomTemplate: (templateId: string) => void;
  onDuplicateTemplate: (template: Template) => void;
  onReturnToEditor: () => void;
  showToast: (message: string) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  currentTemplate,
  customTemplates,
  onSelectTemplate,
  onOpenCreateModal,
  onImportTemplate,
  onDeleteCustomTemplate,
  onDuplicateTemplate,
  onReturnToEditor,
  showToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleFileProcess = useTemplateImport({
    onImportSuccess: onImportTemplate,
    showToast,
  });

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileProcess(file);
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileProcess(file);
  };

  const templateToDelete = customTemplates.find((t) => t.id === confirmDeleteId);

  return (
    <div
      className={styles.container}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".folium,.json,.svg,.html,.htm"
        aria-label="Selecionar arquivo de modelo para importar"
        style={{ display: 'none' }}
        onChange={handleFileInputChange}
      />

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

      {isDraggingFile && (
        <div className={styles.dropOverlay}>
          <div className={styles.dropCard}>
            <Upload size={40} strokeWidth={1.75} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
            <h3 className={styles.emptyTitle}>Solte seu arquivo de modelo aqui</h3>
            <p className={styles.emptyDesc}>Formatos aceitos: .folium, .json, .svg, .html</p>
          </div>
        </div>
      )}

      <div className={styles.inner}>
        <div>
          <h1 className={styles.heroTitle}>Início</h1>
          <p className={styles.heroSub}>
            Crie novas etiquetas, importe layouts ou continue de onde parou.
          </p>
        </div>

        <div>
          <h2 className={styles.sectionLabel}>Ações Rápidas</h2>
          <div className={styles.quickGrid}>
            <button
              type="button"
              onClick={onOpenCreateModal}
              className={`btn-tactile hover-lift ${styles.quickCard}`}
            >
              <div className={styles.quickIcon}>
                <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
              </div>
              <div>
                <h3 className={styles.quickTitle}>
                  <span>Novo Modelo Personalizado</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </h3>
                <p className={styles.quickDesc}>
                  Configure dimensões em milímetros, códigos de barras e campos do zero.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`btn-tactile hover-lift ${styles.quickCard}`}
            >
              <div className={`${styles.quickIcon} ${styles.quickIconNeutral}`}>
                <Upload size={18} strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <h3 className={styles.quickTitle}>
                  <span>Importar Arquivo de Modelo</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </h3>
                <p className={styles.quickDesc}>
                  Carregue arquivos .folium, .json, .svg ou .html locais.
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className={styles.listSection}>
          <div className={styles.listHeader}>
            <div className={styles.listTitleGroup}>
              <h2 className={styles.listTitle}>Modelos Salvos</h2>
              <span className="fp-badge">{customTemplates.length}</span>
            </div>
            <span className={styles.listPrivacy}>
              Armazenados localmente com segurança no seu navegador
            </span>
          </div>

          {customTemplates.length > 0 ? (
            <div className={styles.cardsGrid}>
              {customTemplates.map((template) => {
                const isCurrent = currentTemplate?.id === template.id;
                const fieldCount = template.fields?.length || 0;
                const widthMm = template.dimensions?.widthMm ?? 80;
                const heightMm = template.dimensions?.heightMm ?? 50;

                const handleClick = () => {
                  if (isCurrent) onReturnToEditor();
                  else onSelectTemplate(template.id);
                };

                return (
                  <article
                    key={template.id}
                    className={`hover-lift ${styles.templateCard} ${isCurrent ? styles.templateCardActive : ''}`}
                  >
                    <button
                      type="button"
                      onClick={handleClick}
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
                  </article>
                );
              })}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>
                <FolderOpen size={20} strokeWidth={1.6} aria-hidden="true" />
              </div>
              <div>
                <h3 className={styles.emptyTitle}>Nenhum modelo salvo ainda</h3>
                <p className={styles.emptyDesc}>
                  Comece criando uma etiqueta em branco sob medida ou importe um arquivo existente (.folium, .json, .svg ou .html).
                </p>
              </div>
              <div className={styles.emptyActions}>
                <button
                  type="button"
                  onClick={onOpenCreateModal}
                  className="btn-tactile fp-btn fp-btn--primary"
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>Criar Primeiro Modelo</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-tactile fp-btn fp-btn--secondary"
                >
                  <Upload size={14} aria-hidden="true" />
                  <span>Importar Arquivo</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
