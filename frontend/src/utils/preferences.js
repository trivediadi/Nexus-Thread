import { useSyncExternalStore } from 'react';

export const PREFERENCES_KEY = 'nexus_preferences';
export const PREFERENCES_EVENT = 'nexus:preferences-updated';

const VALID_SORTS = new Set(['new', 'top', 'hot']);
const VALID_DENSITIES = new Set(['card', 'compact']);

export const DEFAULT_PREFERENCES = {
  defaultSort: 'new',
  feedDensity: 'card',
  autoExpandTldr: false,
};

let cachedRaw = undefined;
let cachedSnapshot = DEFAULT_PREFERENCES;

function sanitizePreferences(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PREFERENCES };
  }

  return {
    defaultSort: VALID_SORTS.has(raw.defaultSort)
      ? raw.defaultSort
      : DEFAULT_PREFERENCES.defaultSort,
    feedDensity: VALID_DENSITIES.has(raw.feedDensity)
      ? raw.feedDensity
      : DEFAULT_PREFERENCES.feedDensity,
    autoExpandTldr:
      typeof raw.autoExpandTldr === 'boolean'
        ? raw.autoExpandTldr
        : DEFAULT_PREFERENCES.autoExpandTldr,
  };
}

export function getPreferences() {
  try {
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    cachedRaw = raw;
    cachedSnapshot = raw ? sanitizePreferences(JSON.parse(raw)) : DEFAULT_PREFERENCES;
    return cachedSnapshot;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(partial) {
  const next = sanitizePreferences({ ...getPreferences(), ...partial });
  try {
    const serialized = JSON.stringify(next);
    localStorage.setItem(PREFERENCES_KEY, serialized);
    cachedRaw = serialized;
    cachedSnapshot = next;
    window.dispatchEvent(new CustomEvent(PREFERENCES_EVENT, { detail: next }));
  } catch {
    cachedSnapshot = next;
  }
  return next;
}

function subscribePreferences(callback) {
  const handleStorage = (event) => {
    if (event.key === PREFERENCES_KEY || event.key === null) {
      callback();
    }
  };
  window.addEventListener(PREFERENCES_EVENT, callback);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(PREFERENCES_EVENT, callback);
    window.removeEventListener('storage', handleStorage);
  };
}

export function usePreferences() {
  return useSyncExternalStore(
    subscribePreferences,
    getPreferences,
    () => DEFAULT_PREFERENCES
  );
}
