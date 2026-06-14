/**
 * Selects the first element matching the CSS selector within a root.
 * @param {string} selector
 * @param {ParentNode} [root=document]
 * @returns {Element|null}
 */
export function $(selector, root = document) {
  return root.querySelector(selector);
}

/**
 * Selects all elements matching the CSS selector within a root.
 * @param {string} selector
 * @param {ParentNode} [root=document]
 * @returns {NodeList}
 */
export function $$(selector, root = document) {
  return root.querySelectorAll(selector);
}

/**
 * Creates a DOM element with optional attributes and children.
 * @param {string} tag - HTML tag name.
 * @param {Object} [attrs={}] - Attribute key/value pairs.
 * @param {...(Element|string)} children - Child nodes or text strings.
 * @returns {Element}
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') {
      node.className = v;
    } else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      node.setAttribute(k, v);
    }
  }
  for (const child of children) {
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}
