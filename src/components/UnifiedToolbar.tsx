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
  Check
} from 'lucide-react';
import appIcon from '../assets/app-icon.png';
import { Template, ColorAdjustments, CropMarkSettings } from '../types/template';
import { formatShortcut } from '../utils/platform';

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

/**
 * Unified Window Toolbar no estilo Apple macOS HIG.
 * Integra controles de janela/sidebars, estado do documento e botão de impressão primário.
 */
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
    <header 
      role="banner"
      className="h-13 min-h-[52px] border-b border-border/70 apple-glass px-3.5 flex items-center justify-between gap-2 max-md:overflow-x-auto shrink-0 select-none sticky top-0 z-30 shadow-xs"
    >
      {/* 1. Lado Esquerdo: Identidade & Navegação Unificada */}
      <div className="flex items-center gap-2 shrink-0">
        {isHomeOpen ? (
          <div className="flex items-center gap-2 px-1 py-1">
            <img
              src={appIcon}
              alt="Folium Print Icon"
              className="w-5 h-5 rounded-[4px] object-contain shadow-xs border border-black/5"
              width={20}
              height={20}
            />
            <span className="text-xs font-semibold tracking-display text-foreground-primary">
              Folium Print
            </span>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={onToggleLeftSidebar}
              aria-label={isLeftSidebarOpen ? 'Ocultar barra de modelos' : 'Mostrar barra de modelos'}
              title={isLeftSidebarOpen ? `Ocultar modelos (${formatShortcut('B')})` : `Mostrar modelos (${formatShortcut('B')})`}
              className="btn-tactile p-1.5 rounded-[6px] text-foreground-secondary hover:text-foreground-primary hover:bg-surface-subtle border border-transparent hover:border-border/60 transition-colors"
            >
              {isLeftSidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <PanelLeft className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
              )}
            </button>

            {onToggleHome && (
              <button
                type="button"
                onClick={onToggleHome}
                className="btn-tactile flex items-center gap-2 px-2 py-1 rounded-[6px] hover:bg-black/[0.04] text-left group"
                title={`Ir para o Início (${formatShortcut('H')})`}
                aria-label="Ir para o Início"
              >
                <img
                  src={appIcon}
                  alt="Folium Print Icon"
                  className="w-5 h-5 rounded-[4px] object-contain shadow-xs border border-black/5 transition-transform group-hover:scale-105"
                  width={20}
                  height={20}
                />
                <span className="text-xs font-semibold tracking-display text-foreground-primary">
                  Folium Print
                </span>
                <kbd className="hidden lg:inline font-mono text-[9px] px-1 py-0.2 rounded-[3px] bg-black/[0.04] text-foreground-muted border border-black/[0.04] ml-0.5">
                  {formatShortcut('H')}
                </kbd>
              </button>
            )}
          </>
        )}

        {/* Indicador Visual Discreto de Ambiente Preview (Pré-produção) */}
        {import.meta.env.VITE_VERCEL_ENV === 'preview' && (
          <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-mono font-medium tracking-wide uppercase bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 rounded-full select-none"
            title={`Ambiente de Pré-produção (Vercel Preview${import.meta.env.VITE_VERCEL_GIT_COMMIT_REF ? ` — branch: ${import.meta.env.VITE_VERCEL_GIT_COMMIT_REF}` : ''})`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Preview
          </span>
        )}
      </div>

      {/* 2. Centro: Document Title Pill com Centralização Óptica Absoluta (Apenas no Editor) */}
      <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center justify-center max-w-[30%] lg:max-w-[36%] truncate pointer-events-none z-10">
        {!isHomeOpen && (
          currentTemplate ? (
            <div className="pointer-events-auto flex items-center gap-1.5 px-2 py-1 rounded-[7px] bg-black/[0.035] border border-black/[0.06] hover:bg-black/[0.05] transition-colors shadow-2xs truncate">
              <span className="text-xs font-semibold text-foreground-primary truncate max-w-[120px] sm:max-w-[180px]">
                {currentTemplate.name}
              </span>

              {/* Badge de Dimensões Reais */}
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-[4px] bg-white shadow-2xs border border-black/[0.05] text-foreground-secondary shrink-0">
                {currentTemplate.dimensions.widthMm} × {currentTemplate.dimensions.heightMm} mm
              </span>

              {/* Indicadores Dinâmicos de Status */}
              {colorAdjustments?.mode === 'cmyk-simulated' && (
                <span 
                  className="hidden sm:inline-flex items-center gap-1 text-[9px] font-mono font-medium px-1.5 py-0.2 rounded-[4px] bg-[#8338ec]/10 text-[#8338ec] border border-[#8338ec]/20 shrink-0"
                  title="Simulação de Perfil CMYK FOGRA39 Ativa"
                >
                  <Palette className="w-2.5 h-2.5" />
                  <span>CMYK</span>
                </span>
              )}

              {cropMarks?.enabled && (
                <span 
                  className="hidden md:inline-flex items-center gap-1 text-[9px] font-mono font-medium px-1.5 py-0.2 rounded-[4px] bg-[#ff006e]/10 text-[#ff006e] border border-[#ff006e]/20 shrink-0"
                  title={`Marcas de Corte Ativas (${cropMarks.bleedMm}mm)`}
                >
                  <Scissors className="w-2.5 h-2.5" />
                  <span>Corte</span>
                </span>
              )}

              {currentTemplate.grid && (
                <span 
                  className="hidden lg:inline-flex items-center gap-1 text-[9px] font-mono font-medium px-1.5 py-0.2 rounded-[4px] bg-[#3a86ff]/10 text-[#3a86ff] border border-[#3a86ff]/20 shrink-0"
                  title={`Grade ${currentTemplate.grid.rows}×${currentTemplate.grid.cols}`}
                >
                  <Grid className="w-2.5 h-2.5" />
                  <span>{currentTemplate.grid.rows}×{currentTemplate.grid.cols}</span>
                </span>
              )}

              {/* Botão de Fechar Arquivo Aberto */}
              {onCloseTemplate && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTemplate();
                  }}
                  className="btn-tactile w-4 h-4 ml-0.5 rounded-full flex items-center justify-center text-foreground-muted hover:text-foreground-primary hover:bg-black/10 active:scale-[0.95] shrink-0"
                  title={`Fechar modelo aberto (${formatShortcut('W')})`}
                  aria-label="Fechar modelo aberto"
                >
                  <X className="w-3 h-3" strokeWidth={2} />
                </button>
              )}
            </div>
          ) : (
            <div className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-black/[0.03] text-foreground-muted text-[11px] font-medium border border-black/[0.05]">
              <span>Nenhum modelo selecionado</span>
            </div>
          )
        )}
      </div>

      {/* 3. Lado Direito: Modo Foco, Atalhos, Inspector Toggle & Botão Imprimir */}
      <div className="flex items-center gap-2 shrink-0">
        {isHomeOpen ? (
          <>
            {currentTemplate && (
              <button
                type="button"
                onClick={onToggleHome}
                className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-[#111111] hover:bg-[#27272a] text-white text-xs font-semibold shadow-xs transition-colors"
                title="Voltar para a prancheta de edição"
              >
                <span>Voltar ao Editor</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {onOpenPrivacyModal && (
              <button
                type="button"
                onClick={onOpenPrivacyModal}
                className="btn-tactile p-1.5 text-foreground-secondary hover:text-foreground-primary hover:bg-surface-subtle border border-transparent hover:border-border/60 rounded-[6px]"
                title="Privacidade & Gestão de Dados Locais (LGPD)"
                aria-label="Privacidade & Gestão de Dados Locais (LGPD)"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-600" strokeWidth={1.8} aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={onOpenShortcutsModal}
              className="btn-tactile p-1.5 text-foreground-secondary hover:text-foreground-primary hover:bg-surface-subtle border border-transparent hover:border-border/60 rounded-[6px]"
              title="Atalhos operacionais (?)"
              aria-label="Atalhos operacionais (?)"
            >
              <Keyboard className="w-4 h-4 text-foreground-muted" strokeWidth={1.8} aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            {/* Indicador de Produção / Cópias (Apenas quando em Modo Impressão e com documento ativo) */}
            {studioMode === 'print' && currentTemplate && productionCount !== undefined && productionCount > 0 && (
              <div 
                className="hidden 2xl:flex items-center gap-1.5 px-2 py-0.5 text-foreground-muted font-mono text-[10px]"
                title="Total de etiquetas prontas para envio ao spooler"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                <span>{productionCount} {productionCount === 1 ? 'etiqueta pronta' : 'etiquetas prontas'}</span>
              </div>
            )}

            {/* Botão de Modo Foco */}
            {onToggleFocusMode && (
              <button
                type="button"
                onClick={onToggleFocusMode}
                className={`btn-tactile p-1.5 rounded-[6px] border transition-colors ${
                  isFocusMode
                    ? 'bg-[#3a86ff] text-white border-[#3a86ff] shadow-xs'
                    : 'text-foreground-secondary hover:text-foreground-primary hover:bg-surface-subtle border-transparent hover:border-border/60'
                }`}
                title={isFocusMode ? `Sair do Modo Foco (${formatShortcut('F', true)})` : `Entrar no Modo Foco (${formatShortcut('F', true)})`}
                aria-label={isFocusMode ? 'Sair do Modo Foco' : 'Entrar no Modo Foco'}
              >
                {isFocusMode ? (
                  <Minimize2 className="w-4 h-4" strokeWidth={1.8} />
                ) : (
                  <Maximize2 className="w-4 h-4" strokeWidth={1.8} />
                )}
              </button>
            )}

            {onOpenPrivacyModal && (
              <button
                type="button"
                onClick={onOpenPrivacyModal}
                className="btn-tactile p-1.5 text-foreground-secondary hover:text-foreground-primary hover:bg-surface-subtle border border-transparent hover:border-border/60 rounded-[6px]"
                title="Privacidade & Gestão de Dados Locais (LGPD)"
                aria-label="Privacidade & Gestão de Dados Locais (LGPD)"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-600" strokeWidth={1.8} aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={onOpenShortcutsModal}
              className="btn-tactile p-1.5 text-foreground-secondary hover:text-foreground-primary hover:bg-surface-subtle border border-transparent hover:border-border/60 rounded-[6px]"
              title="Atalhos operacionais (?)"
              aria-label="Atalhos operacionais (?)"
            >
              <Keyboard className="w-4 h-4 text-foreground-muted" strokeWidth={1.8} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleRightSidebar}
              aria-label={isRightSidebarOpen ? 'Ocultar Inspector' : 'Mostrar Inspector'}
              title={isRightSidebarOpen ? `Ocultar Inspector (${formatShortcut('I')})` : `Mostrar Inspector (${formatShortcut('I')})`}
              className="btn-tactile p-1.5 rounded-[6px] text-foreground-secondary hover:text-foreground-primary hover:bg-surface-subtle border border-transparent hover:border-border/60 transition-colors"
            >
              {isRightSidebarOpen ? (
                <PanelRightClose className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <PanelRight className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
              )}
            </button>

            <div className="h-4 w-[1px] bg-border mx-0.5" aria-hidden="true" />

            {/* Alternador de Modo: Impressão vs Design */}
            {currentTemplate && onToggleStudioMode && (
              <div className="flex items-center p-0.5 rounded-[7px] bg-black/[0.05] border border-black/[0.06] select-none">
                <button
                  type="button"
                  onClick={() => onToggleStudioMode('print')}
                  className={`btn-tactile px-2 py-1 rounded-[5px] text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
                    studioMode === 'print'
                      ? 'bg-white text-foreground-primary shadow-2xs'
                      : 'text-foreground-secondary hover:text-foreground-primary'
                  }`}
                  title="Modo Impressão: Preenchimento de dados e envio à impressora"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Impressão</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleStudioMode('design')}
                  className={`btn-tactile px-2 py-1 rounded-[5px] text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
                    studioMode === 'design'
                      ? 'bg-white text-[#3a86ff] shadow-2xs'
                      : 'text-foreground-secondary hover:text-foreground-primary'
                  }`}
                  title="Modo Design: Edição de layout, campos e geometria"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#3a86ff]" />
                  <span>Design</span>
                </button>
              </div>
            )}

            {/* Botão Primário Dinâmico: Concluir (em Design) ou Imprimir (em Impressão) */}
            {studioMode === 'design' ? (
              <button
                type="button"
                onClick={() => onToggleStudioMode?.('print')}
                className="btn-tactile font-medium py-1.5 px-3 rounded-[6px] flex items-center gap-1.5 text-xs transition-colors bg-[#3a86ff] hover:bg-[#2563eb] text-white border border-[#3a86ff] shadow-xs"
                title="Concluir edição de layout e retornar para o modo de impressão"
              >
                <Check className="w-3.5 h-3.5 text-white" strokeWidth={2.2} />
                <span>Concluir</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPrint}
                disabled={!currentTemplate || isPrinting}
                className="btn-tactile font-medium py-1.5 px-3 rounded-[6px] flex items-center gap-2 text-xs transition-colors group disabled:pointer-events-none disabled:bg-black/[0.04] disabled:text-foreground-muted disabled:border-black/[0.06] disabled:shadow-none bg-[#111111] hover:bg-[#27272a] text-white border border-[#111111] shadow-xs"
                title={`Imprimir documento (${formatShortcut('P')})`}
                aria-label="Imprimir documento"
              >
                <Printer className={`w-3.5 h-3.5 transition-colors ${isPrinting ? 'animate-pulse' : ''} group-disabled:text-foreground-muted text-white`} strokeWidth={1.8} aria-hidden="true" />
                <span className="font-medium">
                  {isPrinting ? 'Abrindo...' : 'Imprimir'}
                </span>
                <kbd className="hidden sm:inline font-mono text-[9px] px-1.5 py-0.5 rounded-[3px] font-semibold border transition-colors group-disabled:bg-black/[0.04] group-disabled:text-foreground-muted group-disabled:border-black/[0.06] bg-white/15 text-white/90 border-white/10" aria-hidden="true">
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
