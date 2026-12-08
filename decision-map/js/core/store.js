// Storage logic on top of a tiny backend interface, so it can be tested without a browser.
// Backend: { get(id), getAll(), put(obj), delete(id), clear() } – all async.
// In the browser the backend is IndexedDB (js/platform/idb.js); in tests it is memoryBackend().

import { normalizeCase, sortCases } from './cases.js';

export function createStore(backend) {
  return {
    async listCases() {
      const all = await backend.getAll();
      return sortCases((all || []).map(normalizeCase).filter(Boolean));
    },
    async getCase(id) {
      return normalizeCase(await backend.get(id));
    },
    async saveCase(c) {
      // Store a plain, structured-clone-safe copy.
      await backend.put(JSON.parse(JSON.stringify(c)));
      return c;
    },
    async deleteCase(id) {
      await backend.delete(id);
    },
    async clearAll() {
      await backend.clear();
      if (typeof backend.destroy === 'function') await backend.destroy();
    },
  };
}

export function memoryBackend() {
  const map = new Map();
  const copy = (v) => (v === undefined ? undefined : structuredClone(v));
  return {
    async get(id) { return copy(map.get(id)); },
    async getAll() { return [...map.values()].map(copy); },
    async put(obj) { map.set(obj.id, copy(obj)); },
    async delete(id) { map.delete(id); },
    async clear() { map.clear(); },
    get size() { return map.size; },
  };
}
