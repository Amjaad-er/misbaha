import { save, type AppState } from './store';

export interface AppStore {
  get(): AppState;
  update(fn: (s: AppState) => AppState): void;
  subscribe(cb: (s: AppState) => void): () => void;
}

/** In-memory state that persists on every update. */
export function createAppStore(initial: AppState, storage?: Storage): AppStore {
  let state = initial;
  const subs = new Set<(s: AppState) => void>();
  return {
    get: () => state,
    update(fn) {
      state = fn(state);
      save(state, storage);
      subs.forEach((cb) => cb(state));
    },
    subscribe(cb) {
      subs.add(cb);
      return () => subs.delete(cb);
    },
  };
}
