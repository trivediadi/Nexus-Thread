export const PREFERENCES_KEY = 'nexus_preferences';
export const PREFERENCES_EVENT = 'nexus:preferences-updated';

const VALID_SORTS = new Set(['new', 'top', 'hot']);
const VALID_DENSITIES = new Set(['card', 'compact']);

export const DEFAULT_PREFERENCES = {
  defaultSort: 'new',
  feedDensity: 'card',
  autoExpandTldr: false,
};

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
    const stored = localStorage.getItem(PREFERENCES_KEY);
    if (!stored) return { ...DEFAULT_PREFERENCES };
    return sanitizePreferences(JSON.parse(stored));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(partial) {
  const next = sanitizePreferences({ ...getPreferences(), ...partial });
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(PREFERENCES_EVENT, { detail: next }));
  } catch {
    // Ignore storage quota or private-mode failures
  }
  return next;
}
