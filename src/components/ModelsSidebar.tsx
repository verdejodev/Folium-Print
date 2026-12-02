import React, { useState, useMemo, useRef, useEffect } from 'react';
import { FileText, Plus, Search, Trash2, Pencil, Check, X } from 'lucide-react';
import { Template } from '../types/template';
import { formatShortcut } from '../utils/platform';
import { LabelMiniature } from './LabelMiniature';
import styles from './ModelsSidebar.module.css';

interface ModelsSidebarProps {
  templates: Template[];
  selectedTemplateId: string;
  isOpen: boolean;
  onSelectTemplate: (templateId: string) => void;
  onOpenCreateModal: () => void;
  onEditCustomTemplate?: (template: Template) => void;
  onDeleteCustomTemplate: (templateId: string) => void;
}

const getCategoryLabel = (category: string) => {
  switch (category) {
    case 'thermal':
      return 'Térmica';
    case 'a4-sheet':
      return 'Folha A4';
    default:
      return 'Documento';
  }
};

export const ModelsSidebar: React.FC<ModelsSidebarProps> = ({
  templates,
  selectedTemplateId,
  isOpen,
  onSelectTemplate,
  onOpenCreateModal,
  onEditCustomTemplate,
  onDeleteCustomTemplate,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (asideRef.current) {
      (asideRef.current as HTMLElement & { inert: boolean }).inert = !isOpen;
    }
  }, [isOpen]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return templates;
    return templates.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        `${t.dimensions.widthMm}x${t.dimensions.heightMm}`.includes(q)
    );
  }, [templates, searchQuery]);

  return (
    <aside
      ref={asideRef}
      aria-label="Biblioteca de Modelos"
      aria-hidden={!isOpen}
      className={`${styles.aside} ${isOpen ? styles.asideOpen : styles.asideClosed}`}
    >
      <div className={styles.inner}>
        <div className={styles.header}>
          <div className={styles.headerTitleGroup}>
            <span className={styles.headerTitle}>Biblioteca</span>
            <span className="fp-badge">{templates.length}</span>
          </div>

          <button
            type="button"
            onClick={onOpenCreateModal}
            className="btn-tactile fp-btn fp-btn--secondary"
            title="Criar novo modelo em branco"
          >
            <Plus size={14} strokeWidth={2.4} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
            <span>Novo</span>
          </button>
        </div>

        <div className={styles.searchWrap}>
          <div className={styles.searchBox}>
            <Search size={14} className={styles.searchIcon} aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar modelos..."
              aria-label="Buscar modelos por nome ou dimensão"
              className={styles.searchInput}
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className={styles.clearSearchBtn}
                aria-label="Limpar busca"
              >
                <X size={12} aria-hidden="true" />
              </button>
            ) : (
              <kbd className={`fp-kbd ${styles.searchKbd}`}>{formatShortcut('F')}</kbd>
            )}
          </div>
        </div>

        <div className={styles.list}>
          {filteredTemplates.length === 0 ? (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>
                <FileText size={18} aria-hidden="true" />
              </div>
              <div>
                <p className={styles.emptyTitle}>Nenhum modelo encontrado</p>
                <p className={styles.emptyDesc}>Crie ou importe etiquetas para sua biblioteca.</p>
              </div>
              <button
                type="button"
                onClick={onOpenCreateModal}
                className="btn-tactile fp-btn fp-btn--secondary"
              >
                <Plus size={14} strokeWidth={2.4} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
                <span>Criar Novo Modelo</span>
              </button>
            </div>
          ) : (
            filteredTemplates.map((tpl) => {
              const isSelected = tpl.id === selectedTemplateId;
              const categoryLabel = getCategoryLabel(tpl.category);

              return (
                <div
                  key={tpl.id}
                  className={`${styles.item} ${isSelected ? styles.itemSelected : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTemplate(tpl.id)}
                    className={`btn-tactile ${styles.itemBtn}`}
                  >
                    <LabelMiniature template={tpl} variant="sidebar" />

                    <div className={styles.itemBody}>
                      <span className={styles.itemName}>{tpl.name}</span>
                      <div className={styles.itemDesc}>
                        {tpl.description || 'Modelo pronto para impressão'}
                      </div>
                      <div className={styles.badges}>
                        <span className={styles.badgeNeutral}>
                          {tpl.dimensions.widthMm}×{tpl.dimensions.heightMm}mm
                        </span>
                        <span className={styles.badgeNeutral}>{categoryLabel}</span>
                        {tpl.isCustom && <span className={styles.badgeNeutral}>Personalizado</span>}
                      </div>
                    </div>
                  </button>

                  {tpl.isCustom && (
                    <div className={styles.itemActionsWrap}>
                      {confirmDeleteId === tpl.id ? (
                        <div className={styles.confirmBox}>
                          <span className={styles.confirmLabel}>Excluir?</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteCustomTemplate(tpl.id);
                              setConfirmDeleteId(null);
                            }}
                            className={`btn-tactile ${styles.confirmBtn}`}
                            aria-label="Confirmar exclusão"
                          >
                            <Check size={12} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(null);
                            }}
                            className={`btn-tactile ${styles.cancelBtn}`}
                            aria-label="Cancelar exclusão"
                          >
                            <X size={12} aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <div className={styles.itemActions}>
                          {onEditCustomTemplate && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditCustomTemplate(tpl);
                              }}
                              className={`btn-tactile ${styles.actionBtn}`}
                              title="Editar no editor visual"
                              aria-label={`Editar ${tpl.name}`}
                            >
                              <Pencil size={12} aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(tpl.id);
                            }}
                            className={`btn-tactile ${styles.actionBtn} ${styles.actionBtnDelete}`}
                            title="Excluir modelo"
                            aria-label={`Excluir ${tpl.name}`}
                          >
                            <Trash2 size={12} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
};
