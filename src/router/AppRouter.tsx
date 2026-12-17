import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { isStandalonePwa, isTauriDesktop } from '../infrastructure/runtime';
import { parseRoute, RouterContext, RouterContextValue } from './routerUtils';

import { SIMULATOR_PREFIX } from '../domain/template/simulator';
import { workspacePaths, type WorkspacePage } from './workspacePages';

const LandingPage = lazy(() => import('../landing/LandingPage'));
const EditorApp = lazy(() => import('../App'));
const Remake = lazy(() => import('../features/remake/Remake'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: '100svh',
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
    if (typeof window === 'undefined') return { pathname: '/', search: '', workspaceKey: 0 };
    const pathname = window.location.pathname;
    const search = window.location.search;
    if (pathname === '/' && (isTauriDesktop() || isStandalonePwa())) {
      window.history.replaceState(null, '', '/modelos');
      return { pathname: '/modelos', search: '', workspaceKey: 0 };
    }
    return { pathname, search, workspaceKey: 0 };
  });

  useEffect(() => {
    const handlePopState = () => {
      const { pathname, search } = window.location;
      setLocationState((previous) => {
        if (previous.pathname === pathname && previous.search === search) return previous;
        const prevRoute = parseRoute(previous.pathname, previous.search);
        const nextRoute = parseRoute(pathname, search);
        const bothWorkspace =
          (prevRoute.name === 'models' || prevRoute.name === 'editor' || prevRoute.name === 'workspace') &&
          (nextRoute.name === 'models' || nextRoute.name === 'editor' || nextRoute.name === 'workspace');
        return {
          pathname,
          search,
          workspaceKey: bothWorkspace ? previous.workspaceKey : previous.workspaceKey + 1,
        };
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
    setLocationState((previous) => {
      const prevRoute = parseRoute(previous.pathname, previous.search);
      const nextRoute = parseRoute(url.pathname, url.search);
      const bothWorkspace =
        (prevRoute.name === 'models' || prevRoute.name === 'editor' || prevRoute.name === 'workspace') &&
        (nextRoute.name === 'models' || nextRoute.name === 'editor' || nextRoute.name === 'workspace');
      return {
        pathname: url.pathname,
        search: url.search,
        workspaceKey: bothWorkspace ? previous.workspaceKey : previous.workspaceKey + 1,
      };
    });
    if (!url.hash) {
      window.scrollTo(0, 0);
    }
  }, []);

  const route = useMemo(
    () => parseRoute(locationState.pathname, locationState.search),
    [locationState.pathname, locationState.search]
  );

  const handleRouteSync = useCallback(
    (view: WorkspacePage, templateId?: string, mode?: 'print' | 'design') => {
      const targetPath = view === 'editor' && templateId
        ? `/editor/${encodeURIComponent(templateId)}`
        : workspacePaths[view];
      const targetSearch = view === 'editor' && mode === 'design' ? '?mode=design' : '';
      if (
        window.location.pathname !== targetPath ||
        window.location.search !== targetSearch
      ) {
        const fromSimulator = window.location.pathname === workspacePaths.home &&
          window.location.hash.startsWith(SIMULATOR_PREFIX) && view === 'editor';
        if (window.location.pathname !== targetPath && !fromSimulator) {
          window.history.pushState(null, '', targetPath + targetSearch);
        } else {
          window.history.replaceState(null, '', targetPath + targetSearch);
        }
        setLocationState((previous) => ({ ...previous, pathname: targetPath, search: targetSearch }));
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
        {route.name === 'remake' && <Remake />}
        {(route.name === 'models' || route.name === 'editor' || route.name === 'workspace') && (
          <EditorApp
            key={locationState.workspaceKey}
            initialView={route.name === 'workspace' ? route.page : route.name === 'models' ? 'home' : 'editor'}
            initialTemplateId={route.name === 'editor' ? route.templateId : undefined}
            initialMode={route.name === 'editor' ? route.mode : undefined}
            onRouteSync={handleRouteSync}
          />
        )}
        {route.name === 'not-found' && <NotFoundPage />}
      </Suspense>
    </RouterContext.Provider>
  );
};
