import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

const memoryCache: Record<string, string> = {};
let initialized = false;

/**
 * Pre-loads all storage values into memory.
 * Must be awaited on application startup (e.g. in main.tsx)
 * before mounting the React components.
 */
export const initStorage = async (): Promise<void> => {
  if (initialized) return;

  try {
    if (Capacitor.isNativePlatform()) {
      const { keys } = await Preferences.keys();
      for (const key of keys) {
        const { value } = await Preferences.get({ key });
        if (value !== null) {
          memoryCache[key] = value;
        }
      }
    } else {
      // Fallback for Web browser storage to cache
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          memoryCache[key] = localStorage.getItem(key) || '';
        }
      }
    }
  } catch (error) {
    console.error('Failed to initialize storage wrapper:', error);
  } finally {
    initialized = true;
  }
};

/**
 * Synchronously retrieves a value from the storage cache.
 */
export const getStorageItem = (key: string): string | null => {
  if (Capacitor.isNativePlatform()) {
    return memoryCache[key] ?? null;
  }
  return localStorage.getItem(key);
};

/**
 * Sets a value in the cache and persists it back to platform storage.
 */
export const setStorageItem = (key: string, value: string): void => {
  memoryCache[key] = value;
  if (Capacitor.isNativePlatform()) {
    void Preferences.set({ key, value }).catch((err) => {
      console.error('Capacitor Preferences set error:', err);
    });
  } else {
    localStorage.setItem(key, value);
  }
};

/**
 * Removes a value from the cache and deletes it from platform storage.
 */
export const removeStorageItem = (key: string): void => {
  delete memoryCache[key];
  if (Capacitor.isNativePlatform()) {
    void Preferences.remove({ key }).catch((err) => {
      console.error('Capacitor Preferences remove error:', err);
    });
  } else {
    localStorage.removeItem(key);
  }
};
