import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Analytics } from '@vercel/analytics/react';
import './index.css';

const isWebProd = import.meta.env.PROD && !('__TAURI_INTERNALS__' in window);

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
      {isWebProd && <Analytics />}
    </ErrorBoundary>
  </React.StrictMode>
);
