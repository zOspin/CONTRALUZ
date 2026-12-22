/**
 * El edificio de la portada, pieza por pieza. Todo son cajas: `c` es el centro
 * y `s` el tamano (x, y hacia arriba, z), en metros aproximados. Cada una entra
 * entre `t0` y `t1` del avance (0..1) segun su `modo`:
 *   crece: sube desde su base     baja: desciende desde arriba
 *   largo: se traza a lo largo    aparece: fundido
 *   hunde: baja desde el suelo    cuelga: crece hacia abajo
 */

// Donde empieza cada etapa. El orden es el de una obra real: terreno,
// excavacion, cimientos, columnas, vigas y losas, muros, instalaciones, fachada
// y luz.
export const ETAPAS = [0, 0.09, 0.19, 0.31, 0.4, 0.62, 0.71, 0.79, 0.91];

// Cuanto scroll ocupa cada etapa: todas igual, y mas la de los cuatro pisos.
const PESOS = [1, 1, 1, 1, 1.7, 1, 1, 1, 1];
const TOTAL = PESOS.reduce((a, b) => a + b, 0);
// Parte de la etapa en que se construye; el resto es una pausa para mirarla.
const CONSTRUYE = 0.68;

/** Del scroll de la obra (0..1) a la etapa en curso y su avance `q`. */
export function etapaEn(u) {
  if (u < 0) return { etapa: -1, q: 0, fin: 0 };
  let resto = Math.min(1, u) * TOTAL;
  let i = 0;
  while (i < PESOS.length - 1 && resto >= PESOS[i]) resto -= PESOS[i++];
  const fin = ETAPAS[i + 1] ?? 1;
  const k = Math.min(1, resto / PESOS[i] / CONSTRUYE);
  return { etapa: i, q: ETAPAS[i] + (fin - ETAPAS[i]) * k, fin };
}

export const SOLIDO = 0;
export const SUELO = 1;
export const CELOSIA = 2; // cerchas de la grua: solo lineas
export const VIDRIO = 3;
export const TRAZO = 4; // linea clara sobre el suelo

/**
 * Lugar del edificio y del disco que lo ilumina por detras, en px de la
 * pantalla. Lo usan el lienzo del edificio y el eclipse: van siempre juntos.
 */
export function poseObra(w, h) {
  if (w >= 1024 && w > h) {
    const k = Math.min(h * 0.037, w * 0.028);
    const x = w * 0.64;
    const y = h * 0.5 + k * 4.6;
    return { x, y, k, disco: { x, y: y - k * 7.4, r: k * 7.6 } };
  }
  const k = Math.min(w / 21.5, h * 0.0225);
  const y = h * 0.33 + k * 4.6;
  return { x: w / 2, y, k, disco: { x: w / 2, y: y - k * 7.4, r: Math.min(k * 7.2, w * 0.4) } };
}

const H = 3; // de piso a piso
const BASE = 0.4;
// El hueco de la excavacion: hasta donde llega y cuando se abre.
export const FOSO = { x0: -6.5, z0: -4.5, x1: 6.7, z1: 4.5, hondo: 2.2, abre: 0.1 };
const NIVELES = [
  { x0: -4.6, x1: 5, z0: -3, z1: 3 },
  { x0: -6, x1: 6.2, z0: -4, z1: 4 },
  { x0: -6, x1: 4.4, z0: -4, z1: 4 },
  { x0: -3.6, x1: 4.4, z0: -3.2, z1: 3.2 },
];
// La losa de encima de cada nivel.
const LOSAS = [NIVELES[1], NIVELES[1], NIVELES[2], { x0: -4.3, x1: 5.1, z0: -3.9, z1: 3.9 }];

function armar() {
  const piezas = [];
  const pon = (c, s, t0, t1, modo, tipo = SOLIDO, extra) => piezas.push({ c, s, t0, t1, modo, tipo, ...extra });
  // De esquina a esquina.
  const caja = (x0, y0, z0, x1, y1, z1, ...resto) =>
    pon([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], ...resto);

  // 1. Terreno: el lote y el replanteo, con los ejes y el contorno.
  const f = FOSO;
  caja(-8, -2.7, -6.5, 8, 0, 6.5, -0.05, 0.015, 'aparece', SUELO);
  const replanteo = { fuera: [0.092, 0.105] };
  const ejesX = [-5.4, -1.8, 1.8, 5.4];
  const ejesZ = [-3.4, 0, 3.4];
  ejesX.forEach((x, i) => caja(x - 0.03, 0, -5.9, x + 0.03, 0.03, 5.9, 0.015 + i * 0.008, 0.05 + i * 0.008, 'largo', TRAZO, { eje: 2, brillo: 0.4, ...replanteo }));
  ejesZ.forEach((z, i) => caja(-7.4, 0, z - 0.03, 7.4, 0.03, z + 0.03, 0.03 + i * 0.008, 0.06 + i * 0.008, 'largo', TRAZO, { eje: 0, brillo: 0.4, ...replanteo }));
  [
    [f.x0, f.z0, f.x1, f.z0, 0],
    [f.x0, f.z1, f.x1, f.z1, 0],
    [f.x0, f.z0, f.x0, f.z1, 2],
    [f.x1, f.z0, f.x1, f.z1, 2],
  ].forEach(([x0, z0, x1, z1, eje]) =>
    caja(x0 - 0.05, 0, z0 - 0.05, x1 + 0.05, 0.05, z1 + 0.05, 0.05, 0.085, 'largo', TRAZO, { eje, brillo: 1, ...replanteo })
  );

  // 2. Excavacion: el suelo se abre (el hueco lo recorta el shader) y baja el
  // fondo; las dos paredes de atras quedan a la vista.
  const cava = { t0: f.abre, t1: 0.175 };
  caja(f.x0, -f.hondo - 0.2, f.z0, f.x1, -f.hondo, f.z1, cava.t0, cava.t1, 'hunde');
  caja(f.x0 - 0.1, -f.hondo, f.z0 - 0.1, f.x1, -0.03, f.z0, cava.t0, cava.t1, 'cuelga');
  caja(f.x0 - 0.1, -f.hondo, f.z0, f.x0, -0.03, f.z1, cava.t0, cava.t1, 'cuelga');

  // 3. Cimientos: zapatas en los cruces, pedestales, vigas de amarre y la placa.
  const fondo = -f.hondo;
  ejesX.forEach((x, i) =>
    ejesZ.forEach((z, j) => {
      const t = 0.195 + (i + j) * 0.005;
      caja(x - 0.85, fondo, z - 0.85, x + 0.85, fondo + 0.45, z + 0.85, t, t + 0.025, 'crece');
      caja(x - 0.3, fondo + 0.45, z - 0.3, x + 0.3, 0, z + 0.3, t + 0.03, t + 0.055, 'crece');
    })
  );
  ejesZ.forEach((z, i) => caja(-5.4, fondo + 0.46, z - 0.16, 5.4, fondo + 0.9, z + 0.16, 0.245 + i * 0.006, 0.27 + i * 0.006, 'largo', SOLIDO, { eje: 0 }));
  ejesX.forEach((x, i) => caja(x - 0.16, fondo + 0.46, -3.4, x + 0.16, fondo + 0.89, 3.4, 0.25 + i * 0.005, 0.275 + i * 0.005, 'largo', SOLIDO, { eje: 2 }));
  caja(-6.8, 0.01, -4.8, 7, BASE, 4.8, 0.28, 0.308, 'baja');

  // 4 y 5. Las columnas y el nucleo del primer piso; despues, por cada piso,
  // vigas, losa y las columnas del siguiente.
  NIVELES.forEach((n, i) => {
    const y = BASE + i * H;
    const alto = y + H - 0.3;
    const losa = 0.4 + i * 0.053; // empiezan las vigas de este piso
    const t = i === 0 ? 0.32 : losa - 0.021;
    const dura = i === 0 ? 0.03 : 0.014;
    const orden = i === 0 ? 0.008 : 0.001;
    const xs = [0, 1, 2, 3].map((k) => n.x0 + 0.5 + (k * (n.x1 - n.x0 - 1)) / 3);
    const zs = [n.z0 + 0.5, 0, n.z1 - 0.5];
    xs.forEach((x, a) =>
      zs.forEach((z, b) => caja(x - 0.16, y, z - 0.16, x + 0.16, alto, z + 0.16, t + (a + b) * orden, t + dura + (a + b) * orden, 'crece'))
    );
    caja(-1.3, y, -1.5, 1.1, alto, 1, t, t + dura * 1.5, 'crece');
    zs.forEach((z) => caja(xs[0], alto - 0.35, z - 0.12, xs[3], alto, z + 0.12, losa, losa + 0.012, 'largo', SOLIDO, { eje: 0 }));
    xs.forEach((x) => caja(x - 0.12, alto - 0.34, zs[0], x + 0.12, alto, zs[2], losa + 0.003, losa + 0.015, 'largo', SOLIDO, { eje: 2 }));
    const l = LOSAS[i];
    caja(l.x0, alto, l.z0, l.x1, y + H, l.z1, losa + 0.012, losa + 0.032, 'baja');
  });
  const techo = BASE + 4 * H;
  caja(-1.3, techo, -1.5, 1.1, techo + 0.9, 1, 0.595, 0.615, 'crece');

  // La grua llega con las columnas y se va cuando empieza la fachada.
  const grua = { fuera: [0.785, 0.815] };
  const gx = -7.2;
  const gz = -5.6;
  caja(gx - 0.35, 0, gz - 0.35, gx + 0.35, 16, gz + 0.35, 0.312, 0.35, 'crece', CELOSIA, grua);
  const pluma = (largo, desde, alto, ancho, dy, tipo) =>
    pon([gx, 16 + dy, gz], [largo, alto, ancho], 0.345, 0.365, 'aparece', tipo, { ...grua, brazo: desde + largo / 2 });
  pluma(12, 0.3, 0.6, 0.5, 0.3, CELOSIA);
  pluma(3.2, -3.5, 0.6, 0.5, 0.3, CELOSIA);
  pluma(1, -3.5, 1.1, 0.9, -0.2, SOLIDO);
  pluma(0.05, 8.2, 2, 0.05, -1, TRAZO);
  pluma(1.5, 7.475, 0.18, 0.8, -2.05, SOLIDO);

  NIVELES.forEach((n, i) => {
    const y0 = BASE + i * H;
    const y1 = y0 + H - 0.3;

    // 6. Muros: los de atras, las divisiones y los panos ciegos del frente.
    const t = 0.622 + i * 0.016;
    caja(n.x0, y0, n.z0, n.x1, y1, n.z0 + 0.2, t, t + 0.03, 'crece');
    caja(n.x0, y0, n.z0 + 0.2, n.x0 + 0.2, y1, n.z1, t + 0.005, t + 0.035, 'crece');
    caja(1.1, y0, -0.1, n.x1 - 0.4, y1, 0.05, t + 0.012, t + 0.038, 'crece');
    caja(i % 2 ? -2.6 : 2.4, y0, n.z0 + 0.2, i % 2 ? -2.45 : 2.55, y1, i % 2 ? 1.4 : -0.1, t + 0.015, t + 0.04, 'crece');

    // 7. Instalaciones: del montante del nucleo salen los ramales por el piso y
    // suben a cada punto. Se ven porque todavia no hay vidrios.
    const r = 0.712 + i * 0.013;
    const tubo = (x0, a, z0, x1, b, z1, desde, modo, eje) =>
      caja(x0, a, z0, x1, b, z1, desde, desde + 0.014, modo, TRAZO, { eje, brillo: 1 });
    [-0.5, 0, 0.5].forEach((x) => tubo(x - 0.05, y0, 1.03, x + 0.05, y1, 1.13, r, 'crece'));
    tubo(-0.05, y0 + 0.03, 1.13, 0.05, y0 + 0.13, n.z1 - 0.9, r + 0.01, 'largo', 2);
    const izq = n.x0 + 1.1;
    const der = n.x1 - 1.1;
    tubo(0, y0 + 0.03, n.z1 - 1, der, y0 + 0.13, n.z1 - 0.9, r + 0.018, 'largo', 0);
    tubo(izq, y0 + 0.03, n.z1 - 1.4, 0, y0 + 0.13, n.z1 - 1.3, r + 0.018, 'largo', 0);
    [izq, izq / 2].forEach((x) => tubo(x, y0, n.z1 - 1.4, x + 0.1, y0 + 1.2, n.z1 - 1.3, r + 0.026, 'crece'));
    [der / 2, der - 0.1].forEach((x) => tubo(x, y0, n.z1 - 1, x + 0.1, y0 + 1.2, n.z1 - 0.9, r + 0.026, 'crece'));

    // 8. Fachada: los vidrios, por tramos, entre los panos ciegos de los muros.
    const v = 0.792 + i * 0.012;
    const tramos = Math.round((n.x1 - n.x0) / 1.5);
    const paso = (n.x1 - n.x0 - 0.2) / tramos;
    const ciego = [0, 5, 1, 4][i];
    for (let k = 0; k < tramos; k++) {
      const x = n.x0 + 0.2 + k * paso;
      const muro = k === ciego || (i === 1 && k === ciego + 1);
      const d = muro ? t + 0.02 : v + k * 0.003;
      caja(x, y0, n.z1 - (muro ? 0.25 : 0.1), x + paso, y1, n.z1, d, d + 0.025, 'crece', muro ? SOLIDO : VIDRIO, {
        luz: 0.915 + ((k * 7 + i * 5) % 11) * 0.0055,
      });
    }
    const fondos = Math.round((n.z1 - n.z0) / 1.5);
    const pz = (n.z1 - n.z0 - 0.3) / fondos;
    for (let k = 0; k < fondos; k++) {
      const z = n.z1 - 0.1 - (k + 1) * pz;
      const muro = i % 2 === 0 && k === fondos - 1;
      const d = muro ? t + 0.024 : v + 0.01 + k * 0.003;
      caja(n.x1 - (muro ? 0.25 : 0.1), y0, z, n.x1, y1, z + pz, d, d + 0.025, 'crece', muro ? SOLIDO : VIDRIO, {
        luz: 0.915 + ((k * 4 + i * 3 + 2) % 11) * 0.0055,
      });
    }
  });

  // Y encima celosias verticales, barandas y la escalera de entrada.
  const lama = (x, z, sx, sz, i, t) => caja(x, BASE + i * H - 0.3, z, x + sx, BASE + (i + 1) * H, z + sz, t, t + 0.025, 'baja', SOLIDO, { fino: 1 });
  for (let k = 0; k < 15; k++) lama(-5.95 + k * 0.42, 4.12, 0.09, 0.4, 1, 0.842 + k * 0.002);
  for (let k = 0; k < 14; k++) lama(4.52, 3.6 - k * 0.42, 0.4, 0.09, 2, 0.85 + k * 0.002);
  for (let k = 0; k < 9; k++) lama(0.6 + k * 0.42, 4.12, 0.09, 0.4, 2, 0.856 + k * 0.002);
  const bar = BASE + 3 * H;
  caja(-5.95, bar, 3.86, -3.7, bar + 1, 3.92, 0.88, 0.9, 'crece', VIDRIO);
  caja(-5.95, bar, -3.9, -5.89, bar + 1, 3.9, 0.88, 0.9, 'crece', VIDRIO);
  const ter = BASE + 2 * H;
  caja(4.9, ter, 3.86, 6.15, ter + 1, 3.92, 0.883, 0.903, 'crece', VIDRIO);
  caja(6.1, ter, -3.9, 6.16, ter + 1, 3.9, 0.883, 0.903, 'crece', VIDRIO);
  [0, 1].forEach((k) => caja(1.4, 0, 4.8, 4.2, 0.27 - k * 0.13, 5.2 + k * 0.4, 0.886 + k * 0.004, 0.902 + k * 0.004, 'crece'));

  // 9. Luz: balizas en la entrada (las ventanas se encienden solas).
  for (let k = 0; k < 3; k++)
    [1.1, 4.4].forEach((x) => caja(x, 0, 5.2 + k * 0.45, x + 0.1, 0.35, 5.3 + k * 0.45, 0.915 + k * 0.01, 0.93 + k * 0.01, 'crece', TRAZO, { brillo: 1 }));

  // Los vidrios al final: dejan ver lo de atras.
  return piezas.sort((a, b) => (a.tipo === VIDRIO) - (b.tipo === VIDRIO));
}

export const PIEZAS = armar();
export const OPACAS = PIEZAS.filter((q) => q.tipo !== VIDRIO).length;
export const DATOS = 10; // numeros por pieza: centro, tamano, giro, alfa, tipo, luz

const tope = (x) => Math.max(0, Math.min(1, x));
const suave = (x) => 1 - (1 - tope(x)) ** 3;

/** Escribe en `out` como esta cada pieza con el avance `q` (0..1). */
export function colocar(q, out) {
  const giroGrua = -0.35 + Math.sin(tope((q - 0.35) / 0.44) * Math.PI * 5) * 0.32;
  PIEZAS.forEach((pz, i) => {
    const crudo = tope((q - pz.t0) / (pz.t1 - pz.t0));
    const v = suave(crudo);
    let [x, y, z] = pz.c;
    let [sx, sy, sz] = pz.s;
    let alfa = crudo > 0 ? 1 : 0;
    let giro = 0;
    if (pz.modo === 'crece') {
      y += (sy * (v - 1)) / 2;
      sy *= v;
    } else if (pz.modo === 'baja') {
      y += (1 - v) * 5;
      alfa = tope(crudo * 3);
    } else if (pz.modo === 'hunde') {
      y += (1 - v) * (FOSO.hondo - 0.02);
    } else if (pz.modo === 'cuelga') {
      y += (sy * (1 - v)) / 2;
      sy *= v;
    } else if (pz.modo === 'largo') {
      if (pz.eje === 0) {
        x += (sx * (v - 1)) / 2;
        sx *= v;
      } else {
        z += (sz * (v - 1)) / 2;
        sz *= v;
      }
    } else alfa = v;
    if (pz.brazo !== undefined) {
      giro = giroGrua;
      x += Math.cos(giro) * pz.brazo;
      z -= Math.sin(giro) * pz.brazo;
    }
    if (pz.fuera) alfa *= 1 - tope((q - pz.fuera[0]) / (pz.fuera[1] - pz.fuera[0]));
    const luz = pz.tipo === TRAZO ? pz.brillo ?? 0.8 : pz.tipo === VIDRIO ? suave((q - (pz.luz ?? 9)) / 0.03) : pz.fino ?? 0;
    out.set([x, y, z, sx, sy, sz, giro, alfa, pz.tipo, luz], i * DATOS);
  });
}
