/**
 * Can Trencadis — Grabación y montaje en 1 paso (6 escenas × 10s = 60s · 1280x720 30fps)
 * Reutiliza Playwright + ffmpeg-static (mismo patrón que scripts/export-video.mjs).
 * Solo escribe en exports/ (no modifica src/, public/, admin/ ni dist/).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ffmpegStatic from 'ffmpeg-static';

// Cambiar en 1 segundo a '93 450 89 70' si el restaurante confirma ese número antes de la entrega
const PHONE_DISPLAY = '934 50 89 78';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.resolve(rootDir, 'dist');
const exportsDir = path.resolve(rootDir, 'exports');
const tmpDir = path.resolve(exportsDir, '.tmp_recopilatorio');
const outputFile = path.resolve(exportsDir, 'can-trencadis-recopilatorio.mp4');
const audioPath = path.resolve(rootDir, 'public', 'assets', 'audio', 'ambiente.mp3');
const srtEsPath = path.resolve(exportsDir, 'subtitulos_es.srt');

const FFMPEG = ffmpegStatic || '/usr/bin/ffmpeg';
const FFPROBE = fs.existsSync('/usr/bin/ffprobe') ? '/usr/bin/ffprobe' : 'ffprobe';

// Garantizar binario ffmpeg para Playwright recordVideo sin requerir permisos root en /ms-playwright
if (!fs.existsSync('/ms-playwright/ffmpeg-1013/ffmpeg-linux') && fs.existsSync(FFMPEG)) {
  const pwCache = '/tmp/ct-pw-browsers';
  const pwFfmpegDir = path.join(pwCache, 'ffmpeg-1013');
  const pwFfmpegBin = path.join(pwFfmpegDir, 'ffmpeg-linux');
  fs.mkdirSync(pwFfmpegDir, { recursive: true });
  if (!fs.existsSync(pwFfmpegBin)) {
    fs.symlinkSync(FFMPEG, pwFfmpegBin);
  }
  process.env.PLAYWRIGHT_BROWSERS_PATH = pwCache;
}

const { chromium } = await import('playwright');

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.log('[recopilatorio] dist/ no encontrado; ejecutando npm run build...');
  execSync('npm run build', { cwd: rootDir, stdio: 'inherit' });
}

fs.mkdirSync(exportsDir, { recursive: true });
fs.rmSync(tmpDir, { recursive: true, force: true });
fs.mkdirSync(tmpDir, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.mp3': 'audio/mpeg',
  '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon',
};

const mobileStageHtml = (base) => `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8" /><title>Can Trencadís Móvil</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:1280px;height:720px;overflow:hidden;background:#050706;color:#f7f2e9;font-family:"Plus Jakarta Sans","DejaVu Sans",sans-serif}
  .wrap{width:1280px;height:720px;display:flex;align-items:center;justify-content:center;gap:56px;background:radial-gradient(ellipse 68% 60% at 50% 45%,rgba(13,25,18,.78),#050706 80%);position:relative}
  .phone{width:292px;height:604px;padding:10px;border-radius:30px;background:linear-gradient(145deg,#1b2e24,#0d1912 60%,#050706);border:2px solid #d4af37;box-shadow:0 20px 56px rgba(0,0,0,.85)}
  .phone iframe{width:375px;height:812px;border:0;border-radius:22px;transform:scale(0.72);transform-origin:top left;background:#0d1912}
  .info{max-width:500px;display:flex;flex-direction:column;gap:14px}
  .kicker{font-size:14px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:#e8c766}
  h1{font-family:"Fraunces","Playfair Display","DejaVu Serif",serif;font-size:40px;line-height:1.1;color:#f7f2e9}
  p{font-size:18px;line-height:1.48;color:#ece1d1}
  .brand-end{display:flex;align-items:center;gap:14px;margin-top:8px;padding-top:14px;border-top:1px solid rgba(212,175,55,.45)}
  .brand-end img.iso{width:44px;height:44px;object-fit:contain}
  .brand-end img.logo{height:30px;width:auto;object-fit:contain}
  .contact{font-size:16px;font-weight:700;color:#e8c766;letter-spacing:.05em}
</style></head>
<body><main class="wrap">
  <div class="phone"><iframe id="mf" src="${base}/carta.html?lang=es"></iframe></div>
  <div class="info">
    <span class="kicker">Mobile First · 375 × 812 px</span>
    <h1>Rápida, clara y lista en cualquier bolsillo</h1>
    <p>Misma carta interactiva, 14 alérgenos UE, PDF A4 y reserva directa sin descargas ni apps intermedias.</p>
    <p class="contact">Rambla del Poblenou, 88 · cantrencadis.com · ${PHONE_DISPLAY}</p>
    <div class="brand-end">
      <img class="iso" src="${base}/isotipo.webp" alt="Isotipo Can Trencadís" />
      <img class="logo" src="${base}/logotipo.webp" alt="Can Trencadís" />
    </div>
  </div>
</main></body></html>`;

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/__mobile-stage.html') {
    const host = req.headers.host || '127.0.0.1';
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(mobileStageHtml(`http://${host}`));
    return;
  }
  let filePath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath);
  if (!path.extname(filePath)) {
    if (fs.existsSync(`${filePath}.html`)) filePath = `${filePath}.html`;
    else if (fs.existsSync(path.join(filePath, 'index.html'))) filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

const CONSENT_JSON = JSON.stringify({
  version: '2026-12',
  timestamp: '2026-12-24T17:00:00.000Z',
  categories: { necesarias: true, analiticas: true, funcionales: true, marketing: false },
});

const CHROMIUM_EXEC = fs.existsSync('/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell')
  ? '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell'
  : fs.existsSync('/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell')
    ? '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell'
    : chromium.executablePath();

const browser = await chromium.launch({
  executablePath: CHROMIUM_EXEC,
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader'],
});

async function smoothScroll(page, dy, ms) {
  await page.evaluate(
    ({ d, t }) =>
      new Promise((resolve) => {
        const y0 = window.scrollY;
        const s = performance.now();
        const f = (n) => {
          const p = Math.min(1, (n - s) / t);
          window.scrollTo(0, y0 + d * (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2));
          if (p < 1) requestAnimationFrame(f);
          else resolve();
        };
        requestAnimationFrame(f);
      }),
    { d: dy, t: ms }
  );
}

function getDuration(file) {
  try {
    const d = parseFloat(
      execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file], {
        encoding: 'utf8',
      }).trim()
    );
    return Number.isFinite(d) && d > 0.5 ? d : 10.0;
  } catch {
    return 10.0;
  }
}

const normClips = [];

async function captureClip(idx, { skipSplash = true, adminAuth = false, lang = 'es' }, fn) {
  const num = String(idx).padStart(2, '0');
  console.log(`[recopilatorio] ▶ Grabando clip ${num}/06 (1280x720)...`);
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    recordVideo: { dir: tmpDir, size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();

  await page.addInitScript(
    ({ c, s, a, l }) => {
      try {
        localStorage.setItem('ct_cookie_consent_v1', c);
        localStorage.setItem('ct-lang', l);
        localStorage.setItem('cantrencadis_lang', l);
        localStorage.setItem('ct_admin_lang_v1', l);
        if (s) {
          sessionStorage.setItem('ct_splash_seen', '1');
          document.documentElement.classList.remove('ct-preloading', 'ct-nav-entering');
          document.documentElement.setAttribute('data-ct-splash-done', '1');
          document.addEventListener('DOMContentLoaded', () => {
            document.documentElement.classList.remove('ct-preloading', 'ct-nav-entering');
            document.documentElement.setAttribute('data-ct-splash-done', '1');
            document.body?.classList.remove('is-splashing');
            document.querySelectorAll('#ct-splash, .ct-splash, .splash-screen').forEach((el) => el.remove());
          });
        }
        if (a) {
          sessionStorage.setItem(
            'ct_admin_session_v1',
            JSON.stringify({
              access_token: 'demo-owner',
              expires_at: Date.now() + 3600_000,
              user: { id: 'owner-demo', email: 'direccio@cantrencadis.com', app_metadata: { role: 'owner' } },
            })
          );
        }
      } catch (_) {}
    },
    { c: CONSENT_JSON, s: skipSplash, a: adminAuth, l: lang }
  );

  // Evitar cuelgues en descargas externas y simular API admin si aplica
  await page.route('https://**', async (route) => {
    const u = route.request().url();
    if (u.includes('supabase.co/functions/v1/menu-cms')) {
      const m = fs.readFileSync(path.join(distDir, 'data', 'menu.json'), 'utf8');
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: JSON.parse(m), source: 'demo' }) });
    }
    if (u.includes('supabase.co/rest/v1/reservas')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    }
    return route.abort();
  });

  await fn(page);
  await page.close();
  await context.close();

  const rawWebm = await page.video().path();
  const rawDur = getDuration(rawWebm);
  const ratio = (10.0 / rawDur).toFixed(6);
  const mp4Out = path.join(tmpDir, `clip-${num}.mp4`);

  execFileSync(
    FFMPEG,
    [
      '-y',
      '-i',
      rawWebm,
      '-vf',
      `scale=1280:720:flags=lanczos,setpts=${ratio}*PTS,fps=30,tpad=stop_mode=clone:stop_duration=1,trim=duration=10.0,setpts=PTS-STARTPTS`,
      '-an',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '19',
      '-pix_fmt',
      'yuv420p',
      mp4Out,
    ],
    { stdio: 'ignore' }
  );

  normClips.push(mp4Out);
  try {
    fs.unlinkSync(rawWebm);
  } catch (_) {}
  console.log(`[recopilatorio] ✓ Clip ${num} listo (raw ${rawDur.toFixed(1)}s -> 10.0s exactos)`);
}

try {
  // 1. /index.html (Splash selva + Hero y scroll por portada y reseñas)
  await captureClip(1, { skipSplash: false, lang: 'es' }, async (page) => {
    await page.goto(`${baseUrl}/index.html?lang=es`, { waitUntil: 'load' });
    await page.waitForTimeout(3600);
    await smoothScroll(page, 1800, 3200);
    await page.waitForTimeout(1200);
  });

  // 2. /carta.html (KPIs 6/52, búsqueda "arròs" y alérgenos UE)
  await captureClip(2, { lang: 'ca' }, async (page) => {
    await page.goto(`${baseUrl}/carta.html?lang=ca`, { waitUntil: 'load' });
    await page.waitForTimeout(1100);
    await smoothScroll(page, 280, 900);
    const search = page.locator('#carta-search-input, input[type="search"]').first();
    if (await search.count()) {
      await search.click();
      await search.type('arròs', { delay: 110 });
      await page.waitForTimeout(1300);
      const clr = page.locator('#carta-search-clear');
      if ((await clr.count()) && (await clr.isVisible())) await clr.click();
    }
    const algBtn = page.locator('[data-carta-allergen-toggle], .carta-allergen-toggle-btn').first();
    if (await algBtn.count()) {
      await algBtn.click();
      await page.waitForTimeout(1300);
    }
    await smoothScroll(page, 900, 1400);
  });

  // 3. /carta.html?lang=ca -> es -> en (Cambio instantáneo de idioma)
  await captureClip(3, { lang: 'ca' }, async (page) => {
    await page.goto(`${baseUrl}/carta.html?lang=ca`, { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    await page.goto(`${baseUrl}/carta.html?lang=es`, { waitUntil: 'load' });
    await page.waitForTimeout(2000);
    await page.goto(`${baseUrl}/carta.html?lang=en`, { waitUntil: 'load' });
    await page.waitForTimeout(2200);
  });

  // 4. /reservar.html y /visita.html (Formulario de reserva + mapa Poblenou)
  await captureClip(4, { lang: 'es' }, async (page) => {
    await page.goto(`${baseUrl}/reservar.html?lang=es`, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    await smoothScroll(page, 240, 700);
    const dInp = page.locator('input[id^="res-date-"]').first();
    if (await dInp.count()) {
      await dInp.fill('2026-12-26');
      await dInp.dispatchEvent('change');
      await page.waitForTimeout(1100);
    }
    await page.goto(`${baseUrl}/visita.html?lang=es`, { waitUntil: 'load' });
    await page.waitForTimeout(900);
    const map = page.locator('.ct-map').first();
    if (await map.count()) {
      await map.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1800);
    }
  });

  // 5. /admin.html y /admin/menu/index.html (Banderas SVG + 52 platos)
  await captureClip(5, { lang: 'es', adminAuth: true }, async (page) => {
    await page.goto(`${baseUrl}/admin.html`, { waitUntil: 'load' });
    await page.waitForTimeout(900);
    const lt = page.locator('[data-admin-lang-toggle]').first();
    if (await lt.count()) {
      await lt.click();
      await page.waitForTimeout(450);
      const caBtn = page.locator('[data-admin-lang="ca"]').first();
      if (await caBtn.count()) await caBtn.click();
      await page.waitForTimeout(1000);
    }
    await page.goto(`${baseUrl}/admin/menu/index.html`, { waitUntil: 'load' });
    await page.waitForTimeout(1300);
    const editBtn = page.locator('.admin-dish-card [data-open-sheet]').first();
    if (await editBtn.count()) {
      await editBtn.click().catch(() => {});
      await page.waitForTimeout(1800);
    }
  });

  // 6. /carta.html en móvil 375x812 + cierre marca
  await captureClip(6, { skipSplash: true, lang: 'es' }, async (page) => {
    await page.goto(`${baseUrl}/__mobile-stage.html`, { waitUntil: 'load' });
    await page.waitForTimeout(2600);
    await page.evaluate(() => {
      const f = document.getElementById('mf');
      if (f && f.contentWindow) f.contentWindow.scrollTo({ top: 360, behavior: 'smooth' });
    });
    await page.waitForTimeout(3200);
  });
} finally {
  await browser.close();
  server.close();
}

// Unir los 6 clips + música ambiente + subtítulos ES quemados en exports/can-trencadis-recopilatorio.mp4
const concatTxt = path.join(tmpDir, 'concat.txt');
fs.writeFileSync(concatTxt, normClips.map((c) => `file '${c.replace(/'/g, "'\\''")}'`).join('\n'));

const srtEsc = srtEsPath.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
console.log('\n[recopilatorio] ▶ Ensamblando MP4 final con audio y subtítulos...');

execFileSync(
  FFMPEG,
  [
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    concatTxt,
    '-stream_loop',
    '-1',
    '-i',
    audioPath,
    '-vf',
    `subtitles='${srtEsc}':force_style='FontName=DejaVu Sans,FontSize=12,PrimaryColour=&H00E9F2F7&,OutlineColour=&H00060705&,BackColour=&H99060705&,BorderStyle=3,Outline=1,Shadow=0,MarginV=16'`,
    '-af',
    'atrim=duration=60.0,afade=t=in:st=0:d=1.2,afade=t=out:st=57.8:d=2.2',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-r',
    '30',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-t',
    '60.0',
    '-movflags',
    '+faststart',
    outputFile,
  ],
  { stdio: 'inherit' }
);

fs.rmSync(tmpDir, { recursive: true, force: true });
const mb = (fs.statSync(outputFile).size / (1024 * 1024)).toFixed(2);
console.log(`\n[recopilatorio] ✓ GENERADO: ${path.relative(rootDir, outputFile)} (${mb} MB · 60.0s · 1280x720 · 30fps)`);
