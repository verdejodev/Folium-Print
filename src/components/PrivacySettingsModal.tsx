import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Dialog, Tabs } from 'radix-ui';
import {
  X,
  ShieldCheck,
  Download,
  Upload,
  Trash2,
  Sparkles,
  AlertTriangle,
  Info,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import {
  auditLocalStorage,
  exportFoliumBackup,
  importFoliumBackup,
  purgeAllFoliumData,
  sanitizeTemplateDefinition,
  LocalStorageAuditReport,
} from '../utils/sanitization';
import { loadCustomTemplates, saveCustomTemplate } from '../utils/customTemplatesStorage';
import { triggerBlobDownload } from '../infrastructure/web/webFileAdapter';
import styles from './PrivacySettingsModal.module.css';

interface PrivacySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  showToast: (message: string) => void;
  onSanitizeTemplates?: () => number;
  onDataPurged?: () => void;
}

const HOLD_PURGE_MS = 1500;

export const PrivacySettingsModal: React.FC<PrivacySettingsModalProps> = ({
  isOpen,
  onClose,
  showToast,
  onSanitizeTemplates,
  onDataPurged,
}) => {
  const [reportTick, setReportTick] = useState(0);
  const report: LocalStorageAuditReport = useMemo(() => {
    void reportTick;
    return isOpen ? auditLocalStorage() : { items: [], totalBytes: 0 };
  }, [isOpen, reportTick]);
  const [confirmPurge, setConfirmPurge] = useState(false);
  const [isHoldingPurge, setIsHoldingPurge] = useState(false);
  const holdTimerRef = useRef<number | null>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const cancelPurgeHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setIsHoldingPurge(false);
  }, []);

  useEffect(() => {
    if (!isOpen || !confirmPurge) {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    }
  }, [isOpen, confirmPurge]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    };
  }, []);

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const restored = importFoliumBackup(text);
      setReportTick((t) => t + 1);
      showToast(`Backup restaurado (${restored} registros). Recarregando...`);
      setTimeout(() => window.location.reload(), 600);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Arquivo de backup inválido.');
    }
  };

  const handleExportBackup = () => {
    try {
      const json = exportFoliumBackup();
      triggerBlobDownload(
        json,
        `folium-print-dados-${new Date().toISOString().slice(0, 10)}.json`,
        'application/json'
      );
      showToast('Backup dos dados locais exportado com sucesso.');
    } catch {
      showToast('Erro ao exportar dados locais.');
    }
  };

  const handleSanitizeCustomTemplates = () => {
    try {
      let totalPiiFixed = 0;

      if (onSanitizeTemplates) {
        totalPiiFixed = onSanitizeTemplates();
      } else {
        const templates = loadCustomTemplates();
        templates.forEach((tmpl) => {
          const result = sanitizeTemplateDefinition(tmpl);
          if (result.piiCount > 0) {
            totalPiiFixed += result.piiCount;
            saveCustomTemplate(result.sanitized);
          }
        });
      }

      setReportTick((t) => t + 1);
      if (totalPiiFixed > 0) {
        showToast(`${totalPiiFixed} campo(s) de teste com dados sensíveis foram anonimizados.`);
      } else {
        showToast('Nenhum dado pessoal sensível detectado nos modelos.');
      }
    } catch {
      showToast('Erro ao sanitizar modelos.');
    }
  };

  const handleExecutePurge = useCallback(() => {
    purgeAllFoliumData();
    showToast('Todos os dados locais foram excluídos com sucesso.');
    if (onDataPurged) {
      onDataPurged();
    } else {
      window.location.reload();
    }
  }, [onDataPurged, showToast]);

  const startPurgeHold = useCallback(() => {
    if (holdTimerRef.current !== null) return;
    setIsHoldingPurge(true);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      setIsHoldingPurge(false);
      handleExecutePurge();
    }, HOLD_PURGE_MS);
  }, [handleExecutePurge]);

  const holdingActive = isOpen && confirmPurge && isHoldingPurge;

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          cancelPurgeHold();
          setConfirmPurge(false);
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fp-dialog-overlay" />
        <Dialog.Content className={`fp-dialog-content ${styles.privacyContent}`}>
              <Dialog.Description className="sr-only">
                Auditoria de dados locais salvos no navegador e ferramentas de portabilidade e eliminação sob a LGPD.
              </Dialog.Description>
              <div className={styles.header}>
                <div className={styles.titleGroup}>
                  <div className={styles.iconBox}>
                    <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
                  </div>
                  <Dialog.Title className={styles.title}>
                    Privacidade & Gestão de Dados Locais (LGPD)
                  </Dialog.Title>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className={`btn-tactile ${styles.closeBtn}`}
                    title="Fechar (Esc)"
                    aria-label="Fechar janela de privacidade (Esc)"
                  >
                    <X size={14} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </div>

              <Tabs.Root defaultValue="storage" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                <div className={styles.tabsBar}>
                  <Tabs.List aria-label="Seções de privacidade" className={styles.tabsList}>
                    <Tabs.Trigger value="storage" className={styles.tabTrigger}>
                      Armazenamento local ({formatSize(report.totalBytes)})
                    </Tabs.Trigger>
                    <Tabs.Trigger value="compliance" className={styles.tabTrigger}>
                      Conformidade e privacidade
                    </Tabs.Trigger>
                  </Tabs.List>

                  <span className={styles.offlineBadge}>
                    <span className={styles.offlineDot} aria-hidden="true" />
                    100% Offline
                  </span>
                </div>

                <Tabs.Content value="storage" className={styles.body}>
                  <div className={styles.infoBox}>
                    <Info size={16} style={{ color: 'var(--foreground-muted)', flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                    <p>
                      <strong>Soberania e Direitos do Titular (Art. 18):</strong> Todos os dados de configuração,
                      modelos e calibrações residem exclusivamente na memória do seu dispositivo. Nenhum registro é
                      enviado a servidores externos.
                    </p>
                  </div>

                  <div>
                    <div className={styles.tableHead}>
                      <span>Dado Persistido</span>
                      <span>Tamanho</span>
                    </div>
                    <div className={styles.tableBox}>
                      {report.items.length === 0 ? (
                        <div className={styles.tableRow} style={{ justifyContent: 'center', color: 'var(--foreground-muted)' }}>
                          Nenhum dado local registrado no momento.
                        </div>
                      ) : (
                        report.items.map((item) => (
                          <div key={item.key} className={styles.tableRow}>
                            <div className={styles.rowMeta}>
                              <div className={styles.rowTitle}>
                                <span>{item.label}</span>
                                <span className={styles.rowKey}>({item.key})</span>
                              </div>
                              <p className={styles.rowDesc}>{item.description}</p>
                            </div>
                            <span className="fp-badge">{formatSize(item.bytes)}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className={styles.actionsGrid}>
                    <button
                      type="button"
                      onClick={handleExportBackup}
                      className="btn-tactile fp-btn fp-btn--secondary"
                      title="Exportar todos os modelos e dados para backup (Portabilidade - Art. 18, V)"
                    >
                      <Download size={14} aria-hidden="true" />
                      <span>Exportar backup (.json)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => backupInputRef.current?.click()}
                      className="btn-tactile fp-btn fp-btn--secondary"
                      title="Restaurar um arquivo de backup exportado pelo Folium Print"
                    >
                      <Upload size={14} aria-hidden="true" />
                      <span>Importar backup (.json)</span>
                    </button>

                    <input
                      ref={backupInputRef}
                      type="file"
                      accept=".json,application/json"
                      hidden
                      aria-label="Selecionar arquivo de backup JSON"
                      onChange={(e) => {
                        const file = e.currentTarget.files?.[0];
                        e.currentTarget.value = '';
                        if (file) void handleImportBackup(file);
                      }}
                    />

                    <button
                      type="button"
                      onClick={handleSanitizeCustomTemplates}
                      className="btn-tactile fp-btn fp-btn--secondary"
                      style={{ gridColumn: '1 / -1' }}
                      title="Varre e anonimiza CPFs, telefones e emails salvos em modelos de teste"
                    >
                      <Sparkles size={14} style={{ color: 'var(--feedback-warning)' }} aria-hidden="true" />
                      <span>Anonimizar dados sensíveis nos modelos</span>
                    </button>
                  </div>

                  <div className={styles.purgeBox}>
                    <div className={styles.purgeHeader}>
                      <AlertTriangle size={14} aria-hidden="true" />
                      <span>Eliminação Definitiva de Dados (Art. 18, VI)</span>
                    </div>
                    <p className={styles.purgeDesc}>
                      Apaga permanentemente todos os modelos customizados, calibrações e configurações salvas no
                      dispositivo, restaurando a aplicação ao estado inicial de fábrica.
                    </p>

                    {confirmPurge ? (
                      <div className={styles.purgeBtns}>
                        <button
                          type="button"
                          data-holding={holdingActive ? 'true' : undefined}
                          aria-label="Segure por 1,5 segundo para confirmar exclusão total"
                          onPointerDown={(e) => {
                            if (e.button === 0 || e.pointerType !== 'mouse') startPurgeHold();
                          }}
                          onPointerUp={cancelPurgeHold}
                          onPointerLeave={cancelPurgeHold}
                          onPointerCancel={cancelPurgeHold}
                          onKeyDown={(e) => {
                            if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                              e.preventDefault();
                              startPurgeHold();
                            }
                          }}
                          onKeyUp={(e) => {
                            if (e.key === ' ' || e.key === 'Enter') cancelPurgeHold();
                          }}
                          onBlur={cancelPurgeHold}
                          className={`btn-tactile fp-btn fp-btn--danger ${styles.holdConfirmBtn}`}
                        >
                          <span className={styles.holdOverlay} aria-hidden="true" />
                          <span className={styles.holdLabel}>
                            <Trash2 size={14} aria-hidden="true" />
                            <span>{holdingActive ? 'Mantenha pressionado…' : 'Segure para confirmar exclusão'}</span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            cancelPurgeHold();
                            setConfirmPurge(false);
                          }}
                          className="btn-tactile fp-btn fp-btn--secondary"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmPurge(true)}
                        className="btn-tactile fp-btn fp-btn--secondary"
                        style={{ color: 'var(--feedback-error)', borderColor: 'var(--feedback-error-border)', alignSelf: 'flex-start' }}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Restaurar Padrões de Fábrica &amp; Purgar Dados</span>
                      </button>
                    )}
                  </div>
                </Tabs.Content>

                <Tabs.Content value="compliance" className={styles.body}>
                  <div className={styles.complianceCard}>
                    <div className={styles.complianceTitle}>
                      <CheckCircle2 size={16} style={{ color: 'var(--feedback-success)' }} aria-hidden="true" />
                      <span>Princípios da LGPD no Folium Print</span>
                    </div>
                    <ul className={styles.complianceList}>
                      <li>
                        <strong>Finalidade e Adequação (Art. 6º, I e II):</strong> As informações inseridas no
                        formulário são utilizadas única e exclusivamente para a renderização material na impressora física.
                      </li>
                      <li>
                        <strong>Não Compartilhamento (Art. 6º, VI):</strong> Nenhum dado preenchido nos formulários,
                        etiquetas ou modelos é enviado a servidores externos, nem no navegador nem no aplicativo desktop.
                      </li>
                      <li>
                        <strong>Isolamento de Rede:</strong> Todas as fontes, vetores e cálculos rodam
                        localmente no dispositivo, sem requisições externas.
                      </li>
                      <li>
                        <strong>Papel do Operador:</strong> O usuário/empresa que opera a máquina é classificado
                        juridicamente como <em>Controlador</em> dos dados pessoais impressos nas etiquetas (Art. 5º, VI).
                      </li>
                    </ul>
                  </div>

                  <div className={styles.docRefCard}>
                    <div className={styles.complianceTitle}>
                      <FileText size={14} style={{ color: 'var(--foreground-muted)' }} aria-hidden="true" />
                      <span>Relatório Completo de Conformidade</span>
                    </div>
                    <p className={styles.purgeDesc}>
                      Consulte a análise jurídica e técnica detalhada em{' '}
                      <code className="fp-badge">docs/LGPD_CONFORMIDADE.md</code>.
                    </p>
                  </div>
                </Tabs.Content>
              </Tabs.Root>

              <div className={styles.footer}>
                <span className={styles.footerBrand}>Folium Print · Dados locais e conformidade LGPD</span>
                <Dialog.Close asChild>
                  <button type="button" className="btn-tactile fp-btn fp-btn--secondary">
                    Fechar
                  </button>
                </Dialog.Close>
              </div>
          </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
