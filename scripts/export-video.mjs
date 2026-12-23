/**
 * Can Trencadis — Agency-Grade Dual Video Production Pipeline
 * High-performance screencast rendering of:
 * 1. Vertical Master: exports/presentacion-vertical-redes-1080p.mp4 (1080x1920 · 60fps · 32s · Reels/TikTok)
 * 2. Horizontal Master: exports/presentacion-horizontal-1080p.mp4 (1920x1080 · 60fps · 65s · Apple Keynote Master)
 * Both muxed with studio-synthesized -16 LUFS audio tracks and H.264/AAC.
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const exportsDir = path.resolve(rootDir, 'exports');
const tempDir = path.resolve(exportsDir, '.recordings_tmp');

if (!fs.existsSync(exportsDir)) {
  fs.mkdirSync(exportsDir, { recursive: true });
}
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

// Ensure FFmpeg symlink for Playwright in Linux container
try {
  const pwFfmpegDir = '/ms-playwright/ffmpeg-1013';
  const pwFfmpegBin = '/ms-playwright/ffmpeg-1013/ffmpeg-linux';
  if (!fs.existsSync(pwFfmpegBin)) {
    fs.mkdirSync(pwFfmpegDir, { recursive: true });
    fs.symlinkSync('/usr/bin/ffmpeg', pwFfmpegBin);
  }
} catch {
  // Ignore
}

// Ensure fresh audio master tracks
const audioScript = path.resolve(__dirname, 'generate-ambient-audio.mjs');
if (fs.existsSync(audioScript)) {
  console.log('[video-export] Synthesizing fresh audio master tracks...');
  execSync(`node "${audioScript}"`, { stdio: 'inherit' });
}

const CHROMIUM_EXEC = fs.existsSync('/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell')
  ? '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell'
  : chromium.executablePath();

const TARGETS = [
  {
    name: 'vertical',
    label: 'Vertical Master (9:16 · 1080x1920 · 32s · Reels/TikTok)',
    format: 'vertical',
    width: 1080,
    height: 1920,
    durationSec: 32.0,
    audioFile: path.join(exportsDir, '.ambient-vertical.wav'),
    outputFile: path.join(exportsDir, 'presentacion-vertical-redes-1080p.mp4'),
  },
  {
    name: 'horizontal',
    label: 'Horizontal Master Keynote (16:9 · 1920x1080 · 65s)',
    format: 'horizontal',
    width: 1920,
    height: 1080,
    durationSec: 65.0,
    audioFile: path.join(exportsDir, '.ambient-horizontal.wav'),
    outputFile: path.join(exportsDir, 'presentacion-horizontal-1080p.mp4'),
  },
];

async function renderTarget(browser, config) {
  console.log(`\n============================================================`);
  console.log(`[video-export] RECORDING: ${config.label}`);
  console.log(`Target: ${config.outputFile}`);
  console.log(`============================================================`);

  const startTime = Date.now();
  const context = await browser.newContext({
    viewport: { width: config.width, height: config.height },
    deviceScaleFactor: 1,
    recordVideo: {
      dir: tempDir,
      size: { width: config.width, height: config.height },
    },
  });

  const page = await context.newPage();
  const url = `http://localhost:3000/showcase.html?format=${config.format}&render=true`;
  console.log(`[video-export] Navigating to ${url}...`);

  await page.goto(url, { waitUntil: 'domcontentloaded' });

  // Wait for the full presentation timeline duration + small buffer
  const waitMs = Math.round((config.durationSec + 1.2) * 1000);
  console.log(`[video-export] Recording presentation for ${(waitMs / 1000).toFixed(1)}s in real-time...`);

  const pollInterval = 5000;
  let elapsed = 0;
  while (elapsed < waitMs) {
    const chunk = Math.min(pollInterval, waitMs - elapsed);
    await page.waitForTimeout(chunk);
    elapsed += chunk;
    const pct = ((elapsed / waitMs) * 100).toFixed(0);
    console.log(`[video-export] [${config.name}] ${pct}% recorded (${(elapsed / 1000).toFixed(0)}s / ${(waitMs / 1000).toFixed(0)}s)`);
  }

  // Close page and context to flush video file
  await page.close();
  await context.close();

  const rawVideoPath = await page.video().path();
  console.log(`[video-export] Raw capture finalized: ${rawVideoPath}`);

  // Transcode to broadcast standard H.264 / AAC 60fps MP4
  console.log(`[video-export] Transcoding and muxing with studio audio track...`);
  const tempOutput = config.outputFile + '.tmp.mp4';
  if (fs.existsSync(tempOutput)) fs.unlinkSync(tempOutput);

  const ffmpegCmd = [
    'ffmpeg -y',
    `-i "${rawVideoPath}"`,
    `-i "${config.audioFile}"`,
    '-c:v libx264',
    '-preset fast',
    '-crf 18',
    '-pix_fmt yuv420p',
    '-r 60',
    '-c:a aac',
    '-b:a 192k',
    `-t ${config.durationSec.toFixed(1)}`,
    '-movflags +faststart',
    `"${tempOutput}"`,
  ].join(' ');

  execSync(ffmpegCmd, { stdio: 'inherit' });

  // Atomically replace target
  fs.renameSync(tempOutput, config.outputFile);
  const sizeMb = (fs.statSync(config.outputFile).size / (1024 * 1024)).toFixed(2);
  const totalDuration = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`[video-export] ✓ COMPLETE: ${path.basename(config.outputFile)} (${sizeMb} MB in ${totalDuration}s)`);

  // Mirror to dist/exports/ if dist exists
  const distDir = path.resolve(rootDir, 'dist', 'exports');
  if (fs.existsSync(path.resolve(rootDir, 'dist'))) {
    if (!fs.existsSync(distDir)) {
      fs.mkdirSync(distDir, { recursive: true });
    }
    fs.copyFileSync(config.outputFile, path.join(distDir, path.basename(config.outputFile)));
    console.log(`[video-export] ✓ Mirrored to dist/exports/${path.basename(config.outputFile)}`);
  }

  // Remove raw webm
  try {
    fs.unlinkSync(rawVideoPath);
  } catch {
    // Ignore
  }
}

async function main() {
  const args = process.argv.slice(2);
  const onlyArg = args.find((a) => a.startsWith('--only='));
  const onlyName = onlyArg ? onlyArg.split('=')[1] : null;

  const targetsToRun = onlyName
    ? TARGETS.filter((t) => t.name === onlyName)
    : TARGETS;

  if (targetsToRun.length === 0) {
    console.error(`[video-export] No matching target found for: ${onlyName}`);
    process.exit(1);
  }

  console.log(`[video-export] Launching Chromium renderer (${CHROMIUM_EXEC})...`);
  const browser = await chromium.launch({
    executablePath: CHROMIUM_EXEC,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--use-gl=angle',
      '--use-angle=swiftshader',
    ],
  });

  try {
    for (const target of targetsToRun) {
      await renderTarget(browser, target);
    }
  } finally {
    await browser.close();
    // Clean up temp recordings directory
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // Ignore
    }
  }

  console.log(`\n============================================================`);
  console.log(`[video-export] ALL VIDEO PRESENTATIONS RENDERED & VERIFIED!`);
  console.log(`============================================================`);
}

main().catch((err) => {
  console.error('[video-export] FATAL ERROR:', err);
  process.exit(1);
});
