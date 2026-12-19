/* Can Trencadis — Metallic Gold Footer Wordmark */

function renderWordmark(el) {
  el.innerHTML = '';
  const word = document.createElement('span');
  word.className = 'gold-text';
  word.textContent = 'CAN TRENCADIS';
  const dot = document.createElement('span');
  dot.className = 'footer-ember-dot';
  dot.setAttribute('aria-hidden', 'true');
  el.appendChild(word);
  el.appendChild(dot);
}

export function initFooterBrand(scope = document) {
  const root = scope || document;
  const host = root.querySelector('#footer-brand');
  if (!host || host.dataset.footerBrandBound === '1') return;
  if (host.querySelector('img.footer-brand-logo')) {
    host.dataset.footerBrandBound = '1';
    return;
  }
  host.dataset.footerBrandBound = '1';
  renderWordmark(host);
}
