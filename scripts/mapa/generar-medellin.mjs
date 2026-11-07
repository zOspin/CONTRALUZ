// Prepara el relieve del Valle de Aburra para la primera pantalla de la portada,
// una sola vez, como generar-mapa.mjs con el mundo.
//
//   Elevacion: AWS Terrain Tiles (terrarium, zoom 12), datos publicos.
//   Rio:       Rio Medellin y Rio Porce de OpenStreetMap (Overpass, guardado
//              en rio-medellin.json para no depender del servidor),
//              © OpenStreetMap contributors, ODbL: el credito va en la portada.
//
// Salida en public/mapa/ (RGB sin perdida):
//   medellin.webp  R = altura normalizada entre la minima y la maxima del encuadre
//                  G = desvanecido hacia los bordes (255 en el centro, 0 al borde)
//                  B = el rio, con borde suave
// y medellin.json con el encuadre geografico y las alturas en metros.
//
// Uso: node scripts/mapa/generar-medellin.mjs
import sharp from 'sharp';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'public', 'mapa');

// El valle corre de Caldas (sur) a Barbosa (norte), con las montanas a lado y lado.
const LON0 = -76.0, LON1 = -75.05, LAT0 = 5.85, LAT1 = 6.7;
const SPAN_LON = LON1 - LON0, SPAN_LAT = LAT1 - LAT0;
const ZOOM = 12;
const ANCHO = 1400;
// A 6° de latitud un grado de longitud mide casi lo mismo que uno de latitud.
const ALTO = Math.round((ANCHO * SPAN_LAT) / (SPAN_LON * Math.cos((6.27 * Math.PI) / 180)));
const OVERPASS = 'https://overpass.kumi.systems/api/interpreter';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function boxBlur(src, w, h, r, passes) {
  let a = Float32Array.from(src);
  const b = new Float32Array(a.length);
  const n = 2 * r + 1;
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let acc = 0;
      for (let x = -r; x <= r; x++) acc += a[row + clamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++) {
        b[row + x] = acc / n;
        acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += b[clamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc / n;
        acc += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

/** Elevacion en metros para (lon, lat), interpolada desde los tiles. */
async function elevacion() {
  const n = 2 ** ZOOM;
  const tx = (lon) => ((lon + 180) / 360) * n;
  const ty = (lat) => {
    const r = (lat * Math.PI) / 180;
    return ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n;
  };
  const x0 = Math.floor(tx(LON0)), x1 = Math.floor(tx(LON1));
  const y0 = Math.floor(ty(LAT1)), y1 = Math.floor(ty(LAT0));
  const W = (x1 - x0 + 1) * 256, H = (y1 - y0 + 1) * 256;
  const E = new Float32Array(W * H);
  const bajar = async (x, y) => {
    const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZOOM}/${x}/${y}.png`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    const { data } = await sharp(Buffer.from(await res.arrayBuffer())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let j = 0; j < 256; j++) {
      for (let i = 0; i < 256; i++) {
        const q = (j * 256 + i) * 3;
        E[((y - y0) * 256 + j) * W + (x - x0) * 256 + i] = data[q] * 256 + data[q + 1] + data[q + 2] / 256 - 32768;
      }
    }
  };
  for (let y = y0; y <= y1; y++) {
    const fila = [];
    for (let x = x0; x <= x1; x++) fila.push(bajar(x, y));
    await Promise.all(fila);
    process.stdout.write('.');
  }
  process.stdout.write('\n');
  return (lon, lat) => {
    const px = (tx(lon) - x0) * 256 - 0.5, py = (ty(lat) - y0) * 256 - 0.5;
    const xi = clamp(Math.floor(px), 0, W - 2), yi = clamp(Math.floor(py), 0, H - 2);
    const fx = clamp(px - xi, 0, 1), fy = clamp(py - yi, 0, 1), k = yi * W + xi;
    const a = E[k], b = E[k + 1], c = E[k + W], dd = E[k + W + 1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + dd) * fx * fy;
  };
}

/** Los tramos del rio [[lon, lat], ...]: guardados en rio-medellin.json; si no estan, de Overpass. */
async function tramosRio() {
  const cache = join(dirname(fileURLToPath(import.meta.url)), 'rio-medellin.json');
  try {
    return JSON.parse(await readFile(cache, 'utf8')).tramos;
  } catch {}
  const q = `[out:json][timeout:60];way["waterway"~"^(river|canal)$"]["name"~"Medell|Porce"](${LAT0},${LON0},${LAT1},${LON1});out geom;`;
  const res = await fetch(OVERPASS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'contraluz-mapa/1.0' },
    body: 'data=' + encodeURIComponent(q),
  });
  if (!res.ok) throw new Error(`Overpass: ${res.status}`);
  const tramos = (await res.json()).elements.map((e) => e.geometry.map((g) => [+g.lon.toFixed(5), +g.lat.toFixed(5)]));
  await writeFile(cache, JSON.stringify({ fuente: '© OpenStreetMap contributors (ODbL), Overpass API', tramos }));
  return tramos;
}

/** El rio como trazo suave, rasterizado con sharp. */
async function rio() {
  const tramos = await tramosRio();
  const px = (lon) => (((lon - LON0) / SPAN_LON) * (ANCHO - 1)).toFixed(1);
  const py = (lat) => (((LAT1 - lat) / SPAN_LAT) * (ALTO - 1)).toFixed(1);
  const d = tramos.map((t) => t.map(([lon, lat], k) => `${k ? 'L' : 'M'}${px(lon)} ${py(lat)}`).join('')).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${ALTO}"><rect width="100%" height="100%"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const { data } = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer({ resolveWithObject: true });
  console.log(`rio: ${tramos.length} tramos`);
  return data;
}

await mkdir(OUT, { recursive: true });
const [dem, trazo] = await Promise.all([elevacion(), rio()]);

let H = new Float32Array(ANCHO * ALTO);
let min = Infinity, max = -Infinity;
for (let j = 0; j < ALTO; j++) {
  const lat = LAT1 - (j * SPAN_LAT) / (ALTO - 1);
  for (let i = 0; i < ANCHO; i++) {
    const h = dem(LON0 + (i * SPAN_LON) / (ANCHO - 1), lat);
    H[j * ANCHO + i] = h;
    min = Math.min(min, h);
    max = Math.max(max, h);
  }
}
H = boxBlur(H, ANCHO, ALTO, 1, 1);

const rgb = Buffer.alloc(ANCHO * ALTO * 3);
for (let j = 0; j < ALTO; j++) {
  for (let i = 0; i < ANCHO; i++) {
    const k = j * ANCHO + i;
    // Bordes: el relieve se apaga hacia el negro en el ultimo 18% de cada lado.
    const bx = Math.min(i, ANCHO - 1 - i) / ANCHO, by = Math.min(j, ALTO - 1 - j) / ALTO;
    const borde = smooth(0, 0.18, bx) * smooth(0, 0.18, by);
    rgb[k * 3] = Math.round(clamp((H[k] - min) / (max - min), 0, 1) * 255);
    rgb[k * 3 + 1] = Math.round(borde * 255);
    rgb[k * 3 + 2] = trazo[k];
  }
}
await sharp(rgb, { raw: { width: ANCHO, height: ALTO, channels: 3 } })
  .webp({ lossless: true })
  .toFile(join(OUT, 'medellin.webp'));
await writeFile(
  join(OUT, 'medellin.json'),
  JSON.stringify(
    { lon0: LON0, lon1: LON1, lat0: LAT0, lat1: LAT1, ancho: ANCHO, alto: ALTO, minM: Math.round(min), maxM: Math.round(max) },
    null,
    2
  ) + '\n'
);
console.log(`medellin.webp ${ANCHO}x${ALTO}, ${Math.round(min)}-${Math.round(max)} m`);
