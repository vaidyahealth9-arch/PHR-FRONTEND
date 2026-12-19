import { getStorageItem, setStorageItem } from './storage';

export const SETTINGS_STORAGE_KEY = 'phr_settings_v1';
export const SETTINGS_CHANGED_EVENT = 'phr-settings-changed';

export type ThemeId = 'clinical' | 'wellness' | 'obsidian';

export type AppSettings = {
  pushNotifications: boolean;
  smsAlerts: boolean;
  darkMode: boolean;
  theme: ThemeId;
  largeText: boolean;
  analyticsSharing: boolean;
};

export const DEFAULT_SETTINGS: AppSettings = {
  pushNotifications: true,
  smsAlerts: true,
  darkMode: false,
  theme: 'clinical',
  largeText: false,
  analyticsSharing: false,
};

export const loadAppSettings = (): AppSettings => {
  const raw = getStorageItem(SETTINGS_STORAGE_KEY);
  if (!raw) return DEFAULT_SETTINGS;

  try {
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const merged: AppSettings = { ...DEFAULT_SETTINGS, ...parsed };
    // Migrate legacy darkMode boolean to obsidian theme if theme wasn't explicitly saved
    if (!parsed.theme && parsed.darkMode) {
      merged.theme = 'obsidian';
    }
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const saveAppSettings = (next: AppSettings) => {
  setStorageItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(SETTINGS_CHANGED_EVENT, { detail: next }));
};

export const applyThemeFromSettings = (settings: AppSettings) => {
  const theme: ThemeId = settings.theme || (settings.darkMode ? 'obsidian' : 'clinical');
  const isDark = theme === 'obsidian';

  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.setAttribute('data-textsize', settings.largeText ? 'large' : 'normal');
  document.documentElement.classList.toggle('dark', isDark);
  document.body.classList.toggle('dark', isDark);
};
