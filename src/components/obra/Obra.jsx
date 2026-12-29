import { useEffect, useRef } from 'react';
import { seguirDedo } from '../../utils/dedo';
import { corteEn, DIBUJO, ELEVA, GRUA, gruaEn, poseObra, solEn, vistaEn } from './casaL';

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

// Lo que ve el sol, en metros alrededor del origen; `uSx` y `uSy` son sus ejes.
const SOL = `
uniform vec3 uSol; uniform vec3 uSx; uniform vec3 uSy;
vec3 desdeSol(vec3 q){ return vec3(dot(q, uSx), dot(q, uSy), -dot(q, uSol))/27.0; }`;

// El mapa de sombras: la profundidad de las caras vistas desde el sol.
const SOMBRA_V = `#version 300 es
in vec3 p; in vec3 n; in vec4 t; in vec3 e;
${CAMARA}${SOL}
out float vZ; flat out float vClase;
void main(){
  vec3 q = p; q.y += cae(vec3(t.z, t.x, t.y));
  vZ = p.z; vClase = e.z;
  gl_Position = uQ > t.x && t.w < 1.5 ? vec4(desdeSol(q), 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const SOMBRA_F = `#version 300 es
precision highp float;
in float vZ; flat in float vClase;
uniform float uCorte;
void main(){ if (vClase > 0.5 && vClase < 1.5 && vZ > uCorte) discard; }`;

const CARA_V = `#version 300 es
in vec3 p; in vec3 n; in vec4 t; in vec3 e; // t: t0, t1, caida, tipo; e: tono o luz, degradado, clase
${CAMARA}${SOL}
out vec3 vP; out float vA; flat out vec3 vN; flat out float vTipo; flat out float vE; out float vV; out float vZ; flat out float vClase;
void main(){
  vec3 q = p; q.y += cae(vec3(t.z, t.x, t.y));
  if (e.z > 4.5) q = mece(q);
  vA = clamp((uQ - t.x)/(t.y - t.x)*5.0, 0.0, 1.0);
  // Un poco afuera de la cara, para que no se haga sombra a si misma.
  vP = desdeSol(q + n*0.07 + uSol*0.05)*0.5 + 0.5;
  vN = n; vTipo = t.w; vE = e.x; vV = e.y; vZ = p.z; vClase = e.z;
  gl_Position = uQ > t.x ? lugar(px(q), hondo(q)) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const CARA_F = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP; in float vA; flat in vec3 vN; flat in float vTipo; flat in float vE; in float vV; in float vZ; flat in float vClase;
uniform float uQ; uniform float uCorte; uniform vec3 uSol; uniform sampler2DShadow uSombra; uniform float uPaso;
out vec4 color;
// 1 al sol, 0 en sombra, con el borde suave.
float asoma(){
  float s = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(uSombra, vP + vec3(float(i), float(j), 0.0)*uPaso*1.4);
  return s/9.0;
}
void main(){
  if (vClase > 0.5 && vClase < 1.5 && vZ > uCorte) discard; // la cubierta abierta
  if (vTipo > 1.5) { // la luz que cae en el piso
    float a = 1.35 * vE * vV * vV * smoothstep(0.93, 0.985, uQ);
    color = vec4(a);
    return;
  }
  float vidrio = step(0.5, vTipo);
  // El vidrio es oscuro de dia y al final se enciende, mas claro hacia el techo.
  float luz = smoothstep(vE, vE + 0.025, uQ);
  float v = mix(vE, mix(0.05, 0.6 + 0.36*vV, luz), vidrio);
  // El sol: lo que mira hacia el se aclara, y baja cuando la casa se enciende.
  if (vClase > 4.5) v *= 0.35 + 2.0*vV*vV; // las copas, claras arriba
  else if (vTipo < 0.5) {
    float sol = max(dot(vN, uSol), 0.0) * asoma() * mix(1.0, 0.55, smoothstep(0.9, 0.98, uQ));
    // Mas claro hacia el fondo, de donde viene la luz.
    v = v*(0.3 + 3.3*sol*(0.72 + 0.6*exp(-(vZ + 18.0)/14.0)));
  }
  color = vec4(vec3(v)*vA, vA);
}`;

// Cada trazo es una cinta que siempre mira a la pantalla, con el mismo grosor.
const TRAZO_V = `#version 300 es
in vec3 p; in vec3 d; in vec2 u; in vec4 t; in vec3 c; in vec2 s; // u: lado y avance; t: t0, t1, grosor, claridad; c: caida; s: salida y clase
${CAMARA}
uniform float uDpr; uniform vec4 uGrua; // cos y sen del giro, x y z del mastil
vec2 gira(vec2 v){ return vec2(uGrua.x*v.x - uGrua.y*v.y, uGrua.y*v.x + uGrua.x*v.y); }
out float vZ; flat out float vClase;
out float vLejos; out float vLado; out float vS; flat out vec3 vT; out float vG;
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
  // Lo de adelante manda: las lineas se apagan hacia el fondo.
  vLejos = smoothstep(-0.12, 0.3, hondo(q));
  vZ = p.z; vClase = s.y;
  gl_Position = uQ > t.x && uQ < s.x + 0.015 ? lugar(a + n*u.x*ancho, hondo(q) - 0.0035) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const TRAZO_F = `#version 300 es
precision highp float;
in float vLejos; in float vLado; in float vS; flat in vec3 vT; in float vG;
in float vZ; flat in float vClase;
uniform float uDpr; uniform float uCorte;
out vec4 color;
void main(){
  if (vS > vT.x) discard;
  float a = clamp((vG - abs(vLado))*uDpr + 0.5, 0.0, 1.0);
  a *= vT.y * mix(1.0, 0.5, vLejos);
  if (vZ > uCorte) {
    if (vClase > 0.5 && vClase < 1.5) discard;
    if (vClase > 2.5 && vClase < 3.5) a *= 0.38;
  }
  color = vec4(vec3(0.96)*a, a);
}`;

const CARAS = [['p', 3], ['n', 3], ['t', 4], ['e', 3]];
const TRAZOS = [['p', 3], ['d', 3], ['u', 2], ['t', 4], ['c', 3], ['s', 2]];

function enlazar(gl, vert, frag, campos) {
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
  const u = Object.fromEntries(
    ['uCam', 'uPose', 'uTam', 'uQ', 'uDpr', 'uCorte', 'uGrua', 'uT', 'uSol', 'uSx', 'uSy', 'uSombra', 'uPaso'].map((k) => [k, gl.getUniformLocation(pr, k)])
  );
  return { pr, u };
}

function programa(gl, vert, frag, campos, datos, indices) {
  const { pr, u } = enlazar(gl, vert, frag, campos);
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
  return { pr, vao, u, n: indices ? indices.length : datos.length / total };
}

// Textura de profundidad donde el sol pinta lo que alcanza a ver.
function mapaSombra(gl, lado) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, lado, lado);
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(([k, x]) => gl.texParameteri(gl.TEXTURE_2D, k, x));
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, lado, hecha: '' };
}

let dibujo; // la geometria se arma una sola vez
function preparar(gl) {
  dibujo ??= DIBUJO();
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    caras: programa(gl, CARA_V, CARA_F, CARAS, dibujo.caras),
    sombra: enlazar(gl, SOMBRA_V, SOMBRA_F, CARAS),
    mapa: mapaSombra(gl, window.innerWidth < 768 ? 1024 : 2048),
    visibles: dibujo.visibles,
    trazos: programa(gl, TRAZO_V, TRAZO_F, TRAZOS, dibujo.trazos, dibujo.indices),
  };
}

/**
 * Lienzo de Casa L. `avance` devuelve cuanto va dibujado (negativo mientras la
 * seccion llega, 1 terminado), `quieto` quita el giro y el suavizado. Solo dibuja
 * mientras esta cerca de la pantalla.
 */
export default function Obra({ avance, quieto = false, className = '', alGirar }) {
  const lienzo = useRef(null);
  const avisar = useRef(alGirar);
  avisar.current = alGirar;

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
    let agarre = null; // x del dedo que lo esta girando
    let peso = 3; // que tan rapido llega: al dedo responde mas pegado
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
      const [a, b, c] = solEn(q);
      const plano = Math.hypot(a, c);
      const sol = (u) => {
        gl.uniform3f(u.uSol, a, b, c);
        gl.uniform3f(u.uSx, -c / plano, 0, a / plano);
        gl.uniform3f(u.uSy, (-a * b) / plano, plano, (-c * b) / plano);
        gl.uniform1f(u.uQ, q);
        gl.uniform1f(u.uCorte, corteEn(q));
      };
      // La sombra solo cambia cuando la obra avanza.
      const { mapa, sombra } = tinta;
      if (mapa.hecha !== q.toFixed(4)) {
        mapa.hecha = q.toFixed(4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, mapa.fbo);
        gl.viewport(0, 0, mapa.lado, mapa.lado);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.useProgram(sombra.pr);
        gl.bindVertexArray(tinta.caras.vao);
        sol(sombra.u);
        gl.drawArrays(gl.TRIANGLES, 0, tinta.caras.n);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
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
        sol(u);
        gl.uniform1i(u.uSombra, 0);
        gl.uniform1f(u.uPaso, 1 / mapa.lado);
        gl.uniform1f(u.uDpr, dpr);
        gl.uniform1f(u.uT, tiempo);
        gl.uniform4f(u.uGrua, Math.cos(grua), Math.sin(grua), GRUA.x, GRUA.z);
        gl.depthMask(!i);
        if (i) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0);
        else gl.drawArrays(gl.TRIANGLES, 0, tinta.visibles);
      });
      gl.bindVertexArray(null);
    };

    const cuadro = (ahora) => {
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      if (!quieto) tiempo += dt;
      const meta = avance();
      q = quieto || Math.abs(meta - q) < 0.0002 ? meta : q + (meta - q) * (1 - Math.exp(-dt * 9));
      giro += (mira - giro) * (1 - Math.exp(-dt * peso));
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
    // En celular la casa se gira arrastrando de lado (la pantalla fija deja el
    // arrastre vertical para el scroll: touch-action pan-y).
    const sinDedo = quieto
      ? () => {}
      : seguirDedo((d, fase) => {
          if (fase === 'toca') {
            const c = canvas.getBoundingClientRect();
            agarre = d.y > c.top && d.y < c.bottom && c.top < h * 0.3 && c.bottom > h * 0.7 ? d.x : null;
          } else if (fase === 'suelta') agarre = null;
          else if (agarre !== null) {
            const dx = d.x - agarre;
            agarre = d.x;
            peso = 10;
            // Con tope: por detras la casa no esta dibujada.
            mira = Math.max(-0.3, Math.min(0.3, mira - (dx / w) * 1.3));
            if (Math.abs(mira) > 0.12) avisar.current?.();
          }
        });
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
      sinDedo();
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
