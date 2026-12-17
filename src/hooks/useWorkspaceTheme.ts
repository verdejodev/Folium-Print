import { useLayoutEffect, useState } from 'react';

// Shared with landing-next on same-origin deployments.
const key = 'folium-landing-theme';

function readPreference() {
  try {
    const value = localStorage.getItem(key);
    if (value === 'light' || value === 'dark') return value;
  } catch {
    // Storage may be disabled in private browsing.
  }
  return null;
}

export function useWorkspaceTheme() {
  const [preference, setPreference] = useState(readPreference);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  const dark = preference ? preference === 'dark' : systemDark;

  useLayoutEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const syncSystem = () => setSystemDark(media?.matches ?? false);
    const syncStorage = (event: StorageEvent) => {
      if (!event.key || event.key === key) setPreference(readPreference());
    };
    media?.addEventListener('change', syncSystem);
    window.addEventListener('storage', syncStorage);
    return () => {
      media?.removeEventListener('change', syncSystem);
      window.removeEventListener('storage', syncStorage);
    };
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = dark ? 'dark' : 'light';
    return () => { delete root.dataset.theme; };
  }, [dark]);

  function toggleTheme() {
    const next = dark ? 'light' : 'dark';
    const root = document.documentElement;
    root.dataset.themeSwitching = 'true';
    void root.offsetHeight;
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          delete root.dataset.themeSwitching;
        }),
      );
    } else {
      delete root.dataset.themeSwitching;
    }
    setPreference(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      // Keep the preference in React state for this session.
    }
  }

  return { dark, toggleTheme };
}
