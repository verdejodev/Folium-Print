import React, { useState, useMemo } from 'react';
import { Dialog, Tabs } from 'radix-ui';
import { motion } from 'motion/react';
import {
  X,
  ShieldCheck,
  Download,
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

  const handleExecutePurge = () => {
    purgeAllFoliumData();
    showToast('Todos os dados locais foram excluídos com sucesso.');
    if (onDataPurged) {
      onDataPurged();
    } else {
      window.location.reload();
    }
  };

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fp-dialog-overlay" />
        <div className="fp-dialog-positioner">
          <Dialog.Content asChild>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className={`fp-dialog-content ${styles.privacyContent}`}
            >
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
                      Armazenamento no Host ({formatSize(report.totalBytes)})
                    </Tabs.Trigger>
                    <Tabs.Trigger value="compliance" className={styles.tabTrigger}>
                      Declaração Privacy by Design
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
                      <span>Exportar Dados (Art. 18, V)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSanitizeCustomTemplates}
                      className="btn-tactile fp-btn fp-btn--secondary"
                      title="Varre e anonimiza CPFs, telefones e emails salvos em modelos de teste"
                    >
                      <Sparkles size={14} style={{ color: 'var(--feedback-warning)' }} aria-hidden="true" />
                      <span>Sanitizar PII de Modelos</span>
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
                          onClick={handleExecutePurge}
                          className="btn-tactile fp-btn fp-btn--danger"
                          style={{ flex: 1 }}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>Confirmar Exclusão Total</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmPurge(false)}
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
                        etiquetas ou modelos é enviado a servidores externos. Na versão web em produção, apenas métricas
                        agregadas e anônimas de acesso (sem cookies de rastreamento) são coletadas via Vercel Analytics;
                        na versão desktop, não há telemetria.
                      </li>
                      <li>
                        <strong>Isolamento de Rede (CSP Estrito):</strong> Todas as fontes, vetores e scripts operam
                        localmente (Zero External Requests).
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
                <span className={styles.footerBrand}>Folium Print · LGPD Compliance &amp; Privacy by Design</span>
                <Dialog.Close asChild>
                  <button type="button" className="btn-tactile fp-btn fp-btn--secondary">
                    Fechar
                  </button>
                </Dialog.Close>
              </div>
            </motion.div>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
