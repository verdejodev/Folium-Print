import React from 'react';
import { Tooltip } from 'radix-ui';
import { motion } from 'motion/react';
import {
  PanelLeftClose,
  PanelLeft,
  PanelRightClose,
  PanelRight,
  Printer,
  Keyboard,
  ShieldCheck,
  Palette,
  Scissors,
  Grid,
  Maximize2,
  Minimize2,
  X,
  ArrowRight,
  Sparkles,
  Check,
} from 'lucide-react';
import appIcon from '../assets/app-icon.png';
import { Template, ColorAdjustments, CropMarkSettings } from '../types/template';
import { formatShortcut } from '../utils/platform';
import styles from './UnifiedToolbar.module.css';

interface UnifiedToolbarProps {
  currentTemplate: Template | null;
  isLeftSidebarOpen: boolean;
  isRightSidebarOpen: boolean;
  onToggleLeftSidebar: () => void;
  onToggleRightSidebar: () => void;
  onOpenShortcutsModal: () => void;
  onOpenPrivacyModal?: () => void;
  onPrint: () => void;
  onCloseTemplate?: () => void;
  isPrinting?: boolean;
  colorAdjustments?: ColorAdjustments;
  cropMarks?: CropMarkSettings;
  onToggleFocusMode?: () => void;
  isFocusMode?: boolean;
  productionCount?: number;
  isHomeOpen?: boolean;
  onToggleHome?: () => void;
  studioMode?: 'print' | 'design';
  onToggleStudioMode?: (mode: 'print' | 'design') => void;
}

const ToolbarTooltip: React.FC<{ label: string; children: React.ReactElement }> = ({ label, children }) => (
  <Tooltip.Root>
    <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Content className="fp-tooltip" sideOffset={6}>
        {label}
      </Tooltip.Content>
    </Tooltip.Portal>
  </Tooltip.Root>
);

export const UnifiedToolbar: React.FC<UnifiedToolbarProps> = ({
  currentTemplate,
  isLeftSidebarOpen,
  isRightSidebarOpen,
  onToggleLeftSidebar,
  onToggleRightSidebar,
  onOpenShortcutsModal,
  onOpenPrivacyModal,
  onPrint,
  onCloseTemplate,
  isPrinting = false,
  colorAdjustments,
  cropMarks,
  isFocusMode,
  onToggleFocusMode,
  productionCount,
  isHomeOpen = false,
  onToggleHome,
  studioMode = 'print',
  onToggleStudioMode,
}) => {
  return (
    <header role="banner" className={`${styles.header} surface-glass`}>
      {/* 1. Esquerda: Navegação & Identidade */}
      <div className={styles.leftGroup}>
        {isHomeOpen ? (
          <div className={styles.brandStatic}>
            <img
              src={appIcon}
              alt="Folium Print Icon"
              className={styles.brandIcon}
              width={20}
              height={20}
            />
            <span className={styles.brandTitle}>Folium Print</span>
          </div>
        ) : (
          <>
            <ToolbarTooltip
              label={isLeftSidebarOpen ? `Ocultar modelos (${formatShortcut('B')})` : `Mostrar modelos (${formatShortcut('B')})`}
            >
              <button
                type="button"
                onClick={onToggleLeftSidebar}
                aria-label={isLeftSidebarOpen ? 'Ocultar painel de camadas' : 'Mostrar painel de camadas'}
                className={`btn-tactile ${styles.iconBtn}`}
              >
                {isLeftSidebarOpen ? (
                  <PanelLeftClose size={16} strokeWidth={1.8} aria-hidden="true" />
                ) : (
                  <PanelLeft size={16} strokeWidth={1.8} aria-hidden="true" />
                )}
              </button>
            </ToolbarTooltip>

            {onToggleHome && (
              <ToolbarTooltip label={`Ir para o Início (${formatShortcut('H')})`}>
                <button
                  type="button"
                  onClick={onToggleHome}
                  className={`btn-tactile ${styles.brandButton}`}
                  aria-label="Ir para o Início"
                >
                  <img
                    src={appIcon}
                    alt="Folium Print Icon"
                    className={styles.brandIcon}
                    width={20}
                    height={20}
                  />
                  <span className={styles.brandTitle}>Folium Print</span>
                  <kbd className={`fp-kbd ${styles.hideOnTablet}`}>{formatShortcut('H')}</kbd>
                </button>
              </ToolbarTooltip>
            )}
          </>
        )}

        {import.meta.env.VITE_VERCEL_ENV === 'preview' && (
          <span
            className={styles.previewPill}
            title={`Ambiente de Pré-produção (Vercel Preview${import.meta.env.VITE_VERCEL_GIT_COMMIT_REF ? ` — branch: ${import.meta.env.VITE_VERCEL_GIT_COMMIT_REF}` : ''})`}
          >
            <span className={styles.previewDot} aria-hidden="true" />
            Preview
          </span>
        )}
      </div>

      {/* 2. Centro: Documento Ativo */}
      <div className={styles.centerSlot}>
        {!isHomeOpen &&
          (currentTemplate ? (
            <div className={styles.docPill}>
              <span className={styles.docName}>{currentTemplate.name}</span>

              <span className={styles.dimBadge}>
                {currentTemplate.dimensions.widthMm} × {currentTemplate.dimensions.heightMm} mm
              </span>

              {colorAdjustments?.mode === 'cmyk-simulated' && (
                <span className={styles.statusChip} title="Simulação de Perfil CMYK FOGRA39 Ativa">
                  <Palette size={10} aria-hidden="true" />
                  <span>CMYK</span>
                </span>
              )}

              {cropMarks?.enabled && (
                <span className={styles.statusChip} title={`Marcas de Corte Ativas (${cropMarks.bleedMm}mm)`}>
                  <Scissors size={10} aria-hidden="true" />
                  <span>Corte</span>
                </span>
              )}

              {currentTemplate.grid && (
                <span
                  className={`${styles.statusChip} ${styles.hideOnTablet}`}
                  title={`Grade ${currentTemplate.grid.rows}×${currentTemplate.grid.cols}`}
                >
                  <Grid size={10} aria-hidden="true" />
                  <span>
                    {currentTemplate.grid.rows}×{currentTemplate.grid.cols}
                  </span>
                </span>
              )}

              {onCloseTemplate && (
                <ToolbarTooltip label={`Fechar modelo aberto (${formatShortcut('W')})`}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTemplate();
                    }}
                    className={`btn-tactile ${styles.closeDocBtn}`}
                    aria-label="Fechar modelo aberto"
                  >
                    <X size={12} strokeWidth={2} aria-hidden="true" />
                  </button>
                </ToolbarTooltip>
              )}
            </div>
          ) : (
            <div className={styles.emptyDocPill}>
              <span>Nenhum modelo selecionado</span>
            </div>
          ))}
      </div>

      {/* 3. Direita: Controles de Estúdio & Impressão */}
      <div className={`${styles.rightGroup} ${!isHomeOpen ? styles.rightGroupEditor : ''}`}>
        {isHomeOpen ? (
          <>
            {currentTemplate && (
              <button
                type="button"
                onClick={onToggleHome}
                className="btn-tactile fp-btn fp-btn--primary"
                title="Voltar para a prancheta de edição"
              >
                <span>Voltar ao Editor</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}

            {onOpenPrivacyModal && (
              <ToolbarTooltip label="Privacidade e Gestão de Dados Locais (LGPD)">
                <button
                  type="button"
                  onClick={onOpenPrivacyModal}
                  className={`btn-tactile ${styles.iconBtn}`}
                  aria-label="Privacidade & Gestão de Dados Locais (LGPD)"
                >
                  <ShieldCheck size={16} strokeWidth={1.8} style={{ color: 'var(--feedback-success)' }} aria-hidden="true" />
                </button>
              </ToolbarTooltip>
            )}

            <ToolbarTooltip label="Atalhos operacionais (?)">
              <button
                type="button"
                onClick={onOpenShortcutsModal}
                className={`btn-tactile ${styles.iconBtn}`}
                aria-label="Atalhos operacionais (?)"
              >
                <Keyboard size={16} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </ToolbarTooltip>
          </>
        ) : (
          <>
            {studioMode === 'print' && currentTemplate && productionCount !== undefined && productionCount > 0 && (
              <div className={styles.productionCount} title="Total de etiquetas prontas para envio ao spooler">
                <span className={styles.productionDot} aria-hidden="true" />
                <span>
                  {productionCount} {productionCount === 1 ? 'etiqueta pronta' : 'etiquetas prontas'}
                </span>
              </div>
            )}

            {onToggleFocusMode && (
              <ToolbarTooltip
                label={isFocusMode ? `Sair do Modo Foco (${formatShortcut('F', true)})` : `Entrar no Modo Foco (${formatShortcut('F', true)})`}
              >
                <button
                  type="button"
                  onClick={onToggleFocusMode}
                  className={`btn-tactile ${styles.iconBtn} ${isFocusMode ? styles.iconBtnActive : ''}`}
                  aria-label={isFocusMode ? 'Sair do Modo Foco' : 'Entrar no Modo Foco'}
                >
                  {isFocusMode ? (
                    <Minimize2 size={16} strokeWidth={1.8} aria-hidden="true" />
                  ) : (
                    <Maximize2 size={16} strokeWidth={1.8} aria-hidden="true" />
                  )}
                </button>
              </ToolbarTooltip>
            )}

            {onOpenPrivacyModal && (
              <ToolbarTooltip label="Privacidade e Gestão de Dados Locais (LGPD)">
                <button
                  type="button"
                  onClick={onOpenPrivacyModal}
                  className={`btn-tactile ${styles.iconBtn}`}
                  aria-label="Privacidade & Gestão de Dados Locais (LGPD)"
                >
                  <ShieldCheck size={16} strokeWidth={1.8} style={{ color: 'var(--feedback-success)' }} aria-hidden="true" />
                </button>
              </ToolbarTooltip>
            )}

            <ToolbarTooltip label="Atalhos operacionais (?)">
              <button
                type="button"
                onClick={onOpenShortcutsModal}
                className={`btn-tactile ${styles.iconBtn}`}
                aria-label="Atalhos operacionais (?)"
              >
                <Keyboard size={16} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </ToolbarTooltip>

            <ToolbarTooltip
              label={isRightSidebarOpen ? `Ocultar Inspector (${formatShortcut('I')})` : `Mostrar Inspector (${formatShortcut('I')})`}
            >
              <button
                type="button"
                onClick={onToggleRightSidebar}
                aria-label={isRightSidebarOpen ? 'Ocultar Inspector' : 'Mostrar Inspector'}
                className={`btn-tactile ${styles.iconBtn}`}
              >
                {isRightSidebarOpen ? (
                  <PanelRightClose size={16} strokeWidth={1.8} aria-hidden="true" />
                ) : (
                  <PanelRight size={16} strokeWidth={1.8} aria-hidden="true" />
                )}
              </button>
            </ToolbarTooltip>

            <div className={styles.divider} aria-hidden="true" />

            {currentTemplate && onToggleStudioMode && (
              <div className={styles.modeSwitch}>
                <button
                  type="button"
                  onClick={() => onToggleStudioMode('print')}
                  className={`btn-tactile ${styles.modeBtn} ${studioMode === 'print' ? styles.modeBtnActive : ''}`}
                  title="Modo Impressão: Preenchimento de dados e envio à impressora"
                >
                  {studioMode === 'print' && (
                    <motion.span
                      layoutId="studioModePill"
                      className={styles.modeIndicator}
                      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                    />
                  )}
                  <Printer size={14} aria-hidden="true" />
                  <span className={styles.hideOnMobile}>Impressão</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleStudioMode('design')}
                  className={`btn-tactile ${styles.modeBtn} ${studioMode === 'design' ? styles.modeBtnDesignActive : ''}`}
                  title="Modo Design: Edição de layout, campos e geometria"
                >
                  {studioMode === 'design' && (
                    <motion.span
                      layoutId="studioModePill"
                      className={styles.modeIndicator}
                      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                    />
                  )}
                  <Sparkles size={14} aria-hidden="true" />
                  <span className={styles.hideOnMobile}>Design</span>
                </button>
              </div>
            )}

            {studioMode === 'design' ? (
              <button
                type="button"
                onClick={() => onToggleStudioMode?.('print')}
                className="btn-tactile fp-btn fp-btn--accent"
                title="Concluir edição de layout e retornar para o modo de impressão"
              >
                <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                <span>Concluir</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPrint}
                disabled={!currentTemplate || isPrinting}
                className="btn-tactile fp-btn fp-btn--primary"
                title={`Imprimir documento (${formatShortcut('P')})`}
                aria-label="Imprimir documento"
              >
                <Printer size={14} strokeWidth={1.8} aria-hidden="true" />
                <span>{isPrinting ? 'Abrindo...' : 'Imprimir'}</span>
                <kbd className={`${styles.kbdOnDark} ${styles.hideOnMobile}`} aria-hidden="true">
                  {formatShortcut('P')}
                </kbd>
              </button>
            )}
          </>
        )}
      </div>
    </header>
  );
};
