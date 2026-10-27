// Verifica hero: una sola escena visible, sin choques, en N viewports.
// Uso: node scripts/pruebas/verify-hero.mjs
import { chromium } from 'playwright-core';

const URL = process.env.SHOT_URL || 'http://127.0.0.1:5174/';
const OUT = process.env.SHOT_DIR || 'C:/Users/user/AppData/Local/Temp/opencode';
const EXE = 'C:/Users/user/AppData/Local/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe';

const SIZES = [
  [1280, 600], [1349, 621], [1366, 768], [1536, 864],
  [1920, 1080], [2560, 1440], [3440, 1440], [390, 844],
];

const browser = await chromium.launch({ executablePath: EXE });

async function stage(page, frac) {
  // frac: 0 | 0.5 | 0.85 del track del hero (300svh)
  await page.evaluate((f) => {
    const track = document.getElementById('inicio');
    const y = track.getBoundingClientRect().top + window.scrollY + track.offsetHeight * f;
    window.__lenis?.scrollTo(y, { immediate: true }) ?? window.scrollTo(0, y);
  }, frac);
  await page.waitForTimeout(900);
  return page.evaluate(() => {
    const blocks = [...document.querySelectorAll('#inicio [data-hero-content] > div')];
    const vis = blocks.filter((el) => parseFloat(getComputedStyle(el).opacity) > 0.5);
    const r = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom), Math.round(b.left), Math.round(b.right)]; };
    const nav = document.querySelector('header nav ul');
    const rail = document.querySelector('div.fixed.right-0');
    let navRail = 'n/a';
    if (nav && rail) {
      const a = nav.getBoundingClientRect(); const b = rail.getBoundingClientRect();
      navRail = a.right <= b.left ? 'ok' : `CHOQUE navR=${Math.round(a.right)} railL=${Math.round(b.left)}`;
    }
    return {
      visible: vis.length,
      texts: vis.map((el) => el.textContent.slice(0, 24).replace(/\s+/g, ' ')),
      navRail,
      scrollW: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
}

for (const [w, h] of SIZES) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 100)));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(4500);
  const top = await stage(page, 0);
  const mid = await stage(page, 0.5);
  const end = await stage(page, 0.85);
  console.log(`${w}x${h} top=${top.visible}(${top.texts.join('|')}) mid=${mid.visible} end=${end.visible} navRail=${top.navRail} overflow=${top.scrollW}px errores=${errs.length ? errs.join(';') : 'no'}`);
  if ((w === 1349 && h === 621) || (w === 390 && h === 844) || (w === 3440 && h === 1440)) {
    await stage(page, 0);
    await page.screenshot({ path: `${OUT}/hero_${w}x${h}.png` });
  }
  await page.close();
}

// Reduced-motion: un solo h1, sin apilados
{
  const ctx = await browser.newContext({ viewport: { width: 1349, height: 621 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  const d = await page.evaluate(() => ({
    h1: document.querySelectorAll('#inicio h1').length,
    absBlocks: [...document.querySelectorAll('#inicio [data-hero-content] > div')].length,
    opacities: [...document.querySelectorAll('#inicio [data-hero-content] > div')].map((el) => getComputedStyle(el).opacity),
  }));
  console.log('reduced-motion:', JSON.stringify(d));
  await page.screenshot({ path: `${OUT}/hero_reduced.png` });
  await ctx.close();
}

await browser.close();
console.log('OK');
