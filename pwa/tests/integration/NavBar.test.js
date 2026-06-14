import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mountNavBar } from '../../src/components/NavBar.js';
import AppState from '../../src/state/AppState.js';

// Stub Router.go to prevent navigation side effects
vi.mock('../../src/router.js', () => ({
  default: { go: vi.fn(), currentHash: () => '#/' },
}));

let navRoot;
let navbar;

beforeEach(() => {
  AppState._reset();
  navRoot = document.createElement('div');
  document.body.append(navRoot);
  navbar = mountNavBar(navRoot);
});

afterEach(() => {
  navbar.unmount();
  navRoot.remove();
});

describe('NavBar', () => {
  it('renders 4 navigation tabs', () => {
    expect(navRoot.querySelectorAll('.nav-tab')).toHaveLength(4);
  });

  it('shows disconnected dot when bleStatus is disconnected', () => {
    const dot = navRoot.querySelector('.connection-dot');
    expect(dot.classList.contains('disconnected')).toBe(true);
  });

  it('shows connected dot when bleStatus is connected', () => {
    AppState.set({ bleStatus: 'connected', device: { name: 'Q', id: 'x' } });
    const dot = navRoot.querySelector('.connection-dot');
    expect(dot.classList.contains('connected')).toBe(true);
  });

  it('unmount removes the nav element', () => {
    navbar.unmount();
    expect(navRoot.querySelector('.nav-bar')).toBeNull();
  });

  it('tab labels include Home, Steps, WiFi, Settings', () => {
    const labels = [...navRoot.querySelectorAll('.nav-label')].map(l => l.textContent);
    expect(labels).toContain('Home');
    expect(labels).toContain('Steps');
    expect(labels).toContain('WiFi');
    expect(labels).toContain('Settings');
  });
});
