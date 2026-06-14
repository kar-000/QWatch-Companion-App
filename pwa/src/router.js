/**
 * Hash-based SPA router.
 * On hash change, unmounts the current view and mounts the new one.
 * Each view module must export { mount(container), unmount() }.
 */

let _currentView = null;
let _container = null;
let _routes = {};
let _hashListener = null;

const Router = {
  /**
   * Initialises the router.
   * @param {HTMLElement} container - The element views are mounted into.
   * @param {Record<string, { mount: Function, unmount: Function }>} routes
   */
  init(container, routes) {
    _container = container;
    _routes = routes;
    if (_hashListener) window.removeEventListener('hashchange', _hashListener);
    _hashListener = () => Router._navigate();
    window.addEventListener('hashchange', _hashListener);
    Router._navigate();
  },

  /** Programmatically navigate to a route. */
  go(hash) {
    window.location.hash = hash;
  },

  _navigate() {
    const hash = window.location.hash || '#/';
    const view = _routes[hash] ?? _routes['#/'];

    if (_currentView?.unmount) {
      _currentView.unmount();
    }
    _container.innerHTML = '';
    _currentView = view;
    if (view?.mount) {
      view.mount(_container);
    }
  },

  /** Returns the active hash (for testing). */
  currentHash() {
    return window.location.hash || '#/';
  },
};

export default Router;
