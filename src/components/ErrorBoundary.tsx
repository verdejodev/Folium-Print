import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { purgeAllFoliumData } from '../utils/sanitization';
import styles from './ErrorBoundary.module.css';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  confirmReset: boolean;
}

/**
 * ErrorBoundary para recuperação de falhas de renderização sem perda silenciosa.
 */
export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    confirmReset: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, confirmReset: false };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[Folium Print] Erro não capturado na renderização:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetData = () => {
    try {
      purgeAllFoliumData();
    } catch {
      // Ignora erro de limpeza caso o armazenamento esteja indisponível.
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <main className={styles.page}>
          <div className={styles.card}>
            <div className={styles.iconWrap}>
              <AlertTriangle size={22} strokeWidth={2} aria-hidden="true" />
            </div>

            <div className={styles.header}>
              <h1 className={styles.title}>Ocorreu um erro inesperado</h1>
              <p className={styles.subtitle}>
                A aplicação encontrou um problema ao renderizar a interface. Seus dados salvos permanecem protegidos.
              </p>
            </div>

            {this.state.error && (
              <div className={styles.errorBox}>
                <code className={styles.errorCode}>{this.state.error.message}</code>
              </div>
            )}

            <div className={styles.actions}>
              <button
                type="button"
                onClick={this.handleReload}
                className="btn-tactile fp-btn fp-btn--primary"
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>Recarregar Aplicação</span>
              </button>
              {this.state.confirmReset ? (
                <>
                  <button
                    type="button"
                    onClick={this.handleResetData}
                    className="btn-tactile fp-btn fp-btn--danger"
                  >
                    <span>Confirmar exclusão total</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => this.setState({ confirmReset: false })}
                    className="btn-tactile fp-btn fp-btn--secondary"
                  >
                    <span>Cancelar</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => this.setState({ confirmReset: true })}
                  className="btn-tactile fp-btn fp-btn--secondary"
                  title="Apaga todos os dados salvos localmente se houver corrupção"
                >
                  <span>Apagar dados locais</span>
                </button>
              )}
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
