// Undo/redo as an immutable stack of snapshots. Pure.

export function createHistory(state, limit = 100) {
  return { past: [], present: state, future: [], limit };
}

/** Record a new state. Identical states (by value) are ignored. */
export function push(h, state) {
  if (state === h.present || JSON.stringify(state) === JSON.stringify(h.present)) return h;
  const past = [...h.past, h.present];
  while (past.length > h.limit) past.shift();
  return { past, present: state, future: [], limit: h.limit };
}

export function undo(h) {
  if (h.past.length === 0) return h;
  const past = h.past.slice(0, -1);
  return { past, present: h.past[h.past.length - 1], future: [h.present, ...h.future], limit: h.limit };
}

export function redo(h) {
  if (h.future.length === 0) return h;
  const [next, ...future] = h.future;
  return { past: [...h.past, h.present], present: next, future, limit: h.limit };
}

export const canUndo = (h) => h.past.length > 0;
export const canRedo = (h) => h.future.length > 0;
