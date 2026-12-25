import { useEffect, useRef } from 'react';
import { corteEn, DIBUJO, ELEVA, GRUA, gruaEn, poseObra, vistaEn } from './casaL';

// Camara ortogonal comun a caras y trazos: px de pantalla y profundidad.
const CAMARA = `
uniform vec4 uCam; // cos y sen del giro, cos y sen de la altura
uniform vec3 uPose; uniform vec2 uTam; uniform float uQ; uniform float uT;
// El viento mece los arboles, mas arriba que abajo.
vec3 mece(vec3 q){ q.x += sin(uT*0.9 + q.z*0.35)*max(q.y, 0.0)*0.014; return q; }
float sale(float x){ x = 1.0 - clamp(x, 0.0, 1.0); return 1.0 - x*x*x; }
float cae(vec3 c){ return c.x * (1.0 - sale((uQ - c.y)/(c.z - c.y))); }
vec2 px(vec3 q){
  float zr = uCam.y*q.x + uCam.x*q.z;
  return uPose.xy + vec2(uCam.x*q.x - uCam.y*q.z, zr*uCam.w - q.y*uCam.z) * uPose.z;
}
float hondo(vec3 q){ return -((uCam.y*q.x + uCam.x*q.z)*uCam.z + q.y*uCam.w)/60.0; }
vec4 lugar(vec2 p, float z){ return vec4(p.x/uTam.x*2.0 - 1.0, 1.0 - p.y/uTam.y*2.0, z, 1.0); }`;

const CARA_V = `#version 300 es
in vec3 p; in vec3 n; in vec4 t; in vec3 e; // t: t0, t1, caida, tipo; e: tono o luz, degradado, clase
${CAMARA}
out float vA; flat out vec3 vN; flat out float vTipo; flat out float vE; out float vV; out float vZ; flat out float vClase;
void main(){
  vec3 q = p; q.y += cae(vec3(t.z, t.x, t.y));
  if (e.z > 4.5) q = mece(q);
  vA = clamp((uQ - t.x)/(t.y - t.x)*5.0, 0.0, 1.0);
  vN = n; vTipo = t.w; vE = e.x; vV = e.y; vZ = p.z; vClase = e.z;
  gl_Position = uQ > t.x ? lugar(px(q), hondo(q)) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const CARA_F = `#version 300 es
precision highp float;
in float vA; flat in vec3 vN; flat in float vTipo; flat in float vE; in float vV; in float vZ; flat in float vClase;
uniform float uQ; uniform float uCorte;
out vec4 color;
void main(){
  if (vClase > 0.5 && vClase < 1.5 && vZ > uCorte) discard; // la cubierta abierta
  if (vTipo > 1.5) { // la luz que cae en el piso
    float a = vE * vV * vV * smoothstep(0.93, 0.985, uQ);
    color = vec4(a);
    return;
  }
  float vidrio = step(0.5, vTipo);
  // El vidrio es oscuro de dia y al final se enciende, mas claro hacia el techo.
  float luz = smoothstep(vE, vE + 0.025, uQ);
  float v = mix(vE, mix(0.05, 0.6 + 0.36*vV, luz), vidrio);
  // El sol esta atras: lo que mira hacia arriba se aclara hacia el.
  if (vTipo < 0.5 && vN.y > 0.5) v *= 0.85 + 1.1*exp(-(vZ + 18.0)/8.0);
  color = vec4(vec3(v)*vA, vA);
}`;

// Cada trazo es una cinta que siempre mira a la pantalla, con el mismo grosor.
const TRAZO_V = `#version 300 es
in vec3 p; in vec3 d; in vec2 u; in vec4 t; in vec3 c; in vec2 s; // u: lado y avance; t: t0, t1, grosor, claridad; c: caida; s: salida y clase
${CAMARA}
uniform float uDpr; uniform vec4 uGrua; // cos y sen del giro, x y z del mastil
vec2 gira(vec2 v){ return vec2(uGrua.x*v.x - uGrua.y*v.y, uGrua.y*v.x + uGrua.x*v.y); }
out float vZ; flat out float vClase;
out float vLado; out float vS; flat out vec3 vT; out float vG;
void main(){
  vec3 q = p; q.y += cae(c);
  vec3 r = d;
  if (s.y > 4.5) q = mece(q);
  else if (s.y > 3.5) q.x += 0.13*sin(p.z*1.3 + uT*1.1 + p.x*2.0);
  if (s.y > 1.5 && s.y < 2.5) { q.xz = gira(q.xz - uGrua.zw) + uGrua.zw; r.xz = gira(r.xz); }
  vec2 a = px(q), b = px(q + r) - a;
  float l = length(b);
  vec2 n = l > 0.001 ? vec2(-b.y, b.x)/l : vec2(0.0, 1.0);
  vG = t.z * 0.5;
  float ancho = vG + 0.9/uDpr;
  vLado = u.x*ancho; vS = u.y;
  vT = vec3((uQ - t.x)/max(t.y - t.x, 0.0001), t.w * (1.0 - smoothstep(s.x, s.x + 0.015, uQ)), 0.0);
  vZ = p.z; vClase = s.y;
  gl_Position = uQ > t.x && uQ < s.x + 0.015 ? lugar(a + n*u.x*ancho, hondo(q) - 0.0035) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const TRAZO_F = `#version 300 es
precision highp float;
in float vLado; in float vS; flat in vec3 vT; in float vG;
in float vZ; flat in float vClase;
uniform float uDpr; uniform float uCorte;
out vec4 color;
void main(){
  if (vS > vT.x) discard;
  float a = clamp((vG - abs(vLado))*uDpr + 0.5, 0.0, 1.0);
  a *= vT.y;
  if (vZ > uCorte) {
    if (vClase > 0.5 && vClase < 1.5) discard;
    if (vClase > 2.5 && vClase < 3.5) a *= 0.38;
  }
  color = vec4(vec3(0.96)*a, a);
}`;

const CARAS = [['p', 3], ['n', 3], ['t', 4], ['e', 3]];
const TRAZOS = [['p', 3], ['d', 3], ['u', 2], ['t', 4], ['c', 3], ['s', 2]];

function programa(gl, vert, frag, campos, datos, indices) {
  const pr = gl.createProgram();
  [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]].forEach(([tipo, codigo]) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    gl.attachShader(pr, s);
  });
  campos.forEach(([nombre], i) => gl.bindAttribLocation(pr, i, nombre));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'link');
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
  const total = campos.reduce((s, [, n]) => s + n, 0);
  let desde = 0;
  campos.forEach(([, n], i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, total * 4, desde * 4);
    desde += n;
  });
  if (indices) {
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  }
  const u = Object.fromEntries(['uCam', 'uPose', 'uTam', 'uQ', 'uDpr', 'uCorte', 'uGrua', 'uT'].map((k) => [k, gl.getUniformLocation(pr, k)]));
  return { pr, vao, u, n: indices ? indices.length : datos.length / total };
}

let dibujo; // la geometria se arma una sola vez
function preparar(gl) {
  dibujo ??= DIBUJO();
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    caras: programa(gl, CARA_V, CARA_F, CARAS, dibujo.caras),
    trazos: programa(gl, TRAZO_V, TRAZO_F, TRAZOS, dibujo.trazos, dibujo.indices),
  };
}

/**
 * Lienzo de Casa L. `avance` devuelve cuanto va dibujado (negativo mientras la
 * seccion llega, 1 terminado), `quieto` quita el giro y el suavizado. Solo dibuja
 * mientras esta cerca de la pantalla.
 */
export default function Obra({ avance, quieto = false, className = '' }) {
  const lienzo = useRef(null);

  useEffect(() => {
    const canvas = lienzo.current;
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return; // quedan el eclipse y los textos
    let tinta = null;
    let w = 1;
    let h = 1;
    let dpr = 1;
    let q = avance();
    let mira = 0; // giro que pide el cursor
    let giro = 0;
    let tiempo = 0;
    let pintado = '';
    let raf = 0;
    let antes = 0;
    let perdido = false;

    const medir = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      pintado = '';
    };

    const pintar = () => {
      // Quieta la obra, el viento y el agua van a 30 cuadros: gasta menos.
      const clave = `${q.toFixed(4)}|${giro.toFixed(4)}|${Math.floor(tiempo * 30)}`;
      if (perdido || !tinta || clave === pintado) return;
      pintado = clave;
      gl.depthMask(true);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const vista = quieto ? 0.7 : vistaEn(q) + giro + Math.sin(tiempo * 0.32) * 0.014;
      const pose = poseObra(w, h);
      const grua = gruaEn(q);
      [tinta.caras, tinta.trazos].forEach(({ pr, vao, u, n }, i) => {
        gl.useProgram(pr);
        gl.bindVertexArray(vao);
        gl.uniform4f(u.uCam, Math.cos(vista), Math.sin(vista), Math.cos(ELEVA), Math.sin(ELEVA));
        gl.uniform3f(u.uPose, pose.x, pose.y, pose.k);
        gl.uniform2f(u.uTam, w, h);
        gl.uniform1f(u.uQ, q);
        gl.uniform1f(u.uDpr, dpr);
        gl.uniform1f(u.uT, tiempo);
        gl.uniform1f(u.uCorte, corteEn(q));
        gl.uniform4f(u.uGrua, Math.cos(grua), Math.sin(grua), GRUA.x, GRUA.z);
        gl.depthMask(!i);
        if (i) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0);
        else gl.drawArrays(gl.TRIANGLES, 0, n);
      });
      gl.bindVertexArray(null);
    };

    const cuadro = (ahora) => {
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      if (!quieto) tiempo += dt;
      const meta = avance();
      q = quieto || Math.abs(meta - q) < 0.0002 ? meta : q + (meta - q) * (1 - Math.exp(-dt * 9));
      giro += (mira - giro) * (1 - Math.exp(-dt * 3));
      pintar();
      raf = requestAnimationFrame(cuadro);
    };

    const montar = () => {
      try {
        tinta = preparar(gl);
      } catch (err) {
        console.warn('[Obra]', err);
      }
    };

    medir();
    const ro = new ResizeObserver(() => {
      medir();
      pintar();
    });
    ro.observe(canvas);
    // El dibujo se arma cuando la seccion esta por llegar, no al abrir la web.
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (!e.isIntersecting) return;
      if (!tinta && !perdido) montar();
      antes = performance.now();
      raf = requestAnimationFrame(cuadro);
    }, { rootMargin: '60% 0px' });
    io.observe(canvas);

    const mover = (e) => {
      if (e.pointerType === 'mouse') mira = (e.clientX / window.innerWidth - 0.5) * -0.16;
    };
    if (!quieto) window.addEventListener('pointermove', mover, { passive: true });
    const alPerder = (e) => {
      e.preventDefault();
      perdido = true;
    };
    const alVolver = () => {
      perdido = false;
      montar();
      medir();
    };
    canvas.addEventListener('webglcontextlost', alPerder);
    canvas.addEventListener('webglcontextrestored', alVolver);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', mover);
      canvas.removeEventListener('webglcontextlost', alPerder);
      canvas.removeEventListener('webglcontextrestored', alVolver);
    };
  }, [avance, quieto]);

  return (
    <div aria-hidden="true" className={className}>
      <canvas ref={lienzo} className="block h-full w-full" />
    </div>
  );
}
