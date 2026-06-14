import { describe, it, expect, beforeEach } from 'vitest';
import { $, $$, el } from '../../../src/utils/dom.js';

beforeEach(() => {
  document.body.innerHTML = '<div id="root"><span class="item">A</span><span class="item">B</span></div>';
});

describe('$', () => {
  it('finds element by selector', () => {
    expect($('#root')).not.toBeNull();
  });
  it('returns null when not found', () => {
    expect($('#missing')).toBeNull();
  });
  it('searches within a root element', () => {
    const root = document.getElementById('root');
    expect($('.item', root)).not.toBeNull();
  });
});

describe('$$', () => {
  it('returns all matching elements', () => {
    expect($$('.item')).toHaveLength(2);
  });
  it('returns empty NodeList when no match', () => {
    expect($$('.missing')).toHaveLength(0);
  });
});

describe('el', () => {
  it('creates an element with the correct tag', () => {
    expect(el('div').tagName).toBe('DIV');
  });

  it('sets attributes', () => {
    const node = el('input', { type: 'text', id: 'myInput' });
    expect(node.getAttribute('type')).toBe('text');
    expect(node.getAttribute('id')).toBe('myInput');
  });

  it('sets className via className attr', () => {
    const node = el('div', { className: 'foo bar' });
    expect(node.className).toBe('foo bar');
  });

  it('attaches event listeners via on* attrs', () => {
    let clicked = false;
    const node = el('button', { onClick: () => { clicked = true; } });
    node.click();
    expect(clicked).toBe(true);
  });

  it('appends string children as text nodes', () => {
    const node = el('p', {}, 'Hello');
    expect(node.textContent).toBe('Hello');
  });

  it('appends element children', () => {
    const child = el('span', {}, 'child');
    const parent = el('div', {}, child);
    expect(parent.firstChild).toBe(child);
  });

  it('appends multiple children', () => {
    const node = el('div', {}, 'a', el('span', {}, 'b'));
    expect(node.textContent).toBe('ab');
  });
});
