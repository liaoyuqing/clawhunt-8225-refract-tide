// Namespaced localStorage wrapper: best results, per-level breakpoints, mute flag.
export const STORE_KEY = 'refract-tide:v1';

export function emptyStore() {
  return { version: 1, best: {}, sessions: {}, lastLevelId: null, muted: false };
}

function sanitize(raw) {
  const store = emptyStore();
  if (!raw || typeof raw !== 'object' || raw.version !== 1) return store;
  if (raw.best && typeof raw.best === 'object') {
    for (const [id, rec] of Object.entries(raw.best)) {
      if (rec && typeof rec === 'object' && ['S', 'A', 'B'].includes(rec.rating) && Number.isFinite(rec.score) && Number.isInteger(rec.steps)) {
        store.best[id] = { rating: rec.rating, score: Math.round(rec.score), steps: rec.steps };
      }
    }
  }
  if (raw.sessions && typeof raw.sessions === 'object') {
    for (const [id, value] of Object.entries(raw.sessions)) {
      if (value && typeof value === 'object') {
        store.sessions[id] = {
          levelId: id,
          orientations: Array.isArray(value.orientations) ? value.orientations.slice() : [],
          used: value.used,
          undoCount: value.undoCount,
          undoStack: Array.isArray(value.undoStack) ? value.undoStack.slice() : [],
        };
      }
    }
  }
  if (typeof raw.lastLevelId === 'string') store.lastLevelId = raw.lastLevelId;
  if (typeof raw.muted === 'boolean') store.muted = raw.muted;
  return store;
}

export function loadStore(backing) {
  if (!backing) return emptyStore();
  try {
    const text = backing.getItem(STORE_KEY);
    if (!text) return emptyStore();
    return sanitize(JSON.parse(text));
  } catch {
    return emptyStore();
  }
}

export function saveStore(backing, store) {
  if (!backing) return false;
  try {
    backing.setItem(STORE_KEY, JSON.stringify({ ...store, version: 1 }));
    return true;
  } catch {
    return false;
  }
}

export function memoryBacking(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); },
    keys() { return [...map.keys()]; },
  };
}
