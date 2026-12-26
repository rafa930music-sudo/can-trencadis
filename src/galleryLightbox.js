/* Can Trencadis — Accessible Gallery Lightbox Modal */
import { detectActiveLang } from './i18n.js';

const COPY = {
  ca: {
    dialogLabel: 'Visor de fotografia ampliada',
    closeBtn: 'Tancar visor',
    prevBtn: 'Fotografia anterior',
    nextBtn: 'Fotografia següent',
    zoomHint: 'Fes clic per ampliar',
  },
  es: {
    dialogLabel: 'Visor de fotografía ampliada',
    closeBtn: 'Cerrar visor',
    prevBtn: 'Fotografía anterior',
    nextBtn: 'Fotografía siguiente',
    zoomHint: 'Haz clic para ampliar',
  },
  en: {
    dialogLabel: 'Expanded photo viewer',
    closeBtn: 'Close viewer',
    prevBtn: 'Previous photo',
    nextBtn: 'Next photo',
    zoomHint: 'Click to enlarge',
  },
};

let bound = false;

function getLang() {
  const l = detectActiveLang();
  return COPY[l] ? l : 'ca';
}

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
  ).filter((el) => el.offsetParent !== null);
}

function extractItemData(triggerEl) {
  const img = triggerEl.querySelector('img');
  const captionEl = triggerEl.querySelector('figcaption, .gallery-card-caption, .editorial-caption');
  const src =
    triggerEl.getAttribute('data-gallery-src') ||
    (img ? img.currentSrc || img.getAttribute('src') || '' : '');
  const alt =
    triggerEl.getAttribute('data-gallery-alt') ||
    (img ? img.getAttribute('alt') || '' : '');
  const caption =
    triggerEl.getAttribute('data-gallery-caption') ||
    (captionEl ? captionEl.textContent.trim() : '') ||
    alt;
  return { src, alt, caption, triggerEl };
}

export function initGalleryLightbox() {
  if (typeof document === 'undefined' || bound) return;
  const triggers = Array.from(document.querySelectorAll('[data-gallery-item]'));
  if (!triggers.length) return;
  bound = true;

  let activeItems = [];
  let activeIndex = 0;
  let lastFocused = null;
  let touchStartX = 0;

  let modal = document.getElementById('ct-gallery-lightbox');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'ct-gallery-lightbox';
    modal.className = 'ct-lightbox';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.hidden = true;
    modal.innerHTML = `
      <div class="ct-lightbox-backdrop" data-lightbox-close></div>
      <div class="ct-lightbox-shell">
        <div class="ct-lightbox-bar">
          <span class="ct-lightbox-counter tabular-nums" data-lightbox-counter></span>
          <button type="button" class="ct-lightbox-close btn-gold-metallic" data-lightbox-close>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="ct-lightbox-stage">
          <button type="button" class="ct-lightbox-nav ct-lightbox-nav--prev btn-gold-metallic" data-lightbox-prev>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m15 18-6-6 6-6"></path>
            </svg>
          </button>
          <figure class="ct-lightbox-figure" data-lightbox-figure>
            <figcaption class="ct-lightbox-caption" data-lightbox-caption></figcaption>
          </figure>
          <button type="button" class="ct-lightbox-nav ct-lightbox-nav--next btn-gold-metallic" data-lightbox-next>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m9 18 6-6-6-6"></path>
            </svg>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  const figureEl = modal.querySelector('[data-lightbox-figure]');
  let imgEl = modal.querySelector('[data-lightbox-img]');
  const captionEl = modal.querySelector('[data-lightbox-caption]');
  const counterEl = modal.querySelector('[data-lightbox-counter]');
  const closeBtn = modal.querySelector('.ct-lightbox-close');
  const prevBtn = modal.querySelector('[data-lightbox-prev]');
  const nextBtn = modal.querySelector('[data-lightbox-next]');
  const stageEl = modal.querySelector('.ct-lightbox-stage');

  const preloadedUrls = new Set();
  const preloadUrl = (url) => {
    if (!url || preloadedUrls.has(url)) return;
    preloadedUrls.add(url);
    try {
      const im = new Image();
      im.decoding = 'async';
      im.src = url;
      if (typeof im.decode === 'function') {
        im.decode().catch(() => {});
      }
    } catch (_) {}
  };

  const syncUi = () => {
    const copy = COPY[getLang()] || COPY.ca;
    modal.setAttribute('aria-label', copy.dialogLabel);
    if (closeBtn) closeBtn.setAttribute('aria-label', copy.closeBtn);
    if (prevBtn) prevBtn.setAttribute('aria-label', copy.prevBtn);
    if (nextBtn) nextBtn.setAttribute('aria-label', copy.nextBtn);

    const item = activeItems[activeIndex];
    if (!item || !figureEl) return;
    if (!imgEl || !imgEl.isConnected) {
      imgEl = document.createElement('img');
      imgEl.className = 'ct-lightbox-img';
      imgEl.setAttribute('data-lightbox-img', '');
      imgEl.loading = 'eager';
      imgEl.decoding = 'async';
      figureEl.insertBefore(imgEl, captionEl || null);
    }
    imgEl.src = item.src;
    imgEl.alt = item.alt || item.caption || '';
    if (captionEl) captionEl.textContent = item.caption || '';
    if (counterEl) counterEl.textContent = `${activeIndex + 1} / ${activeItems.length}`;
    const multi = activeItems.length > 1;
    if (prevBtn) prevBtn.hidden = !multi;
    if (nextBtn) nextBtn.hidden = !multi;
    if (multi) {
      const nextItem = activeItems[(activeIndex + 1) % activeItems.length];
      const prevItem = activeItems[(activeIndex - 1 + activeItems.length) % activeItems.length];
      if (nextItem) preloadUrl(nextItem.src);
      if (prevItem) preloadUrl(prevItem.src);
    }
  };

  let closeTimer = 0;
  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const openAt = (triggerEl) => {
    const items = Array.from(document.querySelectorAll('[data-gallery-item]'))
      .map(extractItemData)
      .filter((it) => Boolean(it.src));
    if (!items.length) return;

    window.clearTimeout(closeTimer);
    activeItems = items;
    const foundIdx = items.findIndex((it) => it.triggerEl === triggerEl);
    activeIndex = foundIdx >= 0 ? foundIdx : 0;
    lastFocused = document.activeElement;

    syncUi();
    modal.hidden = false;
    document.body.classList.add('is-lightbox-open');
    if (prefersReducedMotion()) {
      modal.classList.add('is-open');
    } else {
      window.requestAnimationFrame(() => {
        if (!modal.hidden) modal.classList.add('is-open');
      });
    }
    window.setTimeout(() => {
      if (closeBtn instanceof HTMLElement) {
        try {
          closeBtn.focus({ preventScroll: true });
        } catch (_) {
          closeBtn.focus();
        }
      }
    }, 10);
  };

  const closeModal = () => {
    if (modal.hidden) return;
    window.clearTimeout(closeTimer);
    modal.classList.remove('is-open');
    document.body.classList.remove('is-lightbox-open');
    if (prefersReducedMotion()) {
      modal.hidden = true;
      if (imgEl && imgEl.isConnected) {
        imgEl.remove();
        imgEl = null;
      }
    } else {
      closeTimer = window.setTimeout(() => {
        if (!modal.classList.contains('is-open')) {
          modal.hidden = true;
          if (imgEl && imgEl.isConnected) {
            imgEl.remove();
            imgEl = null;
          }
        }
      }, 240);
    }
    if (lastFocused instanceof HTMLElement) {
      try {
        lastFocused.focus({ preventScroll: true });
      } catch (_) {
        lastFocused.focus();
      }
    }
  };

  const step = (delta) => {
    if (activeItems.length <= 1) return;
    activeIndex = (activeIndex + delta + activeItems.length) % activeItems.length;
    syncUi();
  };

  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    if (!modal.hidden) {
      if (target.closest('[data-lightbox-close]')) {
        e.preventDefault();
        closeModal();
        return;
      }
      if (target.closest('[data-lightbox-prev]')) {
        e.preventDefault();
        step(-1);
        return;
      }
      if (target.closest('[data-lightbox-next]')) {
        e.preventDefault();
        step(1);
        return;
      }
    }

    const galleryTrigger = target.closest('[data-gallery-item]');
    if (galleryTrigger && !target.closest('a, button:not([data-gallery-item])')) {
      e.preventDefault();
      openAt(galleryTrigger);
    }
  });

  const handleIntentPreload = (ev) => {
    const target = ev.target instanceof Element ? ev.target.closest('[data-gallery-item]') : null;
    if (!target) return;
    const data = extractItemData(target);
    if (data && data.src) preloadUrl(data.src);
  };

  document.addEventListener('pointerenter', handleIntentPreload, { capture: true, passive: true });
  document.addEventListener('focusin', handleIntentPreload);

  document.addEventListener('keydown', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (modal.hidden) {
      if ((e.key === 'Enter' || e.key === ' ') && target && target.hasAttribute('data-gallery-item')) {
        e.preventDefault();
        openAt(target);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
      return;
    }
    if (e.key === 'Tab') {
      const focusables = getFocusableElements(modal);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  if (stageEl) {
    stageEl.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches && e.touches[0]) touchStartX = e.touches[0].clientX;
      },
      { passive: true }
    );
    stageEl.addEventListener(
      'touchend',
      (e) => {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 48) {
          step(dx < 0 ? 1 : -1);
        }
      },
      { passive: true }
    );
  }
}
