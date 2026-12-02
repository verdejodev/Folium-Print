import React from 'react';
import ReactDOM from 'react-dom/client';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Analytics } from '@vercel/analytics/react';
import WorkspaceEntry from './WorkspaceEntry';
import { isTauriDesktop } from './infrastructure/runtime';
import './index.css';

const isWebProd = import.meta.env.PROD && !isTauriDesktop();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <WorkspaceEntry />
      {isWebProd && <Analytics />}
    </ErrorBoundary>
  </React.StrictMode>
);
