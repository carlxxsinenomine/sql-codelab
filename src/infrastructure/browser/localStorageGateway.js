const DEFAULT_STORAGE_KEY = 'sql-codelab:state';

function getDefaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function createLocalStorageGateway({
  storage = getDefaultStorage(),
  key = DEFAULT_STORAGE_KEY,
} = {}) {
  return {
    load() {
      try {
        const raw = storage?.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },
    save(state) {
      try {
        storage?.setItem(key, JSON.stringify(state));
      } catch {
        // Persistence is best-effort when storage is full or blocked.
      }
    },
    clear() {
      try {
        storage?.removeItem(key);
      } catch {
        // Ignore unavailable storage.
      }
    },
  };
}

export { createLocalStorageGateway, DEFAULT_STORAGE_KEY };
