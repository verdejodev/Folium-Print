import { createContext, useContext } from 'react';
import { workspacePaths, type WorkspacePage } from './workspacePages';
import { isStandalonePwa, isTauriDesktop } from '../infrastructure/runtime';

export type RouteMatch =
  | { name: 'landing' }
  | { name: 'remake' }
  | { name: 'models' }
  | { name: 'editor'; templateId?: string; mode?: 'print' | 'design' }
  | { name: 'workspace'; page: Exclude<WorkspacePage, 'home' | 'editor'> }
  | { name: 'not-found' };

export interface RouterContextValue {
  pathname: string;
  search: string;
  route: RouteMatch;
  navigate: (to: string, options?: { replace?: boolean }) => void;
}

export const RouterContext = createContext<RouterContextValue>({
  pathname: '/',
  search: '',
  route: { name: 'landing' },
  navigate: () => {},
});

export function useRouter(): RouterContextValue {
  return useContext(RouterContext);
}

export function parseRoute(pathname: string, search: string): RouteMatch {
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const desktopOrPwa = isTauriDesktop() || isStandalonePwa();

  if (cleanPath === '/' || cleanPath === '/index.html') {
    return desktopOrPwa ? { name: 'models' } : { name: 'landing' };
  }

  if (cleanPath === '/v2') return { name: 'remake' };

  if (cleanPath === '/modelos') {
    return { name: 'models' };
  }

  if (cleanPath === '/editor' || cleanPath.startsWith('/editor/')) {
    const rawId = cleanPath.slice('/editor'.length).replace(/^\/+/, '');
    const params = new URLSearchParams(search);
    const modeParam = params.get('mode');
    const mode = modeParam === 'design' ? 'design' : modeParam === 'print' ? 'print' : undefined;
    return {
      name: 'editor',
      templateId: rawId ? decodeURIComponent(rawId) : undefined,
      mode,
    };
  }

  const entry = Object.entries(workspacePaths).find(([, path]) => path === cleanPath);
  if (entry) return { name: 'workspace', page: entry[0] as Exclude<WorkspacePage, 'home' | 'editor'> };

  return { name: 'not-found' };
}
