import { createLocalStorageGateway, DEFAULT_STORAGE_KEY } from './localStorageGateway.js';

function createFakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    },
  };
}

describe('createLocalStorageGateway', () => {
  it('saves, loads, and clears state using the configured key', () => {
    const storage = createFakeStorage();
    const gateway = createLocalStorageGateway({ storage });

    expect(gateway.load()).toBeNull();
    gateway.save({ activeId: 1, tabs: ['a'] });
    expect(gateway.load()).toEqual({ activeId: 1, tabs: ['a'] });
    expect(storage.getItem(DEFAULT_STORAGE_KEY)).toBe(JSON.stringify({ activeId: 1, tabs: ['a'] }));

    gateway.clear();
    expect(gateway.load()).toBeNull();
  });

  it('returns null for malformed persisted data', () => {
    const storage = createFakeStorage({ [DEFAULT_STORAGE_KEY]: '{bad json' });
    const gateway = createLocalStorageGateway({ storage });

    expect(gateway.load()).toBeNull();
  });

  it('degrades gracefully when storage throws', () => {
    const storage = {
      getItem() { throw new Error('blocked'); },
      setItem() { throw new Error('quota'); },
      removeItem() { throw new Error('blocked'); },
    };
    const gateway = createLocalStorageGateway({ storage });

    expect(gateway.load()).toBeNull();
    expect(() => gateway.save({ ok: true })).not.toThrow();
    expect(() => gateway.clear()).not.toThrow();
  });

  it('supports an injected storage key', () => {
    const storage = createFakeStorage();
    const gateway = createLocalStorageGateway({ storage, key: 'custom-key' });

    gateway.save({ value: 42 });
    expect(storage.getItem('custom-key')).toBe('{"value":42}');
  });
});
