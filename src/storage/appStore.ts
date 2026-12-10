import { STORAGE_KEY, load, save, type AppState } from './store';

export interface AppStore {
  get(): AppState;
  update(fn: (s: AppState) => AppState): void;
  subscribe(cb: (s: AppState) => void): () => void;
}

/** In-memory state that persists on every update and follows writes from other tabs/windows. */
export function createAppStore(initial: AppState, storage?: Storage): AppStore {
  let state = initial;
  const subs = new Set<(s: AppState) => void>();
  const notify = () => subs.forEach((cb) => cb(state));

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key !== STORAGE_KEY && e.key !== null) return;
      state = load(storage);
      notify();
    });
  }

  return {
    get: () => state,
    update(fn) {
      state = fn(state);
      save(state, storage);
      notify();
    },
    subscribe(cb) {
      subs.add(cb);
      return () => subs.delete(cb);
    },
  };
}
