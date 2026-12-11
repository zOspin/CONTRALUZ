// Pasa el render de Blender (.cache/mapa/mundo.png + mundo.json) a la web:
//
//   public/mapa/mundo-3840.webp, mundo-1920.webp  el mapa sobre el negro de la pagina
//   public/mapa/mundo.json                          camara (lon, lat, z -> pantalla) y
//                                                  la altura de cada pin en el relieve
//
// Uso: node scripts/mapa/blender/exportar.mjs
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const CACHE = join(ROOT, '.cache', 'mapa');
const OUT = join(ROOT, 'public', 'mapa');
const VOID = '#0a0a0a';
const M_GRADO = 111000;

const cam = JSON.parse(await readFile(join(CACHE, 'mundo.json'), 'utf8'));
const { PINES } = await import(pathToFileURL(join(ROOT, 'src', 'data', 'mapa.js')));

// Altura de cada pin sobre el relieve (las mismas unidades que la escena).
const meta = JSON.parse(await readFile(join(CACHE, 'elevacion.json'), 'utf8'));
const dem = new Float32Array((await readFile(join(CACHE, 'elevacion.f32'))).buffer.slice(0));
const alturas = {};
for (const p of PINES) {
  const i = Math.round(((p.lon - meta.lon0) / (meta.lon1 - meta.lon0)) * meta.ancho - 0.5);
  const j = Math.round(((meta.lat1 - p.lat) / (meta.lat1 - meta.lat0)) * meta.alto - 0.5);
  const m = dem[Math.max(0, Math.min(meta.alto - 1, j)) * meta.ancho + Math.max(0, Math.min(meta.ancho - 1, i))];
  alturas[p.id] = +((Math.max(0, m) * cam.exagera) / M_GRADO).toFixed(4);
}

const base = sharp(join(CACHE, 'mundo.png')).flatten({ background: VOID });
const buf = await base.toColourspace('srgb').png().toBuffer();
for (const ancho of [3840, 1920]) {
  await sharp(buf).resize({ width: ancho }).webp({ quality: 86, effort: 6 }).toFile(join(OUT, `mundo-${ancho}.webp`));
  console.log(`mundo-${ancho}.webp`);
}
await writeFile(
  join(OUT, 'mundo.json'),
  JSON.stringify(
    {
      ancho: cam.ancho,
      alto: cam.alto,
      exagera: cam.exagera,
      matriz: cam.matriz.map((r) => r.map((v) => +v.toPrecision(9))),
      proyeccion: cam.proyeccion,
      lon0: cam.lon0 ?? -180,
      alturas,
    },
    null,
    1
  ) + '\n'
);
console.log('mundo.json');
