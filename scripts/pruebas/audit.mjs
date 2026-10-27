// Auditoria funcional: errores consola, requests fallidos, overflow, rutas.
// Uso: node scripts/pruebas/audit.mjs
import { chromium } from 'playwright-core';

const URL = process.env.SHOT_URL || 'http://127.0.0.1:5174/';
const EXE = 'C:/Users/user/AppData/Local/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe';

const browser = await chromium.launch({ executablePath: EXE });

async function checkRoute(path, width = 1440, scrollTo = null) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  const errors = [];
  const failed = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 150)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 150)); });
  page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url().slice(-60)}`); });
  await page.goto(URL + '#/' .replace('#/', '') + path.replace(/^\//, ''), { waitUntil: 'networkidle' });
  await page.waitForTimeout(4500);
  if (scrollTo !== null) {
    await page.evaluate((y) => window.__lenis?.scrollTo(y, { immediate: true }) ?? window.scrollTo(0, y), scrollTo);
    await page.waitForTimeout(1200);
  }
  const layout = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
    h1: document.querySelector('h1')?.textContent?.slice(0, 40) ?? '(sin h1)',
    imgs: [...document.images].length,
    brokenImgs: [...document.images].filter((i) => i.naturalWidth === 0 && !i.complete === false).length,
  }));
  console.log(`[${path} @${width}] h1="${layout.h1}" imgs=${layout.imgs} overflow=${layout.scrollW - layout.innerW}px errores=${errors.length ? errors.join(' | ') : 'no'} fallidos=${failed.length ? failed.join(' | ') : 'no'}`);
  await page.close();
}

await checkRoute('/');
await checkRoute('/', 360);
await checkRoute('/proyecto/liuto');
await checkRoute('/proyecto/no-existe');
await checkRoute('/ruta-inventada');
await checkRoute('/', 1440, 3000);
await browser.close();
console.log('OK');
