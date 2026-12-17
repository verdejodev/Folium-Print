import React from 'react';
import { ArrowLeft, LayoutGrid } from 'lucide-react';
import { useRouter } from '../router/routerUtils';
import styles from './NotFoundPage.module.css';

export const NotFoundPage: React.FC = () => {
  const { navigate } = useRouter();

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <span className={styles.badge}>Erro 404</span>
        <h1 className={styles.title}>Página não encontrada</h1>
        <p className={styles.description}>
          O endereço solicitado não existe no Folium Print. Você pode voltar à página inicial ou abrir diretamente seus modelos.
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            onClick={() => window.location.assign('/')}
            className="btn-tactile fp-btn fp-btn--secondary"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Início</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/modelos')}
            className="btn-tactile fp-btn fp-btn--primary"
          >
            <LayoutGrid size={14} aria-hidden="true" />
            <span>Abrir modelos</span>
          </button>
        </div>
      </div>
    </main>
  );
};

export default NotFoundPage;
