import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { isStandalonePwa, isTauriDesktop } from '../infrastructure/runtime';
import { parseRoute, RouterContext, RouterContextValue } from './routerUtils';

const LandingPage = lazy(() => import('../landing/LandingPage'));
const EditorApp = lazy(() => import('../App'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f7f6f3',
        color: '#141413',
        fontSize: '14px',
        fontFamily: 'var(--font-sans)',
      }}
    >
      <span>Carregando Folium Print…</span>
    </div>
  );
}

export const AppRouter: React.FC = () => {
  const [locationState, setLocationState] = useState(() => {
    if (typeof window === 'undefined') return { pathname: '/', search: '' };
    const pathname = window.location.pathname;
    const search = window.location.search;
    if (pathname === '/' && (isTauriDesktop() || isStandalonePwa())) {
      window.history.replaceState(null, '', '/modelos');
      return { pathname: '/modelos', search: '' };
    }
    return { pathname, search };
  });

  useEffect(() => {
    const handlePopState = () => {
      setLocationState({
        pathname: window.location.pathname,
        search: window.location.search,
      });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    const url = new URL(to, window.location.origin);
    if (options?.replace) {
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } else {
      window.history.pushState(null, '', url.pathname + url.search + url.hash);
    }
    setLocationState({ pathname: url.pathname, search: url.search });
    if (!url.hash) {
      window.scrollTo(0, 0);
    }
  }, []);

  const route = useMemo(
    () => parseRoute(locationState.pathname, locationState.search),
    [locationState.pathname, locationState.search]
  );

  const handleRouteSync = useCallback(
    (view: 'home' | 'editor', templateId?: string, mode?: 'print' | 'design') => {
      const targetPath =
        view === 'home'
          ? '/modelos'
          : templateId
          ? `/editor/${encodeURIComponent(templateId)}`
          : '/editor';
      const targetSearch = view === 'editor' && mode === 'design' ? '?mode=design' : '';
      if (
        window.location.pathname !== targetPath ||
        window.location.search !== targetSearch
      ) {
        window.history.replaceState(null, '', targetPath + targetSearch);
        setLocationState({ pathname: targetPath, search: targetSearch });
      }
    },
    []
  );

  const contextValue = useMemo<RouterContextValue>(
    () => ({
      pathname: locationState.pathname,
      search: locationState.search,
      route,
      navigate,
    }),
    [locationState.pathname, locationState.search, route, navigate]
  );

  return (
    <RouterContext.Provider value={contextValue}>
      <Suspense fallback={<RouteLoadingFallback />}>
        {route.name === 'landing' && <LandingPage />}
        {route.name === 'models' && (
          <EditorApp initialView="home" onRouteSync={handleRouteSync} />
        )}
        {route.name === 'editor' && (
          <EditorApp
            initialView="editor"
            initialTemplateId={route.templateId}
            initialMode={route.mode}
            onRouteSync={handleRouteSync}
          />
        )}
        {route.name === 'not-found' && <NotFoundPage />}
      </Suspense>
    </RouterContext.Provider>
  );
};
