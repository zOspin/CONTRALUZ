// Prepara el relieve del mapa de la portada una sola vez, en vez de que cada
// visitante descargue la costa y la elevacion de servidores externos.
//
//   Costa:     world-atlas (Natural Earth), rasterizada con sharp.
//   Elevacion: AWS Terrain Tiles (terrarium, zoom 5), datos publicos.
//
// Salida en public/mapa/ (RGB sin perdida):
//   relieve.webp     2160 de ancho: la malla 3D, costa land-50m
//   relieve-hd.webp  4320 de ancho: costa land-10m y sombreado por pixel de
//                    cerca; solo se descarga en PC, despues de la entrada
//   R = altura normalizada (0-255), ya suavizada
//   G = mascara de tierra con borde suave (0-255)
// y relieve.json con el encuadre geografico.
//
// Uso: node scripts/mapa/generar-mapa.mjs
import sharp from 'sharp';
import { feature } from 'topojson-client';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'public', 'mapa');

// El mundo entero: el mapa llena la pantalla y no debe verse ningun corte.
const LON0 = -180, LON1 = 180, LAT0 = -85, LAT1 = 85;
const SPAN_LON = LON1 - LON0, SPAN_LAT = LAT1 - LAT0;
const ZOOM = 5;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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

/** Costa: los poligonos de tierra dibujados como SVG y rasterizados. */
async function mascara(GW, GH, costa) {
  const topo = JSON.parse(await readFile(join(ROOT, 'node_modules', 'world-atlas', costa), 'utf8'));
  const land = feature(topo, topo.objects.land);
  const px = (lon) => (((lon - LON0) / SPAN_LON) * (GW - 1)).toFixed(1);
  const py = (lat) => (((LAT1 - lat) / SPAN_LAT) * (GH - 1)).toFixed(1);
  let d = '';
  for (const f of land.features) {
    const g = f.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    for (const poly of polys) {
      // Ojo: islas como Fiji cruzan el meridiano 180 y unirian -180 con 180 en
      // una linea de lado a lado. La Antartida si recorre todo el borde sur.
      for (const ring of poly) {
        d += ring.map(([lon, lat], k) => `${k && (Math.abs(lon - ring[k - 1][0]) < 180 || lat < -80) ? 'L' : 'M'}${px(lon)} ${py(lat)}`).join('') + 'Z';
      }
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${GW}" height="${GH}"><rect width="100%" height="100%"/><path d="${d}" fill="#fff" fill-rule="evenodd" stroke="#fff" stroke-width="0.7"/></svg>`;
  const { data } = await sharp(Buffer.from(svg), { unlimited: true }).greyscale().raw().toBuffer({ resolveWithObject: true });
  const raw = new Float32Array(GW * GH);
  for (let i = 0; i < raw.length; i++) raw[i] = data[i] / 255;
  return raw;
}

/** Elevacion en metros para (lon, lat), interpolada desde los tiles. */
async function elevacion() {
  const n = 2 ** ZOOM;
  const tx = (lon) => ((lon + 180) / 360) * n;
  const ty = (lat) => {
    const r = (lat * Math.PI) / 180;
    return ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n;
  };
  const x0 = Math.floor(tx(LON0)), x1 = Math.min(n - 1, Math.floor(tx(LON1)));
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
    // De a una fila: son 32 tiles a la vez, sin saturar el servidor.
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

async function generar(GW, costa, salida, dem) {
  const GH = Math.round((GW * SPAN_LAT) / SPAN_LON);
  const raw = await mascara(GW, GH, costa);
  const mS = boxBlur(raw, GW, GH, 1, 1);
  let HN = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) {
    const lat = LAT1 - (j * SPAN_LAT) / (GH - 1);
    for (let i = 0; i < GW; i++) {
      const k = j * GW + i;
      if (mS[k] <= 0.02) continue;
      const lon = LON0 + (i * SPAN_LON) / (GW - 1);
      HN[k] = Math.pow(clamp(dem(lon, lat), 0, 6000) / 6000, 0.75);
    }
  }
  HN = boxBlur(HN, GW, GH, 1, 2);

  const rgb = Buffer.alloc(GW * GH * 3);
  for (let k = 0; k < GW * GH; k++) {
    rgb[k * 3] = Math.round(clamp(HN[k], 0, 1) * 255);
    rgb[k * 3 + 1] = Math.round(clamp(mS[k], 0, 1) * 255);
  }
  await sharp(rgb, { raw: { width: GW, height: GH, channels: 3 } })
    .webp({ lossless: true })
    .toFile(join(OUT, salida));
  console.log(`${salida} ${GW}x${GH}`);
  return GH;
}

await mkdir(OUT, { recursive: true });
const dem = await elevacion();
const alto = await generar(2160, 'land-50m.json', 'relieve.webp', dem);
await generar(4320, 'land-10m.json', 'relieve-hd.webp', dem);
await writeFile(
  join(OUT, 'relieve.json'),
  JSON.stringify({ lon0: LON0, lon1: LON1, lat0: LAT0, lat1: LAT1, ancho: 2160, alto }, null, 2) + '\n'
);
