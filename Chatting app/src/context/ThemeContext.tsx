import React, { createContext, useContext, useEffect, useState } from 'react';
import type { AppSettings, WallpaperId } from '../types/chat';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  wallpaper: 'doodle',
  showDoodle: true,
  enterIsSend: true,
  fontSize: 'medium',
  messageSounds: true,
  desktopNotifications: false,
  readReceipts: true,
  lastSeenVisible: 'everyone',
  profilePhotoVisible: 'everyone',
};

export const WALLPAPER_OPTIONS: {
  id: WallpaperId;
  label: string;
  lightBg: string;
  darkBg: string;
}[] = [
  { id: 'doodle', label: 'Default', lightBg: '#f1f5f9', darkBg: '#090d16' },
  { id: 'teal', label: 'Indigo', lightBg: '#e0e7ff', darkBg: '#11132b' },
  { id: 'sage', label: 'Sage', lightBg: '#e4ecd8', darkBg: '#121d16' },
  { id: 'lavender', label: 'Violet', lightBg: '#ede9fe', darkBg: '#1a122e' },
  { id: 'ocean', label: 'Ocean', lightBg: '#dceaf5', darkBg: '#0c1a28' },
  { id: 'midnight', label: 'Slate', lightBg: '#e2e8f0', darkBg: '#0f172a' },
];

interface ThemeContextValue {
  settings: AppSettings;
  isDark: boolean;
  updateSettings: (partial: Partial<AppSettings>) => void;
  resetSettings: () => void;
  chatBgColor: string;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = 'wa_clone_settings_v1';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SETTINGS;
  });

  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && systemDark);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#1e293b' : '#4f46e5');
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const resetSettings = () => setSettings(DEFAULT_SETTINGS);

  const wp = WALLPAPER_OPTIONS.find((w) => w.id === settings.wallpaper) || WALLPAPER_OPTIONS[0];
  const chatBgColor = isDark ? wp.darkBg : wp.lightBg;

  return (
    <ThemeContext.Provider value={{ settings, isDark, updateSettings, resetSettings, chatBgColor }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
