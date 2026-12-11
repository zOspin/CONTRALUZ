// Datos para el render del mapa en Blender (scripts/mapa/blender/escena.py).
// Se corre una vez; todo queda en .cache/mapa/ (fuera de git).
//
//   Elevacion: AWS Terrain Tiles (terrarium, zoom 5), tierra y fondo del mar,
//              reproyectada a lon/lat: elevacion.f32 (metros, float32) + .json
//   Albedo:    NASA Blue Marble Next Generation, junio 2004 (dominio publico),
//              5400x2700: albedo.jpg
//
// Uso: node scripts/mapa/blender/preparar.mjs
import sharp from 'sharp';
import { writeFile, mkdir, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OUT = join(ROOT, '.cache', 'mapa');
const ZOOM = 5;
const LAT0 = -85, LAT1 = 85;
const GW = 8192, GH = Math.round((GW * (LAT1 - LAT0)) / 360);
const ALBEDO =
  'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/june/world.200406.3x5400x2700.jpg';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const existe = (f) => access(f).then(() => true, () => false);

async function elevacion() {
  const n = 2 ** ZOOM;
  const W = n * 256, H = n * 256;
  const E = new Float32Array(W * H);
  const bajar = async (x, y) => {
    const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZOOM}/${x}/${y}.png`;
    for (let intento = 0; ; intento++) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${url}: ${res.status}`);
        const { data } = await sharp(Buffer.from(await res.arrayBuffer())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        for (let j = 0; j < 256; j++)
          for (let i = 0; i < 256; i++) {
            const q = (j * 256 + i) * 3;
            E[(y * 256 + j) * W + x * 256 + i] = data[q] * 256 + data[q + 1] + data[q + 2] / 256 - 32768;
          }
        return;
      } catch (e) {
        if (intento > 3) throw e;
      }
    }
  };
  for (let y = 0; y < n; y++) {
    await Promise.all(Array.from({ length: n }, (_, x) => bajar(x, y)));
    process.stdout.write('.');
  }
  process.stdout.write('\n');
  // Mercator -> lon/lat, bilineal.
  const out = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) {
    const lat = LAT1 - ((j + 0.5) / GH) * (LAT1 - LAT0);
    const r = (lat * Math.PI) / 180;
    const py = ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * H - 0.5;
    const yi = clamp(Math.floor(py), 0, H - 2), fy = clamp(py - yi, 0, 1);
    for (let i = 0; i < GW; i++) {
      const px = ((i + 0.5) / GW) * W - 0.5;
      const xi = clamp(Math.floor(px), 0, W - 2), fx = clamp(px - xi, 0, 1);
      const k = yi * W + xi;
      const a = E[k], b = E[k + 1], c = E[k + W], d = E[k + W + 1];
      out[j * GW + i] = a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    }
  }
  return out;
}

await mkdir(OUT, { recursive: true });
if (!(await existe(join(OUT, 'elevacion.f32')))) {
  const e = await elevacion();
  await writeFile(join(OUT, 'elevacion.f32'), Buffer.from(e.buffer));
  await writeFile(
    join(OUT, 'elevacion.json'),
    JSON.stringify({ ancho: GW, alto: GH, lon0: -180, lon1: 180, lat0: LAT0, lat1: LAT1 }, null, 2)
  );
  console.log(`elevacion.f32 ${GW}x${GH}`);
}
if (!(await existe(join(OUT, 'albedo.jpg')))) {
  const res = await fetch(ALBEDO);
  if (!res.ok) throw new Error(`${ALBEDO}: ${res.status}`);
  await writeFile(join(OUT, 'albedo.jpg'), Buffer.from(await res.arrayBuffer()));
  console.log('albedo.jpg');
}
// Luces de las ciudades de noche (NASA Black Marble 2016, escala de grises),
// reducidas a 8192x4096 para Blender: luces-8k.jpg (escena.py --luces).
const LUCES =
  'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144897/BlackMarble_2016_3km_gray.jpg';
if (!(await existe(join(OUT, 'luces-8k.jpg')))) {
  const res = await fetch(LUCES);
  if (!res.ok) throw new Error(`${LUCES}: ${res.status}`);
  const { default: sharp } = await import('sharp');
  await sharp(Buffer.from(await res.arrayBuffer()), { limitInputPixels: false })
    .resize(8192, 4096)
    .jpeg({ quality: 95 })
    .toFile(join(OUT, 'luces-8k.jpg'));
  console.log('luces-8k.jpg');
}
