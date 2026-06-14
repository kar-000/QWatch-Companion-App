import { describe, it, expect, beforeEach } from 'vitest';
import { renderUnsupportedBanner } from '../../../src/components/UnsupportedBanner.js';

beforeEach(() => {
  document.body.innerHTML = '<div id="container"></div>';
});

describe('renderUnsupportedBanner', () => {
  it('renders the banner into the container', () => {
    const c = document.getElementById('container');
    renderUnsupportedBanner(c);
    expect(c.querySelector('.unsupported-banner')).not.toBeNull();
  });

  it('contains the heading', () => {
    const c = document.getElementById('container');
    renderUnsupportedBanner(c);
    expect(c.querySelector('h2').textContent).toContain('Not Supported');
  });

  it('mentions Chrome and Android', () => {
    const c = document.getElementById('container');
    renderUnsupportedBanner(c);
    expect(c.textContent).toContain('Chrome');
    expect(c.textContent).toContain('Android');
  });

  it('mentions iOS Safari limitation', () => {
    const c = document.getElementById('container');
    renderUnsupportedBanner(c);
    expect(c.textContent).toContain('iOS');
  });

  it('mentions Firefox', () => {
    const c = document.getElementById('container');
    renderUnsupportedBanner(c);
    expect(c.textContent).toContain('Firefox');
  });
});
