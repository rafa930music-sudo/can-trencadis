/* Can Trencadis — End-to-End Playwright Verification Suite (read-only against dist/) */
import http from 'http';
import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const distDir = path.resolve(process.cwd(), 'dist');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.pdf': 'application/pdf',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
};

function parseHeadersFile() {
  const headersPath = path.resolve(process.cwd(), '_headers');
  if (!fs.existsSync(headersPath)) return {};
  const lines = fs.readFileSync(headersPath, 'utf8').split(/\r?\n/);
  const map = {};
  let inGlobal = false;
  for (const line of lines) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) {
      inGlobal = line.trim() === '/*';
      continue;
    }
    if (!inGlobal) continue;
    const idx = line.indexOf(':');
    if (idx > 0) {
      map[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  return map;
}

const globalHeaders = parseHeadersFile();

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(distDir, reqPath === '/' ? 'index.html' : reqPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      const hdrs = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
      if (ext === '.html') {
        Object.assign(hdrs, globalHeaders);
      }
      res.writeHead(200, hdrs);
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

function findExecutablePath() {
  const candidates = [
    '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ];
  return candidates.find((p) => fs.existsSync(p));
}

async function run() {
  assert.ok(fs.existsSync(distDir), 'dist/ directory missing. Run npm run build first.');
  const { server, baseUrl } = await startStaticServer();
  const executablePath = findExecutablePath();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });

  const report = {
    cookiesDesktop: null,
    cookiesMobile: null,
    carta: null,
    reservar: null,
    pagesChecked: [],
  };

  try {
    // 1. Cookie banner overlap & close test (1280x800 & 375x800)
    for (const [label, vp] of [
      ['cookiesDesktop', { width: 1280, height: 800 }],
      ['cookiesMobile', { width: 375, height: 800 }],
    ]) {
      const ctx = await browser.newContext({ viewport: vp });
      const page = await ctx.newPage();
      await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(3200);
      const openState = await page.evaluate(() => {
        const isContainerVisible = (el) => {
          if (!el) return false;
          const s = getComputedStyle(el);
          return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0.05;
        };
        const rect = (el) => {
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height };
        };
        const ov = (a, b) => a && b && a.w > 0 && b.w > 0 && a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
        const banner = document.querySelector('#ct-cookie-banner');
        const fl = document.querySelector('.floating-left');
        const fr = document.querySelector('.floating-actions');
        const bR = rect(banner);
        return {
          bannerOpen: isContainerVisible(banner),
          hasBodyClass: document.body.classList.contains('has-cookie-banner'),
          floatLHidden: !isContainerVisible(fl),
          floatRHidden: !isContainerVisible(fr),
          cookieOverlapsFloatL: isContainerVisible(fl) && ov(bR, rect(fl)),
          cookieOverlapsFloatR: isContainerVisible(fr) && ov(bR, rect(fr)),
        };
      });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      const afterEsc = await page.evaluate(() => {
        const isBtnVisible = (el) => {
          if (!el) return false;
          const s = getComputedStyle(el);
          const child = el.querySelector('button, a');
          const cs = child ? getComputedStyle(child) : s;
          return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0.5 && cs.pointerEvents !== 'none';
        };
        return {
          bannerGone: !document.querySelector('#ct-cookie-banner'),
          hasBodyClassAfter: document.body.classList.contains('has-cookie-banner'),
          floatLVisibleAfter: isBtnVisible(document.querySelector('.floating-left')),
          floatRVisibleAfter: isBtnVisible(document.querySelector('.floating-actions')),
        };
      });
      report[label] = { ...openState, ...afterEsc };
      assert.equal(openState.bannerOpen, true, `${label}: cookie banner did not open`);
      assert.equal(openState.hasBodyClass, true, `${label}: body.has-cookie-banner missing`);
      assert.equal(openState.cookieOverlapsFloatL, false, `${label}: cookie banner overlaps floating-left`);
      assert.equal(openState.cookieOverlapsFloatR, false, `${label}: cookie banner overlaps floating-actions`);
      assert.equal(afterEsc.hasBodyClassAfter, false, `${label}: body.has-cookie-banner not cleared on Escape`);
      assert.equal(afterEsc.floatLVisibleAfter, true, `${label}: floating-left did not return after Escape`);
      assert.equal(afterEsc.floatRVisibleAfter, true, `${label}: floating-actions did not return after Escape`);
      await ctx.close();
    }

    // 2. carta.html no double render (+ noscript check)
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      await page.goto(`${baseUrl}/carta.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2800);
      const cartaState = await page.evaluate(() => {
        const vis = (el) => {
          if (!el) return false;
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
        };
        const pro = document.querySelector('#carta-pro-root');
        const full = document.querySelector('#full-menu-body');
        const proVisibleDishes = pro
          ? [...pro.querySelectorAll('[data-dish-id]')].filter(vis).length
          : 0;
        const fullVisibleItems = full
          ? [...full.querySelectorAll('article, .dish-card, [data-dish-id], .menu-row')].filter(vis).length
          : 0;
        return {
          proVisible: vis(pro),
          fullVisible: vis(full),
          proVisibleDishes,
          fullVisibleItems,
          bodyScrollH: document.body.scrollHeight,
        };
      });
      report.carta = cartaState;
      assert.equal(cartaState.proVisible, true, 'carta.html: #carta-pro-root should be visible');
      assert.equal(cartaState.fullVisible, false, 'carta.html: #full-menu-body should be hidden when #carta-pro-root hydrates');
      assert.equal(cartaState.proVisibleDishes, 52, `carta.html: expected 52 visible dishes, got ${cartaState.proVisibleDishes}`);
      assert.equal(cartaState.fullVisibleItems, 0, `carta.html: expected 0 visible fallback items, got ${cartaState.fullVisibleItems}`);
      await ctx.close();

      // noscript check
      const nsCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
      const nsPage = await nsCtx.newPage();
      await nsPage.goto(`${baseUrl}/carta.html`, { waitUntil: 'domcontentloaded' });
      const nsState = await nsPage.evaluate(() => {
        const pro = document.querySelector('#carta-pro-root');
        const full = document.querySelector('#full-menu-body');
        return {
          proDisplay: pro ? getComputedStyle(pro).display : null,
          fullDisplay: full ? getComputedStyle(full).display : null,
        };
      });
      report.cartaNoscript = nsState;
      assert.equal(nsState.proDisplay, 'none', 'carta.html (noscript): #carta-pro-root should be display:none');
      assert.equal(nsState.fullDisplay, 'block', 'carta.html (noscript): #full-menu-body should be display:block');
      await nsCtx.close();
    }

    // 3. reservar.html form checks
    {
      const ctx = await browser.newContext({ viewport: { width: 375, height: 800 } });
      const page = await ctx.newPage();
      await page.goto(`${baseUrl}/reservar.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2600);
      const resState = await page.evaluate(() => {
        const hp = document.querySelector('input[name="b_url_security"]');
        const dateEl = document.querySelector('input[type="date"]');
        const privacy = document.querySelector('input[type="checkbox"]');
        const theFork = document.querySelector('a[href*="thefork"]');
        return {
          dateMin: dateEl ? dateEl.min : null,
          dateVal: dateEl ? dateEl.value : null,
          hasPrivacyCheck: Boolean(privacy),
          hasTheFork: Boolean(theFork),
          hpAriaHidden: hp ? hp.getAttribute('aria-hidden') : null,
          hpTabIndex: hp ? hp.getAttribute('tabindex') : null,
        };
      });
      report.reservar = resState;
      assert.ok(resState.dateMin, 'reservar.html: date input min missing');
      assert.equal(resState.hasPrivacyCheck, true, 'reservar.html: privacy checkbox missing');
      assert.equal(resState.hasTheFork, true, 'reservar.html: TheFork link missing');
      assert.equal(resState.hpAriaHidden, 'true', 'reservar.html: honeypot aria-hidden must be true');
      assert.equal(resState.hpTabIndex, '-1', 'reservar.html: honeypot tabindex must be -1');
      await ctx.close();
    }

    // 4. Console / CSP / CLS check across 5 public pages at 1280x800 and 375x800
    const pages = ['index.html', 'carta.html', 'reservar.html', 'visita.html', 'contacto.html'];
    for (const pName of pages) {
      for (const vp of [
        { width: 1280, height: 800 },
        { width: 375, height: 800 },
      ]) {
        const ctx = await browser.newContext({ viewport: vp });
        const page = await ctx.newPage();
        await page.addInitScript(() => {
          window.__ctCls = 0;
          try {
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                if (!entry.hadRecentInput) window.__ctCls += entry.value;
              }
            }).observe({ type: 'layout-shift', buffered: true });
          } catch (_) {}
        });
        const consoleErrs = [];
        const pageErrs = [];
        const cspViolations = [];
        page.on('console', (msg) => {
          if (msg.type() === 'error') {
            const txt = msg.text();
            if (/content security policy|refused to/i.test(txt)) cspViolations.push(txt);
            else if (!/fonts\.googleapis|fonts\.gstatic|plausible\.io|formbase\.dev|supabase\.co|openfreemap\.org/i.test(txt)) {
              consoleErrs.push(txt);
            }
          }
        });
        page.on('pageerror', (err) => pageErrs.push(String(err)));
        await page.goto(`${baseUrl}/${pName}`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(2400);
        const cls = await page.evaluate(() => Number((window.__ctCls || 0).toFixed(4)));
        report.pagesChecked.push({ page: pName, vp: `${vp.width}x${vp.height}`, consoleErrs, pageErrs, cspViolations, cls });
        assert.equal(consoleErrs.length, 0, `${pName} ${vp.width}x${vp.height} console errors: ${consoleErrs.join('; ')}`);
        assert.equal(pageErrs.length, 0, `${pName} ${vp.width}x${vp.height} page errors: ${pageErrs.join('; ')}`);
        assert.equal(cspViolations.length, 0, `${pName} ${vp.width}x${vp.height} CSP violations: ${cspViolations.join('; ')}`);
        await ctx.close();
      }
    }

    // 5. MapLibre custom map checks (visita.html & contacto.html)
    report.maplibre = {};
    for (const mapPage of ['visita.html', 'contacto.html']) {
      // 5a. Default load + scroll into view + zero Google Maps iframes
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const mapCspViolations = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error' && /content security policy|refused to/i.test(msg.text())) {
          mapCspViolations.push(msg.text());
        }
      });
      await page.goto(`${baseUrl}/${mapPage}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1800);
      await page.evaluate(() => {
        const el = document.querySelector('.ct-map[data-map-lazy]');
        if (el) el.scrollIntoView({ behavior: 'instant', block: 'center' });
      });
      await page.waitForTimeout(1800);
      const mapState = await page.evaluate(() => {
        const el = document.querySelector('.ct-map[data-map-lazy]');
        const iframes = [...document.querySelectorAll('iframe')];
        const gmapsIframes = iframes.filter((f) => /google\.com\/maps/i.test(f.src || '')).length;
        const fallback = el?.querySelector('.ct-map-fallback');
        const marker = el?.querySelector('.ct-map-marker');
        const attrib = el?.querySelector('.maplibregl-ctrl-attrib');
        return {
          hasMapContainer: Boolean(el),
          mapObserved: el?.dataset.mapObserved || null,
          mapState: el?.dataset.mapState || null,
          googleMapsIframes: gmapsIframes,
          fallbackVisible: fallback ? !fallback.hidden && getComputedStyle(fallback).display !== 'none' : false,
          hasMarker: Boolean(marker),
          hasAttribution: Boolean(attrib),
        };
      });

      let markerInteraction = { tested: false, reason: 'marker not mounted (likely headless WebGL unavailable or offline tiles)' };
      if (mapState.hasMarker) {
        await page.click('.ct-map-marker');
        await page.waitForTimeout(250);
        const opened = await page.evaluate(() => {
          const card = document.querySelector('.ct-map-card');
          const marker = document.querySelector('.ct-map-marker');
          return {
            cardOpen: Boolean(card && !card.hidden && card.classList.contains('is-open')),
            roleDialog: card?.getAttribute('role') === 'dialog',
            ariaExpanded: marker?.getAttribute('aria-expanded'),
          };
        });
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
        const closed = await page.evaluate(() => {
          const card = document.querySelector('.ct-map-card');
          const marker = document.querySelector('.ct-map-marker');
          return {
            cardHidden: Boolean(card && card.hidden),
            ariaExpandedAfter: marker?.getAttribute('aria-expanded'),
            focusReturnedToMarker: document.activeElement === marker,
          };
        });
        markerInteraction = { tested: true, ...opened, ...closed };
      }

      // 5b. saveData fallback test
      const sdCtx = await browser.newContext({ viewport: { width: 375, height: 800 } });
      const sdPage = await sdCtx.newPage();
      await sdPage.addInitScript(() => {
        try {
          Object.defineProperty(navigator, 'connection', {
            configurable: true,
            get: () => ({ saveData: true }),
          });
        } catch (_) {}
      });
      await sdPage.goto(`${baseUrl}/${mapPage}`, { waitUntil: 'domcontentloaded' });
      await sdPage.waitForTimeout(1800);
      const saveDataState = await sdPage.evaluate(() => {
        const el = document.querySelector('.ct-map[data-map-lazy]');
        const fallback = el?.querySelector('.ct-map-fallback');
        return {
          mapState: el?.dataset.mapState || null,
          fallbackVisible: fallback ? !fallback.hidden && getComputedStyle(fallback).display !== 'none' : false,
        };
      });
      await sdCtx.close();
      await ctx.close();

      report.maplibre[mapPage] = { ...mapState, cspViolations: mapCspViolations, markerInteraction, saveDataFallback: saveDataState };
      assert.equal(mapState.hasMapContainer, true, `${mapPage}: .ct-map[data-map-lazy] missing`);
      assert.equal(mapState.googleMapsIframes, 0, `${mapPage}: unexpected Google Maps iframe`);
      assert.equal(mapCspViolations.length, 0, `${mapPage}: CSP violations: ${mapCspViolations.join('; ')}`);
      assert.equal(saveDataState.mapState, 'fallback', `${mapPage}: saveData should trigger fallback`);
      assert.equal(saveDataState.fallbackVisible, true, `${mapPage}: fallback card should be visible under saveData`);
    }

    // 6. Order cart lifecycle & legacy storage migration check
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();

      // 6a. Fresh incognito check on index.html
      await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1800);
      const indexCart = await page.evaluate(() => ({
        lsV2: localStorage.getItem('ct_order_cart_v2'),
        ssV2: sessionStorage.getItem('ct_order_cart_v2'),
        floatRootEmpty: (document.getElementById('order-floating-root')?.innerHTML || '').trim() === '',
        badgeVisible: Boolean(document.querySelector('.order-floating-badge')),
        count: Number(document.querySelector('.order-count-num')?.getAttribute('data-count') || 0),
      }));

      // 6b. Inject stale legacy ct_order_cart (6,80 € patates-braves) and navigate to carta.html
      await page.evaluate(() => {
        localStorage.setItem(
          'ct_order_cart',
          JSON.stringify({
            'patates-braves': { id: 'patates-braves', name: 'Patates Braves Can Trencadis', priceStr: '6,80 €', priceNum: 6.8, qty: 1 },
          })
        );
      });
      await page.goto(`${baseUrl}/carta.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2400);
      const cartaEmptyAfterLegacy = await page.evaluate(() => ({
        legacyCleared: localStorage.getItem('ct_order_cart') === null,
        lsV2: localStorage.getItem('ct_order_cart_v2'),
        badgeHidden: !document.querySelector('.order-floating-badge'),
        count: Number(document.querySelector('.order-count-num')?.getAttribute('data-count') || 0),
      }));

      // 6c. Add first dish manually on carta.html
      const addBtns = page.locator('#carta-pro-root .btn-order:not([disabled])');
      await addBtns.nth(0).click();
      await page.waitForTimeout(350);
      const afterFirstAdd = await page.evaluate(() => {
        const badge = document.querySelector('.order-count-num');
        return {
          badgeText: badge?.textContent?.trim() || null,
          badgeAriaLive: badge?.getAttribute('aria-live') || null,
          badgeHidden: badge ? badge.hidden : true,
          totalText: document.querySelector('.order-floating-total')?.textContent?.trim() || null,
          lsV2Present: localStorage.getItem('ct_order_cart_v2') !== null,
        };
      });

      // 6d. Add second dish manually
      await addBtns.nth(1).click();
      await page.waitForTimeout(350);
      const afterSecondAdd = await page.evaluate(() => ({
        badgeText: document.querySelector('.order-count-num')?.textContent?.trim() || null,
        totalText: document.querySelector('.order-floating-total')?.textContent?.trim() || null,
      }));

      // 6e. Reload and verify persistence under ct_order_cart_v2
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2200);
      const afterReload = await page.evaluate(() => ({
        badgeText: document.querySelector('.order-count-num')?.textContent?.trim() || null,
        totalText: document.querySelector('.order-floating-total')?.textContent?.trim() || null,
      }));

      // 6f. Dismiss cookie banner if open, then open cart modal and clear order
      const cookieVisible = await page.locator('#ct-cookie-banner.is-open').isVisible().catch(() => false);
      if (cookieVisible) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(350);
      }
      await page.click('#order-open-tray-btn');
      await page.waitForTimeout(200);
      await page.click('#order-tray-clear-btn');
      await page.waitForTimeout(250);
      const afterClear = await page.evaluate(() => ({
        lsV2: localStorage.getItem('ct_order_cart_v2'),
        ssV2: sessionStorage.getItem('ct_order_cart_v2'),
        badgeHidden: !document.querySelector('.order-floating-badge'),
        count: Number(document.querySelector('.order-count-num')?.getAttribute('data-count') || 0),
        emptyTitleVisible: Boolean(document.querySelector('.order-tray-empty-title')),
      }));

      await ctx.close();

      report.cart = {
        cartEmptyOnLoad: indexCart.floatRootEmpty && cartaEmptyAfterLegacy.badgeHidden,
        badgeHidden: indexCart.badgeVisible === false && cartaEmptyAfterLegacy.badgeHidden,
        badgeAfterAdd: afterFirstAdd.badgeText,
        indexCart,
        cartaEmptyAfterLegacy,
        afterFirstAdd,
        afterSecondAdd,
        afterReload,
        afterClear,
      };

      assert.equal(indexCart.floatRootEmpty, true, 'index.html: cart floating root should be empty on incognito load');
      assert.equal(indexCart.lsV2, null, 'index.html: ct_order_cart_v2 should be null on incognito load');
      assert.equal(cartaEmptyAfterLegacy.legacyCleared, true, 'carta.html: legacy ct_order_cart should be cleared');
      assert.equal(cartaEmptyAfterLegacy.badgeHidden, true, 'carta.html: badge should be hidden when empty');
      assert.equal(afterFirstAdd.badgeText, '1', 'carta.html: badge should be "1" after first manual add');
      assert.equal(afterFirstAdd.badgeAriaLive, 'polite', 'carta.html: badge must have aria-live="polite"');
      assert.equal(afterSecondAdd.badgeText, '2', 'carta.html: badge should be "2" after second manual add');
      assert.equal(afterReload.badgeText, '2', 'carta.html: manual cart should persist across reload');
      assert.equal(afterClear.lsV2, null, 'carta.html: ct_order_cart_v2 should be removed after clearing cart');
      assert.equal(afterClear.badgeHidden, true, 'carta.html: badge should hide after clearing cart');
      assert.equal(afterClear.emptyTitleVisible, true, 'carta.html: empty state message should be visible inside modal');
    }

    console.log(JSON.stringify({ ok: true, report }, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error('[test-e2e] FAILED:', err);
  process.exit(1);
});
