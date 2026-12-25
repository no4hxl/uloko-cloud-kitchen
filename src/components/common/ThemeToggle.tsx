import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type StoredScheme = 'light' | 'dark' | null;

const STORAGE_KEY = 'color-scheme';

/** Reads the user's explicit theme override (`light` | `dark`) from `localStorage`. */
function getStoredScheme(): StoredScheme {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

/** Detects the OS/browser preferred color scheme via `prefers-color-scheme`. */
function getSystemScheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Syncs `<meta name="color-scheme">` so CSS `light-dark()` tokens switch immediately. */
function applyMetaScheme(scheme: StoredScheme) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', scheme ?? 'light dark');
  }
}

/**
 * Two-state color-scheme toggle backed by <meta name="color-scheme">.
 * Stores an explicit "light" or "dark" override only when it differs from the
 * current system preference, and removes it when returning to the system default.
 */
export const ThemeToggle: React.FC = () => {
  const [stored, setStored] = useState<StoredScheme>(() =>
    typeof window !== 'undefined' ? getStoredScheme() : null
  );
  const [system, setSystem] = useState<'light' | 'dark'>(() => getSystemScheme());

  const renderedScheme = stored ?? system;

  useEffect(() => {
    applyMetaScheme(stored);
  }, [stored]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (event: MediaQueryListEvent) => {
      setSystem(event.matches ? 'dark' : 'light');
    };
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        const next = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null;
        setStored(next);
        applyMetaScheme(next);
      }
    };

    media.addEventListener('change', handleMediaChange);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      media.removeEventListener('change', handleMediaChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const handleToggle = () => {
    const target: 'light' | 'dark' = renderedScheme === 'dark' ? 'light' : 'dark';
    const currentSystem = getSystemScheme();
    const nextStored: StoredScheme = target === currentSystem ? null : target;

    try {
      if (nextStored === null) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, nextStored);
      }
    } catch {
      // Still apply in-memory even if storage is unavailable
    }

    setStored(nextStored);
    applyMetaScheme(nextStored);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="flex items-center justify-center w-9 h-9 rounded-full bg-brand-bg-surface hover:bg-brand-bg-elevated border border-brand-border-subtle text-brand-text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent-primary/40"
      aria-label={renderedScheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={renderedScheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <Sun className="theme-toggle-sun w-4 h-4 text-brand-accent-primary" aria-hidden="true" />
      <Moon className="theme-toggle-moon w-4 h-4 text-brand-accent-primary" aria-hidden="true" />
      <span className="sr-only">
        {renderedScheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      </span>
    </button>
  );
};
