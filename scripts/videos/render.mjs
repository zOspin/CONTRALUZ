// Video con graficos, paso 3: recorre azahar.html cuadro a cuadro y lo une a la base.
//   node render.mjs <carpeta_de_trabajo> <salida.mp4>      video completo
//   ... --desde 900   conserva las capas ya hechas y solo rehace desde ese cuadro
//   node render.mjs <carpeta_de_trabajo> --fotos 30,60,90  solo esos cuadros (carpeta fotos/)
import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const argumentos = process.argv.slice(2);
const ie = argumentos.indexOf('--escena');          // --escena casa-l usa casa-l.html
const escena = ie < 0 ? 'azahar' : argumentos.splice(ie, 2)[1];
const [dir, salida, lista, valor] = argumentos;
const desde = lista === '--desde' ? Number(valor) : 0;
const fotos = salida === '--fotos' ? lista.split(',').map(Number) : null;
const pistas = JSON.parse(readFileSync(path.join(dir, 'pistas.json'), 'utf8'));
const logo = 'data:image/png;base64,' + readFileSync(path.join(aqui, '../../public/logo/contraluz.png')).toString('base64');
const capas = path.join(dir, fotos ? 'fotos' : 'capas');
if (!desde) rmSync(capas, { recursive: true, force: true });
mkdirSync(capas, { recursive: true });

const nav = await chromium.launch({ executablePath: process.env.NAVEGADOR || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
let sig = 0, total = 0;
const obrero = async () => {
  const pg = await nav.newPage({ viewport: { width: 1920, height: 1080 } });
  await pg.goto(pathToFileURL(path.join(aqui, `${escena}.html`)).href);
  total = await pg.evaluate(async ([d, l]) => {
    D = d; $('logo').src = l; globalThis.preparar?.(); pintar(180);
    await Promise.all(['500 112px "Inter Tight"', '400 46px Inter', '500 38px Inter'].map((f) => document.fonts.load(f)));
    await document.fonts.ready; await $('logo').decode();
    if (!document.fonts.check('500 112px "Inter Tight"')) throw new Error('No cargo la tipografia');
    return TOTAL;
  }, [pistas, logo]);
  const cola = fotos ?? Array.from({ length: total - desde }, (_, i) => i + desde);
  while (sig < cola.length) {
    const t = cola[sig++];
    await pg.evaluate((n) => pintar(n), t);
    writeFileSync(path.join(capas, `${String(t).padStart(5, '0')}.png`), await pg.screenshot({ omitBackground: true }));
  }
};
await Promise.all(Array.from({ length: fotos ? 3 : 6 }, obrero));
await nav.close();

const ff = (a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' });
const base = path.join(dir, 'base.mp4');
if (fotos) {
  for (const t of fotos) {
    const n = path.join(capas, String(t).padStart(5, '0'));
    ff(['-ss', String(Math.min(t, pistas.total - 1) / 24), '-i', base, '-i', `${n}.png`, '-filter_complex', '[0][1]overlay', '-frames:v', '1', `${n}.jpg`]);
  }
} else {
  ff(['-i', base, '-framerate', '24', '-i', path.join(capas, '%05d.png'), '-filter_complex',
    `[0:v]tpad=stop_mode=clone:stop=${total - pistas.total}[b];[b][1:v]overlay=eof_action=repeat,format=yuv420p[v]`, '-map', '[v]', '-an',
    '-r', '24', '-frames:v', String(total),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-maxrate', '4M', '-bufsize', '8M', '-movflags', '+faststart', salida]);
}
