// Diagnostico del solapamiento del hero: opacidades computadas y progreso.
// Uso: node scripts/pruebas/diag-hero.mjs
import { chromium } from 'playwright-core';

const URL = process.env.SHOT_URL || 'http://127.0.0.1:5174/';
const OUT = process.env.SHOT_DIR || 'C:/Users/user/AppData/Local/Temp/opencode';
const EXE = 'C:/Users/user/AppData/Local/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe';

const browser = await chromium.launch({ executablePath: EXE });
const page = await browser.newPage({ viewport: { width: 1349, height: 621 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e).slice(0, 150)));
await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForTimeout(4500);
const diag = await page.evaluate(() => {
  const inicio = document.getElementById('inicio');
  const blocks = inicio ? [...inicio.querySelectorAll(':scope div.sticky > div[class*="shell"]')].length : -1;
  // Los 3 bloques: motion.div absolute inset-x-0 bottom-0 dentro del shell de contenido
  const all = [...document.querySelectorAll('#inicio .sticky .shell > div.absolute')];
  return {
    scrollY: window.scrollY,
    lenisScroll: window.__lenis?.scroll ?? null,
    blocks: all.map((el) => ({
      opacity: getComputedStyle(el).opacity,
      transform: getComputedStyle(el).transform.slice(0, 40),
      text: el.textContent.slice(0, 30).replace(/\s+/g, ' '),
    })),
  };
});
console.log(JSON.stringify(diag, null, 1));
console.log('errores:', errors.length ? errors.join(' | ') : 'ninguno');
await page.screenshot({ path: `${OUT}/bug_hero.png` });
await browser.close();
console.log('OK');
