import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import Router from '../../src/router.js';

function makeView(name) {
  return {
    name,
    mountCalls: [],
    unmountCalls: [],
    mount(container) { this.mountCalls.push(container); },
    unmount() { this.unmountCalls.push(true); },
  };
}

let container;

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
  window.location.hash = '';
});

afterEach(() => {
  container.remove();
  // Clean up event listeners by re-assigning (JSDOM limitation)
  window.location.hash = '';
});

describe('Router', () => {
  it('calls mount on the matched route on init', () => {
    const home = makeView('home');
    Router.init(container, { '#/': home });
    expect(home.mountCalls).toHaveLength(1);
    expect(home.mountCalls[0]).toBe(container);
  });

  it('clears container before mounting new view', () => {
    container.innerHTML = '<p>old content</p>';
    const home = makeView('home');
    Router.init(container, { '#/': home });
    expect(container.querySelector('p')).toBeNull();
  });

  it('falls back to #/ for unknown hashes', () => {
    window.location.hash = '#/unknown';
    const home = makeView('home');
    Router.init(container, { '#/': home });
    expect(home.mountCalls).toHaveLength(1);
  });

  it('unmounts current view before mounting new one', () => {
    const home = makeView('home');
    const wifi = makeView('wifi');
    Router.init(container, { '#/': home, '#/wifi': wifi });
    // Simulate hash change
    window.location.hash = '#/wifi';
    window.dispatchEvent(new Event('hashchange'));
    expect(home.unmountCalls).toHaveLength(1);
    expect(wifi.mountCalls).toHaveLength(1);
  });

  it('Router.go() sets the hash', () => {
    const home = makeView('home');
    Router.init(container, { '#/': home });
    Router.go('#/wifi');
    expect(window.location.hash).toBe('#/wifi');
  });

  it('currentHash() returns the active hash', () => {
    const home = makeView('home');
    Router.init(container, { '#/': home });
    expect(Router.currentHash()).toBe('#/');
  });
});
