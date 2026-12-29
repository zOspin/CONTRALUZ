/**
 * Casa L (Copacabana) sobre su ladera, en vectores limpios. Las medidas estan
 * tomadas sobre los renders de public/proyectos/casa-l-*, con un piso de 3 m
 * como escala (no hay planos en el proyecto): modulo social 23.5 x 5 (03 y 01),
 * modulo de la via 14.5 mas balcon y parqueadero de 9 (12), cubo de entrada 3.4
 * (12), piscina 16.5 (03). La fachada de la piscina mira al norte (-x): el
 * oriente queda atras (-z) y el occidente al frente (+z). x va hacia la via de acceso, y hacia arriba, z ladera abajo.
 *
 * Hay dos clases de piezas y las dos llevan sus tiempos en el avance (0..1):
 *   caras: oscuras, tapan lo que queda detras
 *   trazos: lineas rectas y parejas
 * Las cajas crecen desde su base; con `dy` bajan desde arriba. Lo que es de obra
 * (estacas, varillas, grua, andamio) se va en `t2`. `clase` dice que mas le pasa:
 * 1 cubierta que se abre en Espacios, 2 pluma que gira con la grua, 3 borde de
 * la cubierta, que al abrirse queda tenue, 4 agua, 5 follaje que mece el viento. El interior es ilustrativo.
 */

const tope = (x) => Math.max(0, Math.min(1, x));
const paso = (a, b, x) => {
  const u = tope((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

// Camara: altura fija y un giro que avanza con la obra.
export const ELEVA = 0.56;
export const vistaEn = (q) => 0.6 + Math.max(0, q) * 0.22;
const FRENTE = 0.7; // hacia donde miran los arboles

/** Punto del dibujo en px de la pantalla. */
export function proyectar([x, y, z], vista, pose) {
  const c = Math.cos(vista);
  const s = Math.sin(vista);
  return [
    pose.x + (c * x - s * z) * pose.k,
    pose.y - (y * Math.cos(ELEVA) - (s * x + c * z) * Math.sin(ELEVA)) * pose.k,
  ];
}

// La cubierta se corre de adelante hacia atras para mirar los cuartos y se
// cierra antes de encender la casa: se ve hasta esta z.
export const corteEn = (q) => 13 - 33 * (paso(0.63, 0.685, q) - paso(0.8, 0.85, q));

// El sol cruza el lote con la obra, de oriente (-z) al sur (+x): de donde viene la luz.
export const solEn = (q) => {
  const a = -1.05 + 0.75 * tope(q);
  const d = [Math.cos(a), 0.72 + 0.2 * Math.sin(tope(q) * Math.PI), Math.sin(a)];
  const n = Math.hypot(...d);
  return d.map((c) => c / n);
};

// La grua se para en el jardin interior y apunta a cada pieza que baja.
export const GRUA = { x: 0.65, z: -6.5, alto: 14.2 };
const PIEZAS = {
  losaB: { x: 4.7, z: -10, y: 3.44, t0: 0.365, t1: 0.392 },
  losaG: { x: 4.75, z: 2.2, y: 3.44, t0: 0.405, t1: 0.432 },
  losaA: { x: -3.7, z: -1.6, y: 3.44, t0: 0.445, t1: 0.472 },
  techoA: { x: -3.65, z: -1.7, y: 7, t0: 0.525, t1: 0.555 },
  techoB: { x: 4.85, z: -7.65, y: 6.8, t0: 0.582, t1: 0.612 },
};
const GIROS = Object.values(PIEZAS).map((p) => ({ ...p, a: Math.atan2(p.z - GRUA.z, p.x - GRUA.x) }));
export function gruaEn(q) {
  let a = GIROS[0].a - 0.9 * (1 - paso(0.335, GIROS[0].t0, q));
  for (let i = 1; i < GIROS.length; i++) a += (GIROS[i].a - GIROS[i - 1].a) * paso(GIROS[i - 1].t1, GIROS[i].t0, q);
  return a;
}

// El circulo que encierra el dibujo (lote, cubiertas y arboles) en todo el giro
// de la camara, en metros desde el origen: centro x, centro y, radio.
const CERCO = [-0.19, -0.15, 21.68];

/** Lugar del eclipse, que enmarca la obra, y del dibujo adentro, en px. */
export function poseObra(w, h) {
  const ancha = w >= 1000 && w > h; // 1000: `w` no cuenta la barra de scroll
  const MENU = ancha ? 4.5 * Math.max(14, Math.min(48, w / 90, h / 56.25)) : 72; // el rem de index.css
  const fondo = ancha ? h : h * 0.58; // en celular, abajo va el texto
  const r = ancha ? Math.min((h - MENU) * 0.47, w * 0.26) : Math.min(w * 0.465, (fondo - MENU) * 0.48);
  const disco = { x: ancha ? w * 0.7 : w * 0.5, y: (MENU + fondo) / 2, r };
  const k = (r * 0.97) / CERCO[2];
  return { x: disco.x - CERCO[0] * k, y: disco.y - CERCO[1] * k, k, disco };
}

// El lote: un bloque de ladera con el corte a la vista.
const LOTE = { x0: -13, x1: 11, z0: -18.8, z1: 16.6, y0: -5.6 };
export function suelo(x, z) {
  const baja = 3.7 * paso(10.4, 16.6, z) * (1 - 0.5 * paso(-1, 7, x));
  const sube = 1.5 * paso(-15.4 - 2 * paso(-1, 2, x), -18.8, z) * (1 - 0.4 * paso(-4, -13, x));
  return sube - baja;
}

function armar() {
  let semilla = 20240;
  const azar = () => {
    semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const entre = (a, b) => a + (b - a) * azar();
  const caras = [];
  // Las caras que la camara no ve: solo hacen sombra.
  const ocultas = [];
  const vertices = [];
  const indices = [];

  // --- Herramientas ---------------------------------------------------------
  // `crece` es la altura desde la que sube cada vertice; `dy`, desde donde cae.
  const cara = (ps, n, { t0, t1, dy = 0, crece, tono = 0.05, tipo = 0, luz = 9, clase = 0, alto = tipo ? [0, 0, 1, 1] : [0, 0, 0, 0] }, destino = caras) => {
    [0, 1, 2, 0, 2, 3].forEach((i) =>
      destino.push(...ps[i], ...n, t0, t1, crece === undefined ? dy : crece - ps[i][1], tipo, tipo ? luz : tono, alto[i], clase)
    );
  };

  // Una linea: `g` es el grosor en px y `l` la claridad. `caen` da la caida de cada
  // punto, para un cable con una punta fija.
  const linea = (p, { t0, t1, g = 1.1, l = 0.8, dy = 0, crece, ta = t0, tb = t1, t2 = 9, clase = 0, caen }) => {
    const s = [0];
    for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]));
    const total = s[s.length - 1] || 1;
    const base = vertices.length / 17;
    p.forEach((q, i) => {
      const a = p[Math.max(0, i - 1)];
      const b = p[Math.min(p.length - 1, i + 1)];
      const cae = caen ? caen[i] : crece === undefined ? dy : crece - q[1];
      [-1, 1].forEach((lado) =>
        vertices.push(...q, b[0] - a[0], b[1] - a[1], b[2] - a[2], lado, s[i] / total, t0, t1, g, l, cae, ta, tb, t2, clase)
      );
      if (i) {
        const v = base + i * 2;
        indices.push(v - 2, v - 1, v, v - 1, v + 1, v);
      }
    });
  };

  // Arista de una pieza: sale completa y se mueve con ella.
  const arista = (a, b, o) =>
    linea([a, b], { g: 1.1, l: 0.86, ...o, t1: o.mueve ? o.t0 + (o.t1 - o.t0) * 0.25 : o.t1, ta: o.t0, tb: o.t1 });

  // Caja (o cubierta inclinada: sube `sx` por metro en x y `sz` en z). Solo se
  // dibujan las caras que ve la camara: la de arriba, +x y +z.
  const caja = (x0, y0, z0, x1, y1, z1, opciones) => {
    const o = { ...opciones, mueve: true, crece: opciones.dy ? undefined : opciones.crece ?? y0 };
    const { sx = 0, sz = 0, tono = 0.05, sinCara, clase } = o;
    const P = (x, y, z) => [x, y + sx * (x - (x0 + x1) / 2) + sz * (z - (z0 + z1) / 2), z];
    const A = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)];
    const B = [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)];
    if (!sinCara) {
      const f = o;
      cara(A, [0, 1, 0], { ...f, tono: tono * 2 });
      cara([B[2], B[1], A[1], A[2]], [1, 0, 0], { ...f, tono: tono * 1.25 });
      cara([B[3], B[2], A[2], A[3]], [0, 0, 1], { ...f, tono: tono * 0.8 });
      cara([B[1], B[0], A[0], A[1]], [0, 0, -1], f, ocultas);
      cara([B[0], B[3], A[3], A[0]], [-1, 0, 0], f, ocultas);
    }
    // El filo de arriba manda; los verticales y los de abajo van mas suaves.
    const { l = 0.9 } = o;
    const e = (a, b, peso = 1) => arista(a, b, { ...o, l: l * peso, clase: clase ? 3 : 0 });
    e(A[0], A[1]); e(A[1], A[2]); e(A[2], A[3]); e(A[3], A[0]);
    if (y1 - y0 > 0.35) { e(A[1], B[1], 0.7); e(A[2], B[2], 0.85); e(A[3], B[3], 0.7); }
    e(B[1], B[2], 0.6); e(B[2], B[3], 0.6);
  };

  // Punto de una pared: `eje` 'x' (mira a la via, corre en z) o 'z' (al frente).
  const en = (eje, fijo) => (u, y) => (eje === 'x' ? [fijo, y, u] : [u, y, fijo]);

  // Piedra: hiladas horizontales parejas.
  const piedra = (eje, fijo, u0, u1, y0, y1, o) => {
    const P = en(eje, fijo);
    const n = Math.max(1, Math.round((y1 - y0) / 0.42));
    for (let i = 1; i < n; i++) {
      const y = y0 + ((y1 - y0) * i) / n;
      linea([P(u0, y), P(u1, y)], { ...o, g: 0.8, l: 0.24 });
    }
  };
  // Madera o celosia: listones verticales.
  const madera = (eje, fijo, u0, u1, y0, y1, o, cada = 0.24) => {
    const P = en(eje, fijo);
    const n = Math.max(2, Math.round((u1 - u0) / (cada * 1.5)));
    for (let i = 1; i < n; i++) {
      const u = u0 + ((u1 - u0) * i) / n;
      linea([P(u, y0), P(u, y1)], { ...o, g: 0.8, l: 0.4 });
    }
  };
  // Vidrios: un marco oscuro y los panos por dentro, que se encienden.
  const vidrios = (eje, fijo, u0, u1, y0, y1, n, o) => {
    const P = en(eje, fijo);
    const Q = en(eje, fijo + 0.03);
    const normal = eje === 'x' ? [1, 0, 0] : [0, 0, 1];
    cara([P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1)], normal, { ...o, tono: 0.025 });
    const a = (u1 - u0) / n;
    for (let i = 0; i < n; i++) {
      const m = 0.07;
      const [a0, a1] = [u0 + i * a + m, u0 + (i + 1) * a - m];
      cara([Q(a0, y0 + m), Q(a1, y0 + m), Q(a1, y1 - m), Q(a0, y1 - m)], normal, { ...o, tipo: 1, luz: 0.915 + azar() * 0.055 });
      arista(P(u0 + i * a, y0), P(u0 + i * a, y1), { ...o, g: 1, l: 0.75 });
    }
    [[P(u0, y0), P(u1, y0)], [P(u1, y0), P(u1, y1)], [P(u1, y1), P(u0, y1)]].forEach(([p, q]) => arista(p, q, { ...o, l: 0.8 }));
  };

  // Dibujo plano que mira a la camara, parado en (x, z).
  const parado = (x, z, y = suelo(x, z)) => {
    const c = Math.cos(FRENTE);
    const s = Math.sin(FRENTE);
    return (u, v) => [x + c * u, y + v, z - s * u];
  };
  const NORMAL = [Math.sin(FRENTE), 0, Math.cos(FRENTE)];

  // Arbol: copa en elipse, tronco y dos ramas.
  const arbol = (x, z, alto, clase, t0, l = 0.62) => {
    const P = parado(x, z);
    const o = { t0, t1: t0 + 0.05, clase: 5 };
    const copa = clase === 'copa';
    const [cy, ry, rx] = copa ? [alto * 0.66, alto * 0.34, alto * 0.33] : [alto * 0.58, alto * 0.42, alto * 0.14];
    const n = 48;
    const borde = Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      return P(Math.cos(a) * rx, cy + Math.sin(a) * ry);
    });
    for (let i = 0; i < n; i += 2) {
      const alto = [0.5, ...[i, i + 1, i + 2].map((k) => 0.5 - 0.5 * Math.cos((k / n) * Math.PI * 2))];
      cara([P(0, cy), borde[i], borde[i + 1], borde[i + 2]], NORMAL, { ...o, tono: 0.07, alto });
    }
    linea(borde, { ...o, g: 1, l });
    // Dos hojas de contorno por dentro, del lado de la sombra.
    [0.78, 0.55].forEach((e, i) =>
      linea(Array.from({ length: 13 }, (_, j) => {
        const a = -0.9 + (j / 12) * 1.7;
        return P(Math.cos(a) * rx * e, cy + Math.sin(a) * ry * e);
      }), { ...o, g: 0.8, l: l * (0.5 - i * 0.15) })
    );
    linea([P(0, 0), P(0, cy + ry * 0.45)], { ...o, g: 1, l });
    [[0.55, 1], [0.15, -1]].forEach(([v, lado]) => linea([P(0, cy - ry * v), P(lado * rx * 0.5, cy - ry * v + rx * 0.5)], { ...o, g: 0.9, l: l * 0.8 }));
  };

  const mata = (x, z, r, t0, y = suelo(x, z)) => {
    const P = parado(x, z, y);
    [-0.7, 0, 0.7].forEach((a) => linea([P(0, 0), P(a * r, r * (1 - Math.abs(a) * 0.25))], { t0, t1: t0 + 0.03, g: 0.9, l: 0.5 }));
  };

  // Linea pegada al terreno.
  const enSuelo = (pts, o) => linea(pts.map(([x, z]) => [x, suelo(x, z) + 0.03, z]), o);
  // --- 1. Suelo -------------------------------------------------------------
  // El bloque empieza a dibujarse mientras la seccion llega (avance negativo).
  const { x0: X0, x1: X1, z0: Z0, z1: Z1, y0: Y0 } = LOTE;
  const N = 52;
  const rejilla = (i, a, b) => a + ((b - a) * i) / N;
  const tierra = { t0: -0.09, t1: -0.05 };
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const [xa, xb, za, zb] = [rejilla(i, X0, X1), rejilla(i + 1, X0, X1), rejilla(j, Z0, Z1), rejilla(j + 1, Z0, Z1)];
      const p = [[xa, za], [xb, za], [xb, zb], [xa, zb]].map(([x, z]) => [x, suelo(x, z), z]);
      const n = [(p[0][1] - p[1][1]) / (xb - xa), 1, (p[0][1] - p[3][1]) / (zb - za)];
      const m = Math.hypot(...n);
      cara(p, n.map((c) => c / m), { ...tierra, tono: 0.1 });
    }
    const [za, zb] = [rejilla(i, Z0, Z1), rejilla(i + 1, Z0, Z1)];
    cara([[X1, Y0, zb], [X1, Y0, za], [X1, suelo(X1, za), za], [X1, suelo(X1, zb), zb]], [1, 0, 0], { ...tierra, tono: 0.045 });
    const [xa, xb] = [rejilla(i, X0, X1), rejilla(i + 1, X0, X1)];
    cara([[xa, Y0, Z1], [xb, Y0, Z1], [xb, suelo(xb, Z1), Z1], [xa, suelo(xa, Z1), Z1]], [0, 0, 1], { ...tierra, tono: 0.03 });
  }
  const borde = { t0: -0.08, t1: 0.01, g: 1.1, l: 0.58 };
  const tira = (f) => Array.from({ length: 29 }, (_, i) => f(i / 28));
  const orillas = [
    (u) => [X0 + (X1 - X0) * u, Z0], (u) => [X1, Z0 + (Z1 - Z0) * u],
    (u) => [X1 + (X0 - X1) * u, Z1], (u) => [X0, Z1 + (Z0 - Z1) * u],
  ];
  orillas.forEach((f) => enSuelo(tira(f), borde));
  [[X1, Z0], [X1, Z1], [X0, Z1]].forEach(([x, z]) => arista([x, suelo(x, z), z], [x, Y0, z], borde));
  arista([X1, Y0, Z0], [X1, Y0, Z1], borde);
  arista([X1, Y0, Z1], [X0, Y0, Z1], borde);
  // Los estratos del corte.
  for (let c = 1; c < 4; c++) {
    const y = (x, z) => Y0 + ((suelo(x, z) - Y0) * c) / 4;
    const o = () => ({ t0: 0.04 - c * 0.012, t1: 0.09 - c * 0.012, g: 0.8, l: 0.14 + c * 0.05 });
    linea(tira((u) => { const z = Z0 + (Z1 - Z0) * u; return [X1, y(X1, z), z]; }), o());
    linea(tira((u) => { const x = X0 + (X1 - X0) * u; return [x, y(x, Z1), Z1]; }), o());
  }
  // Una malla de 2 m que deja ver como cae la ladera.
  const malla = (i) => ({ t0: 0.01 + i * 0.002, t1: 0.06 + i * 0.002, g: 0.7, l: 0.15 });
  for (let x = X0 + 2, i = 0; x < X1 - 0.5; x += 2, i++) enSuelo(tira((u) => [x, Z0 + (Z1 - Z0) * u]), malla(i));
  for (let z = Z0 + 2, i = 0; z < Z1 - 0.5; z += 2, i++) enSuelo(tira((u) => [X0 + (X1 - X0) * u, z]), malla(i));
  // Los arboles que ya estaban.
  [[-11.4, -16.8, 5.6, 'copa'], [-8.9, -17.4, 7.4, 'pino'], [-6.2, -17, 5, 'copa'], [9.9, -17.4, 5.6, 'copa']].forEach(([x, z, a, c], i) =>
    arbol(x, z, a, c, 0.02 + i * 0.016, 0.5)
  );

  // Replanteo: la planta de la casa trazada en el terreno.
  const planta = { t0: 0.115, t1: 0.17, g: 1.1, l: 0.8 };
  const recta = (xa, za, xb, zb, o) => arista([xa, 0.03, za], [xb, 0.03, zb], o);
  const rect = (xa, za, xb, zb, o) => { recta(xa, za, xb, za, o); recta(xb, za, xb, zb, o); recta(xb, zb, xa, zb, o); recta(xa, zb, xa, za, o); };
  rect(-6, -13.5, -1, 10, planta);
  rect(2, -17, 7, -2.5, planta);
  rect(2, -2.5, 7.4, 6.5, { ...planta, t0: 0.13, t1: 0.18 });
  rect(-12, -4, -8, 12.5, { ...planta, t0: 0.13, t1: 0.18 });
  [-13.5, -8, -2.5, 3.5, 10].forEach((z) => recta(-7.4, z, 8.4, z, { ...planta, l: 0.32, g: 0.8 }));
  [-6, -1, 2, 7].forEach((x) => recta(x, x < 0 ? -14.2 : -17.6, x, 11, { ...planta, l: 0.32, g: 0.8 }));

  // Las estacas del trazado, hasta que se funde la placa.
  [[-6, -13.5], [-1, -13.5], [-6, 10], [-1, 10], [2, -17], [7, -17], [2, 6.5], [7.4, 6.5], [7, -2.5], [-12, -4], [-8, -4], [-12, 12.5], [-8, 12.5]].forEach(([x, z], i) =>
    linea([[x, 0, z], [x, 1.1, z]], { t0: 0.1 + i * 0.002, t1: 0.115 + i * 0.002, t2: 0.262, g: 1.5, l: 0.95 })
  );

  // Terrazas talladas al frente: la casa baja con la ladera.
  [[-6.6, 11.8, -0.4, 13.5, -0.75], [-7.4, 13.3, -1.6, 15, -1.75], [-6.8, 14.8, -0.6, 16.3, -2.75]].forEach(([xa, za, xb, zb, y], i) => {
    const t = { t0: 0.165 + i * 0.018, t1: 0.215 + i * 0.018 };
    caja(xa, y - 1.5, za, xb, y, zb, { ...t, tono: 0.045 });
    piedra('z', zb, xa, xb, Math.max(y - 1, suelo((xa + xb) / 2, zb)), y, { t0: t.t1 - 0.02, t1: t.t1 + 0.02 });
  });
  // Zapatas y despues las placas que las tapan.
  const COLA = [-5.8, -1.2].flatMap((x) => [-13.3, -8.6, -4, 0.6, 5.2, 9.8].map((z) => [x, z]));
  const COLB = [2.2, 6.8].flatMap((x) => [-16.8, -12, -7.2, -2.6].map((z) => [x, z]));
  const COLG = [[2.3, 2], [2.3, 6.2], [7.1, 2], [7.1, 6.2]];
  [...COLA, ...COLB, ...COLG].forEach(([x, z], i) => {
    const t0 = 0.2 + i * 0.0014;
    caja(x - 0.42, 0, z - 0.42, x + 0.42, 0.22, z + 0.42, { t0, t1: t0 + 0.02, g: 1, tono: 0.07 });
  });
  const placa = { t0: 0.262, t1: 0.29, tono: 0.07 };
  caja(-6.2, 0.02, -13.7, -0.8, 0.3, 10.2, placa);
  caja(1.8, 0.02, -17.2, 7.2, 0.3, -2.4, placa);
  caja(1.8, 0.02, -2.4, 7.6, 0.16, 6.6, { ...placa, t0: 0.27 });

  // Las varillas que esperan a las columnas.
  [...COLA, ...COLB, ...COLG].forEach(([x, z], i) =>
    [[-0.13, -0.13], [0.13, -0.13], [0.13, 0.13], [-0.13, 0.13]].forEach(([a, b]) =>
      linea([[x + a, 0.3, z + b], [x + a, 1.35, z + b]], { t0: 0.284 + i * 0.0005, t1: 0.294 + i * 0.0005, t2: 0.35, g: 0.9, l: 0.75 })
    )
  );

  // --- 2. Estructura --------------------------------------------------------
  const columna = (x, z, y0, y1, t0, r = 0.13) => caja(x - r, y0, z - r, x + r, y1, z + r, { t0, t1: t0 + 0.03, g: 1, tono: 0.08 });
  const P1 = 3.2; // piso alto
  COLA.forEach(([x, z], i) => columna(x, z, 0.3, P1, 0.335 + i * 0.003));
  COLB.forEach(([x, z], i) => columna(x, z, 0.3, P1, 0.318 + i * 0.003));
  COLG.forEach(([x, z], i) => columna(x, z, 0.16, P1 - 0.1, 0.338 + i * 0.004));
  // La torre grua, en celosia: mastil quieto y pluma que gira.
  const obra = { t0: 0.313, t1: 0.35, t2: 0.625, g: 1, l: 0.85 };
  const { x: gx, z: gz, alto: ga } = GRUA;
  const r = 0.38;
  const esquinas = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => [gx + a, gz + b]);
  esquinas.forEach(([x, z], i) => {
    linea([[x, 0, z], [x, ga, z]], obra);
    if (i !== 1 && i !== 2) return; // el zigzag, en las dos caras que se ven
    const [x2, z2] = esquinas[i + 1];
    linea(Array.from({ length: 16 }, (_, j) => (j % 2 ? [x2, (ga * j) / 15, z2] : [x, (ga * j) / 15, z])), { ...obra, g: 0.8, l: 0.5 });
  });
  const pluma = { t0: 0.335, t1: 0.358, t2: 0.625, g: 1.1, l: 0.95, clase: 2 };
  const B = (u, y, w = 0) => [gx + u, ga + y, gz + w];
  const largo = 12.4;
  linea([B(-4.4, 0, -0.3), B(largo, 0, -0.3), B(largo, 0, 0.3), B(-4.4, 0, 0.3), B(-4.4, 0, -0.3)], pluma);
  linea([B(0.4, 0.8), B(largo, 0.25)], pluma);
  linea(Array.from({ length: 25 }, (_, j) => (j % 2 ? B(0.4 + j * 0.5, 0.8 - j * 0.023) : B(0.4 + j * 0.5, 0, j % 4 ? 0.3 : -0.3))), { ...pluma, g: 0.8, l: 0.5 });
  [[-0.3, -0.3], [0.3, 0.3]].forEach(([a, b]) => linea([B(a, 0, b), B(0, 2)], pluma));
  linea([B(-4, 0), B(0, 2), B(8, 0.45)], { ...pluma, g: 0.8, l: 0.7 });
  linea([B(-4.2, 0), B(-4.2, -1.1), B(-3.1, -1.1), B(-3.1, 0)], { ...pluma, g: 1.4 });
  // El cable y las eslingas bajan con cada pieza.
  const izar = ({ x, z, y, t0, t1 }, dy, ancho, hondo, sx = 0) => {
    const o = { t0: t0 - 0.006, t1: t0, ta: t0, tb: t1, t2: t1 + 0.002, g: 0.9, l: 0.9 };
    linea([[x, y + 2.2, z], [x, ga, z]], { ...o, caen: [dy, 0] });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => linea([[x + a * ancho, y + sx * a * ancho, z + b * hondo], [x, y + 2.2, z]], { ...o, dy, l: 0.6 }));
  };
  const baja = ({ t0, t1 }, dy) => ({ t0, t1, dy });
  izar(PIEZAS.losaB, 4, 2.2, 5.5);
  izar(PIEZAS.losaG, 4, 2.2, 3.4);
  izar(PIEZAS.losaA, 4, 2.4, 8);
  izar(PIEZAS.techoA, 4.6, 2.9, 9, -0.13);
  izar(PIEZAS.techoB, 4.6, 2.9, 7.5, 0.16);
  // Los entrepisos salen en alero.
  caja(-6.8, P1, -14, -0.6, P1 + 0.24, 10.8, { ...baja(PIEZAS.losaA, 4), tono: 0.07 });
  caja(1.7, P1, -17.6, 7.7, P1 + 0.24, -2.4, { ...baja(PIEZAS.losaB, 4), tono: 0.07 });
  caja(1.7, P1 - 0.05, -2.4, 7.8, P1 + 0.24, 6.8, { ...baja(PIEZAS.losaG, 4), tono: 0.07 });
  // Las cubiertas suben hacia afuera: se miran por encima del jardin.
  const techoA = (x) => 6.75 - 0.13 * (x + 3.5);
  const techoB = (x) => 6.5 + 0.16 * (x - 4.8);
  COLA.forEach(([x, z], i) => columna(x, z, P1 + 0.24, techoA(x), 0.472 + i * 0.0015));
  [...COLB, [2.6, 1.2], [6.8, 1.2]].forEach(([x, z], i) => columna(x, z, P1 + 0.24, techoB(x), 0.484 + i * 0.002));
  const vigas = (xa, xb, techo, zs, t0) => zs.forEach((z, i) => arista([xa, techo(xa), z], [xb, techo(xb), z], { t0: t0 + i * 0.004, t1: t0 + 0.03 + i * 0.004, l: 0.8, clase: 3 }));
  vigas(-5.8, -1.2, techoA, [-13.3, -8.6, -4, 0.6, 5.2, 9.8], 0.495);
  vigas(2.2, 6.8, techoB, [-16.8, -12, -7.2, -2.6, 1.2], 0.515);
  const techo = (xa, za, xb, zb, y, sx, pieza) => {
    caja(xa, y, za, xb, y + 0.24, zb, { ...baja(pieza, 4.6), sx, g: 1.5, l: 1, tono: 0.055, clase: 1 });
    // Las juntas de la lamina.
    const P = (x, z) => [x, y + 0.26 + sx * (x - (xa + xb) / 2), z];
    for (let z = za + 0.7; z < zb - 0.2; z += 0.7) linea([P(xa + 0.15, z), P(xb - 0.15, z)], { t0: pieza.t1 - 0.004, t1: pieza.t1 + 0.006, g: 0.8, l: 0.13, clase: 1 });
  };
  techo(-7.5, -15, 0.2, 11.6, techoA(-3.65), -0.13, PIEZAS.techoA);
  techo(1.1, -18.3, 8.6, 3, techoB(4.85), 0.16, PIEZAS.techoB);

  // --- 3. Espacios ----------------------------------------------------------
  const muro = (xa, y0, za, xb, y1, zb, t0, extra) => caja(xa, y0, za, xb, y1, zb, { t0, t1: t0 + 0.035, tono: 0.04, ...extra });
  const trama = (t0) => ({ t0: t0 + 0.02, t1: t0 + 0.06 });
  // Modulo social: piedra negra al frente; la esquina de abajo queda abierta.
  muro(-4, 0.3, 9.7, -1, P1, 10, 0.625);
  piedra('z', 10, -4, -1, 0.3, P1, trama(0.625));
  // Los muros altos quedan cortados a 1.1 m para ver adentro; suben al cerrar.
  const PISO = P1 + 0.24;
  const cortado = (xa, za, xb, zb, y1, t0) => {
    muro(xa, PISO, za, xb, PISO + 1.1, zb, t0, { t2: 0.825 });
    muro(xa, PISO, za, xb, y1, zb, 0.8, { crece: PISO + 1.1 });
  };
  cortado(-6, 9.7, -1, 10, techoA(-1) - 0.02, 0.635);
  piedra('z', 10, -6, -1, PISO, techoA(-1), trama(0.81));
  cortado(-1.25, -13.5, -1, 9.7, techoA(-1), 0.64);
  piedra('x', -1, 3.6, 10, PISO, techoA(-1), trama(0.81));
  piedra('x', -1, -13.5, -1.1, PISO, techoA(-1), trama(0.815));
  // Los cuartos: tabiques con su puerta y los muebles que dan la escala.
  const tabique = (xa, xb, z, puerta, t0) => {
    muro(xa, PISO, z, puerta, PISO + 1.1, z + 0.14, t0, { tono: 0.07 });
    if (xb - puerta > 1) muro(puerta + 0.9, PISO, z, xb, PISO + 1.1, z + 0.14, t0, { tono: 0.07 });
  };
  const mueble = (x, z, ancho, hondo, alto, t0, y = PISO) => caja(x, y, z, x + ancho, y + alto, z + hondo, { t0, t1: t0 + 0.02, tono: 0.1, g: 1, l: 0.85 });
  const cama = (x, z, t0) => {
    mueble(x, z, 2.1, 1.7, 0.45, t0);
    [0.12, 0.92].forEach((d) => mueble(x + 0.12, z + d, 0.45, 0.66, 0.14, t0 + 0.008, PISO + 0.45));
    linea([[x + 0.8, PISO + 0.47, z], [x + 0.8, PISO + 0.47, z + 1.7]], { t0: t0 + 0.01, t1: t0 + 0.02, l: 0.6 });
  };
  [[-9.4, -2.3], [-4.6, -2.3], [0.2, -2.3], [5, -2.3]].forEach(([z, p], i) => tabique(-5.9, -1.3, z, p, 0.66 + i * 0.005));
  [[-12.2, 2.1], [-7.4, 2.1]].forEach(([z, p], i) => { muro(p + 0.9, PISO, z, 6.9, PISO + 1.1, z + 0.14, 0.665 + i * 0.005, { tono: 0.07 }); });
  [-12.6, -7.8].forEach((z, i) => cama(-5.7, z, 0.69 + i * 0.006));
  mueble(-5.7, -3.4, 1.2, 2.4, 0.75, 0.7); // estudio
  mueble(-4.2, -2.6, 0.55, 0.55, 0.5, 0.71);
  mueble(-5.7, 1, 0.9, 3.2, 0.5, 0.705); // estar
  mueble(-5.7, 1, 0.25, 3.2, 0.9, 0.71);
  mueble(-4, 1.7, 1, 1.6, 0.35, 0.715);
  // La sala del frente es de doble altura (render 05): el vacio, con su cruz.
  const vacio = { t0: 0.7, t1: 0.73, t2: 0.86, g: 0.9, l: 0.6 };
  const hueco = [[-5.8, 5.3], [-1.4, 5.3], [-1.4, 9.5], [-5.8, 9.5]].map(([x, z]) => [x, PISO + 0.02, z]);
  cara(hueco, [0, 1, 0], { ...vacio, tono: 0.012 });
  linea([...hueco, hueco[0]], vacio);
  linea([hueco[0], hueco[2]], { ...vacio, l: 0.35 });
  linea([hueco[1], hueco[3]], { ...vacio, l: 0.35 });
  [-15.6, -10.8, -5.9].forEach((z, i) => cama(3.2, z, 0.69 + i * 0.006));
  // Modulo de la via: base de piedra y muro del fondo del parqueadero.
  muro(6.75, 0.3, -17, 7, P1, -2.5, 0.65);
  piedra('x', 7, -17, -2.5, 2, P1, trama(0.65));
  muro(1.9, 0.16, -2.5, 7.2, P1 - 0.05, -2.3, 0.655);
  piedra('z', -2.3, 2, 7.2, 0.2, P1 - 0.1, trama(0.655));
  muro(1.8, 0.16, -2.3, 2, 1.5, 6.5, 0.66);
  piedra('z', 6.5, 1.8, 2, 0.2, 1.5, trama(0.66));
  cortado(2, -2.7, 7, -2.5, techoB(2), 0.665);
  madera('z', -2.5, 2, 7, PISO, techoB(2), trama(0.81), 0.3);
  // El andamio del frente, mientras suben los muros.
  const andamio = (t0) => ({ t0, t1: t0 + 0.02, t2: 0.755, g: 0.9, l: 0.6 });
  [10.7, 11.6].forEach((z) => {
    for (let i = 0; i < 4; i++) linea([[-6.2 + i * 1.8, 0, z], [-6.2 + i * 1.8, 6.6, z]], andamio(0.625 + i * 0.003));
    [2, 4, 6].forEach((y, i) => linea([[-6.2, y, z], [-0.8, y, z]], andamio(0.635 + i * 0.006)));
  });
  for (let i = 0; i < 4; i++) [2, 4, 6].forEach((y, j) => linea([[-6.2 + i * 1.8, y, 10.7], [-6.2 + i * 1.8, y, 11.6]], andamio(0.638 + j * 0.006)));
  [[0, 2], [2, 4], [4, 6]].forEach(([a, b], i) => linea([[-6.2 + (i % 2) * 3.6, a, 11.6], [-4.4 + (i % 2) * 3.6, b, 11.6]], andamio(0.65)));
  // La caja de madera de la escalera une los dos modulos.
  muro(-0.95, 0.1, -1, 1.75, 6.9, 3.5, 0.675, { tono: 0.05 });
  madera('z', 3.5, -0.95, 1.75, 0.2, 6.8, trama(0.675), 0.17);
  madera('x', 1.75, -1, 3.5, 3.4, 6.8, trama(0.675), 0.17);
  caja(-1.5, 6.95, -1.6, 2.3, 7.13, 4.3, { t0: 0.7, t1: 0.74, dy: 3, sx: 0.03, sz: -0.03, g: 1.4, l: 1, tono: 0.055 });
  // El jardin interior y su lucernario.
  for (let z = -13; z < -1.8; z += 0.75) arista([-0.2, 6.15, z], [1.5, 6.05, z], { t0: 0.715, t1: 0.745, l: 0.55, g: 0.9 });
  for (let i = 0; i < 9; i++) mata(entre(-0.4, 1.4), entre(-13, -1.5), entre(0.8, 1.6), 0.72 + i * 0.004, 0.1);
  // El cubo de madera de la entrada.
  const cubo = { t0: 0.7, t1: 0.74, tono: 0.06, g: 1.3, l: 1 };
  caja(7.05, 0, -2.4, 8.9, 0.2, 1, cubo);
  caja(7.05, 0.2, -2.4, 8.9, 3.05, -2.2, cubo);
  caja(7.05, 0.2, 0.8, 8.9, 3.05, 1, cubo);
  caja(7.05, 3.05, -2.4, 8.9, 3.25, 1, cubo);
  madera('z', 1, 7.1, 8.9, 0.2, 3, trama(0.7), 0.2);
  madera('x', 7.05, -2.2, 0.8, 0.3, 3, trama(0.71), 0.35);
  mata(8, -1.6, 1.2, 0.76, 0.2);
  // La terraza y la piscina.
  const cubierta = { t0: 0.7, t1: 0.75, tono: 0.045 };
  caja(-12.4, -2.8, -14, -6.4, 0.12, 12.9, cubierta);
  piedra('z', 12.9, -12.4, -6.4, -1.4, 0.05, trama(0.73));
  caja(-6.4, 0.02, 10.2, -0.8, 0.14, 11.7, cubierta);
  for (let z = 10.5; z < 11.6; z += 0.4) linea([[-6.4, 0.16, z], [-0.8, 0.16, z]], { ...trama(0.73), g: 0.8, l: 0.3 });
  caja(-5.4, 0.14, 10.2, -1, 0.3, 10.9, { ...cubierta });
  const [pa, pb] = [[-11.9, -4], [-8, 12.5]];
  // La pergola del asador, al fondo de la piscina.
  [-13.2, -9, -4.9].forEach((z, i) => [-12, -7.4].forEach((x) => columna(x, z, 0.12, 2.9, 0.7 + i * 0.004, 0.07)));
  caja(-12.6, 2.9, -13.8, -6.9, 3.06, -4.4, { t0: 0.72, t1: 0.76, dy: 3, g: 1.2, tono: 0.05 });
  cara([[pa[0], 0.14, pa[1]], [pb[0], 0.14, pa[1]], [pb[0], 0.14, pb[1]], [pa[0], 0.14, pb[1]]], [0, 1, 0], { t0: 0.74, t1: 0.77, tono: 0.015 });
  [[pa[0], pa[1], pb[0], pa[1]], [pb[0], pa[1], pb[0], pb[1]], [pb[0], pb[1], pa[0], pb[1]], [pa[0], pb[1], pa[0], pa[1]]].forEach(([xa, za, xb, zb]) =>
    arista([xa, 0.15, za], [xb, 0.15, zb], { t0: 0.72, t1: 0.76, l: 0.95 })
  );

  // --- 4. Fachada y luz -----------------------------------------------------
  const v = (t0) => ({ t0, t1: t0 + 0.035 });
  vidrios('z', 9.95, -6, -4.05, 0.3, P1, 2, v(0.795));
  vidrios('x', -1.02, -13.5, -1.1, 0.3, P1, 11, v(0.8));
  vidrios('x', -1.02, 3.6, 9.6, 0.3, P1, 5, v(0.803));
  // Las rendijas del muro de piedra.
  [-5.6, -4.85, -4.2, -3.5, -2.8, -2.1, -1.5].forEach((x, i) => {
    const o = v(0.81 + i * 0.003);
    cara([[x, P1 + 0.3, 10.03], [x + 0.17, P1 + 0.3, 10.03], [x + 0.17, techoA(x) - 0.05, 10.03], [x, techoA(x) - 0.05, 10.03]], [0, 0, 1], { ...o, tipo: 1, luz: 0.92 + i * 0.006 });
    [x, x + 0.17].forEach((u) => arista([u, P1 + 0.3, 10.03], [u, techoA(x) - 0.05, 10.03], { ...o }));
  });
  // El ventanal largo hacia la via, con sus parales.
  caja(6.7, P1 + 0.24, -17, 6.95, techoB(6.7), -2.6, { ...v(0.79), sinCara: true });
  vidrios('x', 7, -16.9, -2.7, P1 + 0.3, techoB(6.7), 16, v(0.82));
  for (let i = 0; i < 17; i++) caja(7.02, P1 + 0.24, -16.94 + i * 0.8875, 7.22, techoB(7), -16.86 + i * 0.8875, { ...v(0.835 + i * 0.002), l: 0.7, g: 0.9 });
  vidrios('z', -2.47, 3.2, 5.8, P1 + 0.3, 5.7, 2, v(0.84));
  // El agua de la piscina.
  for (let i = 1; i < 6; i++) linea(Array.from({ length: 33 }, (_, j) => [-11.9 + i * 0.65, 0.16, -3.6 + j * 0.49]), { t0: 0.83 + i * 0.006, t1: 0.88 + i * 0.006, g: 0.9, l: 0.34, clase: 4 });
  // Seto, jardinera colgante y la terraza verde sobre el parqueadero.
  caja(7.3, 0.02, -17, 8.1, 1.75, -2.7, { ...v(0.845), tono: 0.06, l: 0.7 });
  madera('x', 8.1, -17, -2.7, 0.1, 1.65, trama(0.85), 0.4);
  rect2(2.4, -1.7, 7.1, 6.1);
  function rect2(xa, za, xb, zb) {
    const y = P1 + 0.26;
    [[xa, za, xb, za], [xb, za, xb, zb], [xb, zb, xa, zb], [xa, zb, xa, za]].forEach(([a, b, c, d]) => arista([a, y, b], [c, y, d], { ...v(0.85), l: 0.7 }));
    for (let x = xa + 0.45; x < xb - 0.2; x += 0.45) linea([[x, y, za], [x, y, zb]], { ...trama(0.86), g: 0.8, l: 0.28 });
  }
  // El carro clasico de los renders, bajo la terraza.
  const carro = (z, y) => [6.1, 0.16 + y, 1.6 + z];
  const tinta = { t0: 0.88, t1: 0.92, g: 1.1, l: 0.9 };
  linea([[0, 0.35], [0.05, 0.85], [1.1, 0.95], [1.65, 1.38], [2.7, 1.38], [3.25, 0.95], [4.1, 0.85], [4.15, 0.35], [0, 0.35]].map((p) => carro(...p)), tinta);
  [0.85, 3.3].forEach((c) => linea(Array.from({ length: 21 }, (_, i) => carro(c + Math.cos(i * 0.31416) * 0.32, 0.32 + Math.sin(i * 0.31416) * 0.32)), tinta));
  // La luz de adentro cae afuera: `p` va del borde lejano al que esta contra el vidrio.
  const charco = (p, fuerza) => cara(p, [0, 1, 0], { t0: 0.9, t1: 0.92, tipo: 2, luz: fuerza });
  charco([[1.75, 0.05, 10.6], [1.75, 0.05, 3.6], [-0.78, 0.05, 3.6], [-0.78, 0.05, 9.6]], 0.42);
  charco([[-6.4, 0.17, 11.7], [-3.4, 0.17, 11.7], [-4, 0.17, 10.9], [-6, 0.17, 10.9]], 0.4);
  charco([[10.7, 0.05, -2], [10.7, 0.05, -15], [8.15, 0.05, -15], [8.15, 0.05, -2.8]], 0.3);
  charco([[7.4, 0.18, 6.4], [2, 0.18, 6.4], [2, 0.18, -2.2], [7.1, 0.18, -2.2]], 0.42);
  charco([[10.8, 0.05, 1.5], [10.8, 0.05, -2.2], [8.95, 0.05, -2.2], [8.95, 0.05, 0.8]], 0.4);
  charco([[pa[0], 0.15, pb[1]], [pa[0], 0.15, pa[1]], [pb[0], 0.15, pa[1]], [pb[0], 0.15, pb[1]]], 0.5);
  // Las luminarias de las terrazas (render 10).
  [[-5.9, 13.1, -0.75], [-3.6, 13.1, -0.75], [-1.2, 13.1, -0.75], [-6.7, 14.6, -1.75], [-4.4, 14.6, -1.75], [-2.2, 14.6, -1.75], [-6.1, 15.9, -2.75], [-3.8, 15.9, -2.75], [-1.4, 15.9, -2.75]].forEach(([x, z, y], i) => {
    linea([[x, y, z], [x, y + 0.5, z]], { t0: 0.9 + i * 0.004, t1: 0.91 + i * 0.004, g: 2.4, l: 1 });
    [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([a, b]) => {
      const c = [x, y + 0.03, z];
      const [lx, lz] = [0.95, 0.38];
      charco([[x + a * lx, y + 0.03, z + b * lz], [x - b * lx, y + 0.03, z + a * lz], c, c], 0.5);
    });
  });
  // Paisaje.
  arbol(-11.4, 15.2, 4.4, 'copa', 0.86, 0.72);
  arbol(10, -13.5, 4.6, 'copa', 0.875, 0.7);

  return {
    caras: new Float32Array(caras.concat(ocultas)),
    visibles: caras.length / 13,
    trazos: new Float32Array(vertices),
    indices: new Uint32Array(indices),
  };
}

export const DIBUJO = armar;
