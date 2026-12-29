import { viaje } from '../utils/regreso';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useReducedMotion } from '../hooks/useMedia';
import { seguirDedo, seguirInclinacion } from '../utils/dedo';

/**
 * El eclipse: un disco negro a contraluz, dibujado en vivo con un shader (WebGL
 * puro, sin three.js). Es uno solo para toda la pagina: va como primer hijo
 * del bloque que contiene la portada y las secciones con [data-eclipse-destino].
 *
 * La luz esta detras del disco y sigue al cursor: el borde se enciende del
 * lado del puntero. Con el cursor en el centro queda la corona pareja, como en
 * un eclipse total. Sin cursor la luz recorre el borde sola.
 *
 * El disco tiene volumen y una textura mineral apenas visible, sin crateres:
 * no es una luna. Se calcula una sola vez (RELIEVE) y cada cuadro solo la
 * ilumina, mas apagada en el centro para que el logo y los titulos se lean.
 * Afuera, la corona tiene filamentos y penachos, y donde asoma el sol hay un
 * destello.
 *
 * EL VIAJE (atado al scroll; al subir se deshace). Empieza en el centro de la
 * portada, con el logo adentro, y para en cada [data-eclipse-destino] (los
 * titulos de cada seccion, ver TituloEclipse.jsx):
 *   - De la portada a Proyectos se suelta del logo y baja encogiendose.
 *   - Entre las demas hay mucha pagina: el disco se va con su titulo y, una
 *     pantalla antes del siguiente, vuelve a entrar desde arriba por detras del
 *     contenido y baja a encerrarlo. Los titulos alternan de lado, asi que
 *     cruza en diagonal.
 *   - Quieto en una parada, sube con la pagina.
 *
 * El lienzo mide una pantalla y siempre lleva el disco a media altura: lo
 * que baja es el lienzo dentro de la pagina. Quieto en una
 * parada, lo desplaza el navegador y no tiembla en el celular.
 *
 * `--llegada` (0..1) queda en el destino para que el titulo aparezca con la luz.
 * Si useReducedMotion da true no hay viaje: el disco esta en un lugar o en el
 * otro, pero la luz sigue viva y responde al cursor.
 * Sin WebGL quedan aros hechos con CSS.
 */

const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';

// Textura del disco, una sola vez: rg = pendiente, b = tono.
const LADO_RELIEVE = 1024;
const RELIEVE = `
precision highp float;
uniform float uLado;

vec3 azar3(vec2 p){
  vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yzz) * q.zyx);
}
float ruido(vec2 x){
  vec2 i = floor(x) + 300.0, f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(azar3(i).x, azar3(i + vec2(1.,0.)).x, f.x), mix(azar3(i + vec2(0.,1.)).x, azar3(i + vec2(1.,1.)).x, f.x), f.y);
}
float nubes(vec2 x){
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * ruido(x); x = x * 2.07 + 17.3; a *= 0.5; }
  return s;
}
// Del plano a la esfera: el relieve se aprieta hacia el borde.
vec2 esfera(vec2 p){
  float r = length(p);
  return p / max(r, 1e-4) * asin(min(r, 0.998));
}
float altura(vec2 p){
  vec2 q = esfera(p);
  return 0.05 * nubes(q * 3.4) + 0.016 * nubes(q * 15.0);
}
void main(){
  vec2 p = gl_FragCoord.xy / uLado * 2.0 - 1.0;
  float e = 2.0 / uLado;
  float h = altura(p);
  vec2 g = vec2(altura(p + vec2(e, 0.)) - h, altura(p + vec2(0., e)) - h) / e;
  vec2 q = esfera(p);
  float tono = 0.62 + 0.40 * nubes(q * 2.2 + 5.1);
  gl_FragColor = vec4(clamp(g * 0.4 + 0.5, 0.0, 1.0), clamp(tono, 0.0, 1.0), 1.0);
}`;

const FRAG = `
precision highp float;
uniform sampler2D uRelieve; // relieve del disco (ver RELIEVE)
uniform vec2 uTam;     // lienzo en px
uniform vec2 uCentro;  // centro del disco en px (desde abajo)
uniform float uRadio;
uniform vec2 uLuz;     // hacia donde esta la luz; largo 0 = detras del centro
uniform float uT;
uniform float uOn;     // encendido 0..1
uniform float uDpr;    // px de lienzo por px de CSS

float azar(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
// Tres azares sin parentesco entre celdas vecinas (azar() deja filas a la vista).
vec3 azar3(vec2 p){
  vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yzz) * q.zyx);
}
// Al entero mas cercano: con azar() dos celdas vecinas no siempre coincidian en
// su esquina y la corona, en grande, mostraba bloques.
float esquina(vec2 p){ return azar3(floor(p + 0.5)).x; }
float ruido(vec3 x){
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  vec2 a = i.xy + i.z * 37.0, b = a + 37.0;
  float n0 = mix(mix(esquina(a), esquina(a + vec2(1.,0.)), f.x), mix(esquina(a + vec2(0.,1.)), esquina(a + vec2(1.,1.)), f.x), f.y);
  float n1 = mix(mix(esquina(b), esquina(b + vec2(1.,0.)), f.x), mix(esquina(b + vec2(0.,1.)), esquina(b + vec2(1.,1.)), f.x), f.y);
  return mix(n0, n1, f.z);
}

// Estrellas: una por celda, en px de CSS. 'celda' es el tamano de la celda,
// 'cuantas' la parte de celdas que tiene estrella, 'tam' el radio del nucleo.
// 'gala' 1 agrega halo y destello en cruz (solo para las mas cercanas).
float estrellas(vec2 q, float celda, float cuantas, float tam, float gala, float semilla){
  q += semilla * 173.0;
  vec2 c = floor(q / celda);
  vec3 z = azar3(c + 500.0);
  float h = z.x, h2 = z.y, h3 = z.z;
  if (h > cuantas) return 0.0;
  // Cada una se mece un poco por su cuenta alrededor de su lugar.
  vec2 pos = 0.18 + 0.64 * vec2(h2, fract(h3 * 7.0 + h * 13.0));
  pos += 0.05 * vec2(sin(uT * (0.25 + 0.3 * h3) + h2 * 40.0), cos(uT * (0.2 + 0.3 * h2) + h3 * 40.0));
  vec2 v = (fract(q / celda) - pos) * celda;
  float d2 = dot(v, v);
  // Tamanos dispares: muchas chicas y alguna grande.
  float rad = tam * mix(0.65, 1.7, h3 * h3 * h3);
  float luz = exp(-d2 / (rad * rad));
  float titila = 0.62 + 0.38 * sin(uT * (0.7 + 1.9 * h2) + h3 * 60.0);
  if (gala > 0.5) {
    luz += 0.16 * exp(-sqrt(d2) / (rad * 2.6));
    vec2 av = abs(v);
    float cruz = exp(-av.x / (rad * 3.2) - av.y * av.y * 2.2) + exp(-av.y / (rad * 3.2) - av.x * av.x * 2.2);
    luz += 0.3 * cruz * titila * step(0.45, h3);
  }
  return luz * titila * mix(0.45, 1.0, h2);
}

void main(){
  vec2 p = (gl_FragCoord.xy - uCentro) / uRadio;
  float r = length(p);
  vec2 n = p / max(r, 1e-4);
  float px = 1.0 / uRadio;
  // El borde no es perfecto: tiene una irregularidad minima.
  float d = r - 1.0 + (ruido(vec3(n * 24.0 + 60.0, 3.0)) - 0.5) * 0.0022;

  float fuerza = clamp(length(uLuz), 0.0, 1.0);
  vec2 l = uLuz / max(length(uLuz), 1e-4);
  float lado = 0.5 + 0.5 * dot(n, l);
  // Parejo con la luz detras del centro; concentrado hacia el cursor si no.
  float w = mix(0.62, 0.05 + 1.15 * pow(lado, 3.0), fuerza);

  float af = max(d, 0.0);
  float fuera = smoothstep(-px, px, d);
  float dSol = length(p - l * 1.004);
  float luz = 0.0;
  if (d > -2.0 * px) {
    // Penachos: zonas del borde donde la corona llega mucho mas lejos.
    float penacho = smoothstep(0.35, 0.85, ruido(vec3(n * 2.1 + 9.0, uT * 0.05)));
    // Filamentos: rayos finos que salen del borde y se curvan un poco.
    vec2 m = n + vec2(-n.y, n.x) * af * 0.16 * (penacho - 0.4);
    float hilo = ruido(vec3(m * 6.0 + 20.0, uT * 0.09)) * 0.45
               + ruido(vec3(m * 17.0 + 30.0, uT * 0.12 + af * 0.8)) * 0.33
               + ruido(vec3(m * 42.0 + 50.0, uT * 0.15 + af * 1.2)) * 0.22;
    float corona = mix(1.0, mix(0.52, 1.5, smoothstep(0.15, 0.85, hilo)), smoothstep(0.0, 0.16, af));

    luz += 1.35 * exp(-af * 40.0) * w;
    luz += 0.56 * exp(-af * mix(10.5, 6.2, penacho)) * w * corona;
    luz += 0.23 * exp(-af * mix(3.6, 1.9, penacho)) * w * mix(w, 1.0, 0.25) * corona;
    // Perlas de Baily: el sol se cuela por el borde, cerca de donde asoma.
    float perla = ruido(vec3(n * 34.0 + 80.0, 7.0));
    luz += fuerza * 2.4 * perla * perla * perla * exp(-af * 55.0) * pow(lado, 18.0);
  }
  // El punto donde asoma el sol, con dos rayos finos.
  luz += fuerza * (0.80 * exp(-dSol * 9.0) + 0.22 * exp(-dSol * 3.2));
  vec2 v = p - l * 1.004;
  float a1 = abs(dot(v, l)), a2 = abs(dot(v, vec2(-l.y, l.x)));
  float rayos = exp(-a2 * 4.2 - a1 * 95.0) + 0.7 * exp(-a1 * 5.0 - a2 * 95.0);
  luz += fuerza * 0.42 * rayos;

  // Dentro del disco: casi negro.
  float adentro = 0.0;
  if (d < 2.0 * px) {
    // min(): afuera estas exponenciales crecerian sin tope y se comerian la luz.
    float di = min(d, 0.0);
    adentro = (0.60 * exp(di * 75.0) + 0.06 * exp(di * 10.0)) * w;
    vec3 suelo = texture2D(uRelieve, p * 0.5 + 0.5).rgb;
    float z = sqrt(max(0.0, 1.0 - r * r));
    vec3 N = normalize(vec3(p - (suelo.rg - 0.5) * 2.5 * 0.8, z + 0.12));
    // Luz cenicienta: tenue, de costado hacia el cursor, para que se lea el relieve.
    float ceniza = max(0.0, dot(N, normalize(vec3(l * 0.95 * fuerza, 0.55))));
    // Luz rasante: el sol, por detras, alcanza una franja junto al borde.
    float rasante = max(0.0, dot(N, normalize(vec3(l, -1.25)))) * fuerza;
    // Mas apagada en el centro: ahi van el logo y los titulos.
    float calma = mix(0.30, 1.0, smoothstep(0.25, 0.95, length(p * vec2(0.85, 1.35))));
    adentro += suelo.b * (0.06 * ceniza * ceniza * calma + 0.26 * rasante * smoothstep(0.55, 1.0, r));
    // El resplandor del sol se derrama apenas sobre el disco.
    adentro += fuerza * (0.16 * exp(-dSol * 8.0) + 0.12 * rayos);
  }
  float total = mix(adentro, luz, fuera);

  // Aro finisimo siempre visible: el disco nunca se pierde.
  total += 0.13 * (1.0 - smoothstep(0.0, 1.6 * px, abs(d)));

  // El cielo no se encoge con el disco. Tres capas a distinta velocidad: las
  // cercanas derivan mas y se corren un poco con la luz (profundidad).
  vec2 cielo = (gl_FragCoord.xy - 0.5 * uTam) / uDpr;
  vec2 rumbo = uT * vec2(-1.0, 0.38);
  float polvo = 0.80 * estrellas(cielo - rumbo * 2.2 + uLuz * 2.0, 24.0, 0.34, 0.62, 0.0, 1.0)
              + 1.25 * estrellas(cielo - rumbo * 4.6 + uLuz * 5.0, 62.0, 0.38, 0.95, 0.0, 2.0)
              + 1.70 * estrellas(cielo - rumbo * 7.5 + uLuz * 11.0, 165.0, 0.46, 1.25, 1.0, 3.0);
  total += fuera * polvo * (0.50 + 0.75 * exp(-af * 1.5) * w);

  total = 1.0 - exp(-total * 1.55 * uOn);

  // Se funde con la pagina abajo y arriba, sin corte.
  total *= smoothstep(0.0, 0.16, gl_FragCoord.y / uTam.y) * (1.0 - smoothstep(0.9, 1.0, gl_FragCoord.y / uTam.y));

  // Grano fino: evita las bandas en los degrades oscuros.
  total += (azar(gl_FragCoord.xy + fract(uT) * 61.0) - 0.5) / 160.0 * step(0.004, total);
  total = max(total, 0.0);

  float sombra = (1.0 - fuera) * 0.75 * uOn; // el disco es mas negro que el fondo
  gl_FragColor = vec4(vec3(0.985, 0.985, 0.985) * total, max(total, sombra));
}`;

function programa(gl, frag) {
  const compilar = (tipo, codigo) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const pr = gl.createProgram();
  gl.attachShader(pr, compilar(gl.VERTEX_SHADER, VERT));
  gl.attachShader(pr, compilar(gl.FRAGMENT_SHADER, frag));
  gl.bindAttribLocation(pr, 0, 'p');
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'link');
  return pr;
}

// Dibuja el relieve en una textura y la deja puesta en la unidad 0.
function hornearRelieve(gl) {
  const pr = programa(gl, RELIEVE);
  gl.useProgram(pr);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, LADO_RELIEVE, LADO_RELIEVE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.viewport(0, 0, LADO_RELIEVE, LADO_RELIEVE);
  gl.uniform1f(gl.getUniformLocation(pr, 'uLado'), LADO_RELIEVE);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb);
  gl.deleteProgram(pr);
  gl.generateMipmap(gl.TEXTURE_2D);
}

// Radio en la portada (px de CSS). El logo va adentro y mide 1.5 radios de
// ancho: si cambias estos numeros, cambia tambien los de Portada.jsx.
const radioPortada = (w, h) => Math.min(h * 0.36, w * 0.42);
// A que altura de la pantalla llega el disco a cada titulo.
const ALTURA_LLEGADA = 0.5;

const tope = (x) => Math.max(0, Math.min(1, x));
const tramo = (x, a, b) => {
  const k = tope((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

export default function Eclipse({ className = '' }) {
  const lienzo = useRef(null);
  const reducido = useReducedMotion();
  const [sinGl, setSinGl] = useState(false);

  useEffect(() => {
    const canvas = lienzo.current;
    const gl = canvas?.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    // Sin WebGL: aros quietos, uno en la portada y uno en cada titulo.
    const rendirse = () => {
      canvas?.parentElement?.querySelectorAll('[data-eclipse-destino]').forEach((d) => {
        d.style.boxShadow = '0 0 0 1px rgba(236,236,236,0.4), 0 0 70px rgba(236,236,236,0.2)';
      });
      setSinGl(true);
    };
    if (!gl) {
      rendirse();
      return;
    }
    let u;
    const armar = () => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); // 'p' va siempre en el 0 (ver programa)
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      hornearRelieve(gl);
      const pr = programa(gl, FRAG);
      gl.useProgram(pr);
      gl.uniform1i(gl.getUniformLocation(pr, 'uRelieve'), 0);
      u = Object.fromEntries(['uTam', 'uCentro', 'uRadio', 'uLuz', 'uT', 'uOn', 'uDpr'].map((k) => [k, gl.getUniformLocation(pr, k)]));
    };
    try {
      armar();
    } catch (err) {
      console.warn('[Eclipse]', err);
      rendirse();
      return;
    }

    let dpr = 1;
    const bloque = canvas.parentElement;
    const destinos = [...bloque.querySelectorAll('[data-eclipse-destino]')];
    const disco = { x: 0, y: 0, r: 1 };
    let w = 1;
    let h = 1;
    let paradas = []; // ver medir()
    let sv = null; // scroll dentro del bloque, suavizado
    let p = 0; // avance del tramo en curso
    let yLienzo = 0;
    let brillo = 1;
    let rumbo = -1; // -1 baja hacia la izquierda, 1 hacia la derecha, 0 derecho
    const llegadas = destinos.map(() => -1);
    let raf = 0;
    let visible = false;
    let perdido = false;
    let antes = 0;
    let t = 0;
    const encendido = { v: 0 };
    const luz = { x: -0.7, y: 0.7 };
    const meta = { x: -0.7, y: 0.7 };
    let inclina = null; // { x, y } -1..1, segun como se incline el telefono
    let calidad = 1; // baja sola si el equipo no alcanza a dibujar fluido
    let cuenta = 0;
    let suma = 0;
    let puntero = null; // { x, y } en px de la ventana, o null si anda sola
    let giro = Math.PI * 0.75;

    const medir = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      // Tope de pixeles: en 4K el resplandor es difuso y no necesita mas.
      dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(4.2e6 / Math.max(1, w * h))) * calidad;
      const cw = Math.max(1, Math.round(w * dpr));
      const ch = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      gl.viewport(0, 0, cw, ch);

      // Cada parada: donde queda el disco (x, y, r) y entre que scroll (a, b)
      // viaja hasta ahi desde `de`.
      const caja = bloque.getBoundingClientRect();
      const izq = canvas.getBoundingClientRect().left;
      let previa = { x: w / 2, y: h / 2, r: radioPortada(w, h), b: 0, menu: 0 };
      paradas = destinos.map((el, i) => {
        const d = el.getBoundingClientRect();
        const seccion = el.closest('section');
        // Una pantalla fija (sticky): se mide como si estuviera arriba de su
        // seccion, y el disco la acompana los `fijo` px que dura.
        const quieta = el.closest('[data-eclipse-fijo]');
        const corrida = quieta ? quieta.getBoundingClientRect().top - seccion.getBoundingClientRect().top : 0;
        const fijo = quieta ? Math.max(0, seccion.offsetHeight - quieta.offsetHeight) : 0;
        const q = { x: d.left + d.width / 2 - izq, y: d.top + d.height / 2 - caja.top - corrida, r: d.width / 2, fijo };
        // Llega antes de donde para el menu, para que nunca quede a medias.
        const menu = seccion.getBoundingClientRect().top - caja.top - parseFloat(getComputedStyle(seccion).scrollMarginTop || 0);
        const b = Math.max(previa.b + 1, Math.min(q.y - h * ALTURA_LLEGADA, menu - 14));
        // Y no se va de una parada mientras el menu la deja en pantalla.
        const a = i === 0 ? 0 : Math.min(b - 1, Math.max(previa.b, previa.menu + 40, b - h));
        // Si la parada anterior ya salio por arriba, entra desde fuera de la
        // pantalla: el salto no se ve.
        const lejos = previa.y < a - h / 2;
        const de = lejos ? { x: previa.x, y: a - h / 2, r: q.r * 1.35 } : previa;
        previa = { ...q, y: q.y + fijo, b: b + fijo, menu: menu + fijo };
        return { ...q, a, b, de, menu };
      });
    };

    // Lleva el disco (y el lienzo) al punto que toca segun el scroll.
    const viajar = (dt) => {
      const s = -bloque.getBoundingClientRect().top;
      sv = reducido || sv === null || dt === 0 || Math.abs(s - sv) > h * 1.5 ? s : sv + (s - sv) * (1 - Math.exp(-dt * 14));
      if (Math.abs(s - sv) < 0.3) sv = s;

      let en = { x: w / 2, y: h / 2, r: radioPortada(w, h) }; // la portada
      p = 0;
      brillo = 1;
      paradas.forEach((q, i) => {
        let k = tope((sv - q.a) / (q.b - q.a));
        if (reducido) k = k > 0.5 ? 1 : 0;
        if (sv >= q.a && k > 0) {
          const v = tope(k / 0.9); // encaja un poco antes de que acabe el tramo
          const paso = tramo(v, 0.05, 1);
          en = {
            x: q.de.x + (q.x - q.de.x) * paso,
            y: q.de.y + (q.y - q.de.y) * (v * 0.45 + tramo(v, 0, 1) * 0.55),
            r: q.de.r + (q.r - q.de.r) * paso,
          };
          // Fijo a la pantalla sigue al scroll real y no al suavizado.
          if (q.fijo) en.y += Math.max(0, Math.min(q.fijo, s - q.menu));
          p = k;
          rumbo = Math.abs(q.x - q.de.x) < w * 0.05 ? 0 : q.x < q.de.x ? -1 : 1;
          // Entre secciones pasa por detras de los textos: baja la luz para
          // que se sigan leyendo.
          brillo = i === 0 ? 1 : 1 - 0.62 * Math.sin(Math.PI * tope(k / 0.94));
        }
        const l = reducido ? 1 : Math.round(tramo(k, 0.8, 0.98) * 200) / 200;
        if (l !== llegadas[i]) {
          llegadas[i] = l;
          destinos[i].parentElement.style.setProperty('--llegada', l);
        }
      });
      disco.x = en.x;
      disco.y = h / 2;
      disco.r = en.r;
      yLienzo = en.y - h / 2;
      canvas.style.transform = `translate3d(0, ${yLienzo.toFixed(2)}px, 0)`;
    };

    const pintar = () => {
      if (perdido) return;
      const alto = yLienzo + bloque.getBoundingClientRect().top;
      if (alto > h || alto < -h) return; // fuera de la pantalla
      gl.uniform2f(u.uTam, canvas.width, canvas.height);
      gl.uniform2f(u.uCentro, disco.x * dpr, canvas.height - disco.y * dpr);
      gl.uniform1f(u.uRadio, disco.r * dpr);
      gl.uniform2f(u.uLuz, luz.x, luz.y);
      gl.uniform1f(u.uT, t);
      gl.uniform1f(u.uOn, encendido.v * brillo);
      gl.uniform1f(u.uDpr, dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const cuadro = (ahora) => {
      const real = ahora - antes;
      const dt = Math.min(0.05, real / 1000);
      antes = ahora;
      t += dt;
      if (real < 250) {
        suma += real;
        if (++cuenta === 45) {
          if (suma / cuenta > 26 && calidad > 0.55) {
            calidad *= 0.8;
            medir();
          }
          cuenta = 0;
          suma = 0;
        }
      }
      viajar(dt);
      if (puntero) {
        // Del centro del disco al cursor; llega a plena fuerza en medio radio.
        const c = canvas.getBoundingClientRect();
        const dx = (puntero.x - c.left - disco.x) / (disco.r * 0.55);
        const dy = -(puntero.y - c.top - disco.y) / (disco.r * 0.55);
        const largo = Math.max(1, Math.hypot(dx, dy));
        meta.x = dx / largo;
        meta.y = dy / largo;
        giro = Math.atan2(meta.y, meta.x); // si se va, sigue desde aqui
      } else {
        giro -= dt * 0.32;
        meta.x = Math.cos(giro);
        meta.y = Math.sin(giro);
        if (inclina) {
          const f = Math.min(1, Math.hypot(inclina.x, inclina.y) * 1.6);
          const a = Math.atan2(-inclina.y, inclina.x);
          meta.x += (Math.cos(a) - meta.x) * f;
          meta.y += (Math.sin(a) - meta.y) * f;
        }
      }
      // En el viaje la luz va adelante, hacia donde baja el disco.
      const guia = tramo(p, 0.02, 0.25) * (1 - tramo(p, 0.7, 0.95));
      meta.x += (0.64 * rumbo - meta.x) * guia;
      meta.y += (-0.77 - meta.y) * guia;
      // Sigue con peso: igual de suave a 60 o a 120 Hz.
      const k = 1 - Math.exp(-dt * 4.5);
      luz.x += (meta.x - luz.x) * k;
      luz.y += (meta.y - luz.y) * k;
      pintar();
      raf = visible ? requestAnimationFrame(cuadro) : 0;
    };

    const alPerder = (e) => {
      e.preventDefault();
      perdido = true;
    };
    const alVolver = () => {
      perdido = false;
      armar();
      medir();
      viajar(0);
      pintar();
    };
    canvas.addEventListener('webglcontextlost', alPerder);
    canvas.addEventListener('webglcontextrestored', alVolver);

    medir();
    viajar(0);
    const ro = new ResizeObserver(() => {
      medir();
      viajar(0);
      pintar();
    });
    ro.observe(canvas);
    ro.observe(bloque); // las fotos y los filtros mueven los titulos de abajo

    const limpiarBase = () => {
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', alPerder);
      canvas.removeEventListener('webglcontextrestored', alVolver);
    };

    // Se enciende cuando termina la intro.
    let encender;
    const alEntrar = () => {
      encender = gsap.to(encendido, { v: 1, duration: viaje.primera ? 2.6 : 0.6, ease: 'power2.inOut' });
    };
    if (window.__introFin) alEntrar();
    else window.addEventListener('contraluz:intro-fin', alEntrar, { once: true });

    // Se dibuja mientras la portada o una parada esten cerca de la pantalla (el
    // lienzo no sirve de referencia: lo mueve el propio dibujo).
    const cerca = new Set();
    const io = new IntersectionObserver((entradas) => {
      const estaba = visible;
      entradas.forEach((e) => (e.isIntersecting ? cerca.add(e.target) : cerca.delete(e.target)));
      visible = cerca.size > 0;
      if (visible && !estaba) {
        antes = performance.now();
        raf = requestAnimationFrame(cuadro);
      } else if (!visible) cancelAnimationFrame(raf);
    }, { rootMargin: '75% 0px' });
    [document.getElementById('inicio'), ...destinos].forEach((el) => el && io.observe(el));

    // Sigue al cursor (o al dedo) mientras este sobre la portada.
    let soltar = 0;
    const mover = (e) => {
      const c = canvas.getBoundingClientRect();
      const dentro = e.clientX >= c.left && e.clientX <= c.right && e.clientY >= c.top && e.clientY <= c.bottom;
      clearTimeout(soltar);
      puntero = dentro ? { x: e.clientX, y: e.clientY } : null;
    };
    const irse = (e) => {
      if (e.type === 'pointerup' && e.pointerType === 'mouse') return;
      clearTimeout(soltar);
      soltar = setTimeout(() => (puntero = null), e.pointerType === 'mouse' ? 0 : 1200);
    };
    const salir = () => (puntero = null);
    const op = { passive: true };
    const sinDedo = seguirDedo((d, fase) => {
      const e = { clientX: d.x, clientY: d.y, type: fase, pointerType: 'touch' };
      if (fase === 'suelta') irse(e);
      else mover(e);
    });
    const sinInclinar = seguirInclinacion((i) => (inclina = i));
    window.addEventListener('pointermove', mover, op);
    window.addEventListener('pointerdown', mover, op);
    window.addEventListener('pointerup', irse, op);
    window.addEventListener('pointercancel', irse, op);
    document.documentElement.addEventListener('mouseleave', salir);

    return () => {
      limpiarBase();
      cancelAnimationFrame(raf);
      visible = false;
      clearTimeout(soltar);
      encender?.kill();
      io.disconnect();
      sinDedo();
      sinInclinar();
      window.removeEventListener('contraluz:intro-fin', alEntrar);
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerdown', mover);
      window.removeEventListener('pointerup', irse);
      window.removeEventListener('pointercancel', irse);
      document.documentElement.removeEventListener('mouseleave', salir);
    };
  }, [reducido]);

  if (sinGl) {
    return (
      <div aria-hidden="true" className={className}>
        <div className="absolute left-1/2 top-1/2 aspect-square w-[min(84%,72svh)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-bone/40 bg-black shadow-[-12px_-12px_90px_rgba(236,236,236,0.35)]" />
      </div>
    );
  }
  return <canvas ref={lienzo} aria-hidden="true" className={`block ${className}`} />;
}
