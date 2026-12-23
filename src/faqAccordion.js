/* Can Trencadis — Accessible ARIA FAQ Accordion */

export function initFaqAccordion(rootDoc = document) {
  if (!rootDoc) return;
  const containers = Array.from(rootDoc.querySelectorAll('[data-faq-accordion]'));
  if (!containers.length) return;

  const isReducedMotion = () =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const closeTimers = new WeakMap();

  const ensurePanelInner = (panel) => {
    if (!panel) return;
    if (panel.firstElementChild && panel.firstElementChild.classList.contains('faq-panel-inner')) {
      return;
    }
    const inner = rootDoc.createElement('div');
    inner.className = 'faq-panel-inner';
    while (panel.firstChild) {
      inner.appendChild(panel.firstChild);
    }
    panel.appendChild(inner);
  };

  const setPanelState = (btn, panel, open, immediate = false) => {
    const item = btn.closest('.faq-item');
    btn.setAttribute('aria-expanded', String(open));
    if (!panel) {
      if (item) item.classList.toggle('is-open', open);
      return;
    }

    const pending = closeTimers.get(panel);
    if (pending) {
      window.clearTimeout(pending);
      closeTimers.delete(panel);
    }

    if (open) {
      panel.hidden = false;
      if (immediate || isReducedMotion()) {
        if (item) item.classList.add('is-open');
      } else {
        window.requestAnimationFrame(() => {
          if (btn.getAttribute('aria-expanded') === 'true' && item) {
            item.classList.add('is-open');
          }
        });
      }
      return;
    }

    if (item) item.classList.remove('is-open');
    if (immediate || isReducedMotion() || panel.hidden) {
      panel.hidden = true;
      return;
    }

    const timer = window.setTimeout(() => {
      if (btn.getAttribute('aria-expanded') !== 'true') {
        panel.hidden = true;
      }
      closeTimers.delete(panel);
    }, 290);
    closeTimers.set(panel, timer);
  };

  containers.forEach((container) => {
    if (container.dataset.faqBound === 'true') return;
    container.dataset.faqBound = 'true';

    const triggers = Array.from(container.querySelectorAll('[data-faq-trigger]'));
    if (!triggers.length) return;

    const closeAllExcept = (activeTrigger) => {
      triggers.forEach((btn) => {
        if (btn === activeTrigger) return;
        const panelId = btn.getAttribute('aria-controls');
        const panel = panelId ? rootDoc.getElementById(panelId) : null;
        setPanelState(btn, panel, false, false);
      });
    };

    triggers.forEach((btn, idx) => {
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? rootDoc.getElementById(panelId) : null;
      ensurePanelInner(panel);
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      setPanelState(btn, panel, expanded, true);

      btn.addEventListener('click', () => {
        const nextOpen = btn.getAttribute('aria-expanded') !== 'true';
        closeAllExcept(nextOpen ? btn : null);
        setPanelState(btn, panel, nextOpen, false);
      });

      btn.addEventListener('keydown', (e) => {
        let nextIdx = -1;
        if (e.key === 'ArrowDown') nextIdx = (idx + 1) % triggers.length;
        else if (e.key === 'ArrowUp') nextIdx = (idx - 1 + triggers.length) % triggers.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = triggers.length - 1;

        if (nextIdx >= 0 && triggers[nextIdx]) {
          e.preventDefault();
          triggers[nextIdx].focus();
        }
      });
    });
  });
}
