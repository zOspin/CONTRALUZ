// Mide el ritmo del reel: altura de pista y fracciones de fundido por plano.
// Uso: node scripts/pruebas/verify-reel.mjs
import { chromium } from 'playwright-core';

const URL = process.env.SHOT_URL || 'http://127.0.0.1:5174/';
const EXE = 'C:/Users/user/AppData/Local/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe';

const browser = await chromium.launch({ executablePath: EXE });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForTimeout(4500);

const d = await page.evaluate(() => {
  // El reel es el unico section con altura inline (style height en svh).
  const track = [...document.querySelectorAll('section')].find((s) => /svh/.test(s.getAttribute('style') || ''));
  const h = track?.offsetHeight ?? 0;
  const vh = window.innerHeight;
  return {
    trackPx: h,
    screens: +(h / vh).toFixed(2),
    porPlanoVh: +(h / 7 / (vh / 100)).toFixed(1),
    fundidoVh: +((h / 7) * 0.13 / (vh / 100)).toFixed(1),
  };
});
console.log('pista:', JSON.stringify(d));
await browser.close();
console.log('OK');