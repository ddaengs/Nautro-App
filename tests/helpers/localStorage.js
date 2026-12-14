export function installLocalStorageMock(seed = {}) {
  const store = new Map(Object.entries(seed))
  const api = {
    getItem(key) {
      return store.has(key) ? store.get(key) : null
    },
    setItem(key, value) {
      store.set(key, String(value))
    },
    removeItem(key) {
      store.delete(key)
    },
    clear() {
      store.clear()
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null
    },
    get length() {
      return store.size
    },
    _store: store,
  }
  globalThis.localStorage = api
  return api
}
