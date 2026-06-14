/**
 * Observable application state store.
 * Tiny pub/sub — no library needed for a five-screen app.
 */

const DEFAULT_STATE = {
  bleStatus: 'disconnected',
  device: null,
  battery: null,
  wifiConnected: false,
  ntpSynced: false,
  steps: [],
  settings: { clockMode: 'digital', watchFace: 'Neon Digital', stepCounter: true },
  lastWeather: null,
  error: null,
};

let _state = { ...DEFAULT_STATE };
const _listeners = new Set();

const AppState = {
  /**
   * Returns a shallow copy of the current state.
   * @returns {typeof DEFAULT_STATE}
   */
  get() {
    return { ..._state };
  },

  /**
   * Merges a partial update into state and notifies all subscribers.
   * @param {Partial<typeof DEFAULT_STATE>} patch
   */
  set(patch) {
    _state = { ..._state, ...patch };
    for (const fn of _listeners) fn({ ..._state });
  },

  /**
   * Subscribes to state changes.
   * @param {(state: typeof DEFAULT_STATE) => void} callback
   * @returns {() => void} Unsubscribe function.
   */
  subscribe(callback) {
    _listeners.add(callback);
    return () => _listeners.delete(callback);
  },

  /** Resets state to defaults (useful in tests). */
  _reset() {
    _state = { ...DEFAULT_STATE };
    _listeners.clear();
  },
};

export default AppState;
