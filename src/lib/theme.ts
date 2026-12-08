import { useSyncExternalStore } from 'react';
import type { Theme } from './types';

// The initial theme is applied by an inline script in index.html before the
// first paint. This module keeps every toggle on the page in sync afterward.

const listeners = new Set<() => void>();

function readTheme(): Theme {
    return document.documentElement.classList.contains('dark')
        ? 'dark'
        : 'light';
}

export function setTheme(theme: Theme) {
    try {
        localStorage.setItem('theme', theme);
    } catch {
        // Storage can be unavailable in private windows. The toggle still
        // works for the current page.
    }
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    listeners.forEach((listener) => listener());
}

export function useTheme(): [Theme, (theme: Theme) => void] {
    const theme = useSyncExternalStore(
        (onChange) => {
            listeners.add(onChange);
            return () => listeners.delete(onChange);
        },
        readTheme,
        () => 'dark' as Theme,
    );
    return [theme, setTheme];
}
