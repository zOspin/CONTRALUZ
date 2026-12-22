import { useEffect, useRef } from 'react';
import { PIEZAS, OPACAS, DATOS, FOSO, colocar, poseObra } from './escena';

// Una sola caja repetida para todas las piezas. El borde de cada cara se dibuja
// en el shader, con el mismo grosor en pantalla para todas, y la profundidad
// tapa lo que queda detras.
const VERT = `#version 300 es
in vec3 p; in vec3 n;
in vec3 iC; in vec3 iS; in vec4 iD;
uniform vec4 uCam; // cos y sen del giro, cos y sen de la altura
uniform vec3 uPose; uniform vec2 uTam;
out vec2 vUv; flat out vec2 vCara; flat out vec3 vN; flat out vec4 vD;
void main(){
  float c = cos(iD.x), s = sin(iD.x);
  vec3 q = p * iS;
  q = vec3(c*q.x + s*q.z, q.y, -s*q.x + c*q.z) + iC;
  vec3 m = vec3(c*n.x + s*n.z, n.y, -s*n.x + c*n.z);
  float prof = uCam.y*m.x + uCam.x*m.z;
  bool deFrente = prof*uCam.z + m.y*uCam.w > 0.0;
  float xr = uCam.x*q.x - uCam.y*q.z;
  float zr = uCam.y*q.x + uCam.x*q.z;
  vec2 px = uPose.xy + vec2(xr, -(q.y*uCam.z - zr*uCam.w)) * uPose.z;
  gl_Position = deFrente && iD.y > 0.004
    ? vec4(px.x/uTam.x*2.0-1.0, 1.0-px.y/uTam.y*2.0, -(zr*uCam.z + q.y*uCam.w)/60.0, 1.0)
    : vec4(2.0, 2.0, 2.0, 1.0);
  vec3 a = abs(n);
  vCara = a.x > 0.5 ? iS.zy : a.y > 0.5 ? iS.xz : iS.xy;
  vUv = (a.x > 0.5 ? p.zy : a.y > 0.5 ? p.xz : p.xy) * vCara + vCara*0.5;
  vN = vec3(uCam.x*m.x - uCam.y*m.z, m.y, prof);
  vD = iD;
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; flat in vec2 vCara; flat in vec3 vN; flat in vec4 vD;
uniform float uDpr;
uniform vec4 uFoso; // esquinas del hueco en planta (x0, z0, x1, z1)
uniform float uAbierto;
out vec4 color;
float linea(float d, float g){ return 1.0 - smoothstep(g - 0.6, g + 0.6, d); }
void main(){
  vec2 px = max(fwidth(vUv), vec2(1e-5));
  vec2 d = min(vUv, vCara - vUv) / px;
  vec2 lado = vCara / px;
  float g = 1.05 * uDpr;
  float borde = linea(min(d.x, d.y), g);
  // Una cara de pocos pixeles seria toda borde: se apaga.
  float fina = smoothstep(0.0, 7.0*uDpr, min(lado.x, lado.y));
  float tipo = vD.z, luz = vD.w, alfa = vD.y;
  // La luz viene de atras y de arriba: el frente queda en sombra.
  float cara = 0.05 + 0.10*max(vN.y, 0.0) + 0.055*max(vN.x, 0.0);
  float v = cara, a = 1.0;
  if (tipo < 0.5) {
    v = mix(cara, 0.86, borde * mix(0.4, 1.0, fina) * mix(1.0, 0.62, luz));
  } else if (tipo < 1.5) {
    // Arriba, el hueco de la excavacion: se recorta y se marca su borde.
    if (vN.y > 0.5 && uAbierto > 0.5) {
      vec2 m = vUv - vCara*0.5;
      vec2 fuera = max(uFoso.xy - m, m - uFoso.zw);
      float e = max(fuera.x, fuera.y);
      if (e < 0.0) discard;
      borde = max(borde, linea(length(max(fuera, 0.0) / px), g));
    }
    vec2 r = abs(fract(vUv) - 0.5);
    float malla = linea(min((0.5 - r.x)/px.x, (0.5 - r.y)/px.y), 0.5*uDpr);
    v = max(mix(0.045, 0.7, borde), vN.y > 0.5 ? malla*0.15 : 0.0);
  } else if (tipo < 2.5) {
    // Cerchas: marco y diagonales; el resto es aire.
    float corto = min(vCara.x, vCara.y);
    vec2 u = vUv / corto;
    float largo = vCara.x > vCara.y ? u.x : u.y, ancho = vCara.x > vCara.y ? u.y : u.x;
    float z = abs(abs(fract(largo*0.5)*2.0 - 1.0) - ancho) / 1.4142 * corto / max(px.x, px.y);
    a = max(borde, linea(z, 0.7*uDpr)*0.75);
    if (a < 0.05) discard;
    v = 0.8;
  } else if (tipo < 3.5) {
    // Vidrio: casi aire de dia; encendido, mas claro hacia el techo.
    float brillo = luz * (0.62 + 0.36*smoothstep(0.0, vCara.y, vUv.y));
    v = max(mix(0.16, 0.95, luz), borde*0.75);
    v = mix(v, brillo, luz*(1.0 - borde));
    if (luz > 0.0) v = mix(v, 0.12, borde*luz);
    a = max(mix(0.22, 0.94, luz), borde*0.8);
  } else {
    v = 0.93 * luz;
    a = luz > 0.9 ? 1.0 : 0.9;
  }
  a *= alfa;
  color = vec4(vec3(v)*a, a);
}`;

// Las seis caras: dos triangulos cada una, con su normal.
function cubo() {
  const datos = [];
  [0, 1, 2].forEach((eje) =>
    [-1, 1].forEach((lado) => {
      const [a, b] = [0, 1, 2].filter((e) => e !== eje);
      [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(([u, v]) => {
        const p = [0, 0, 0];
        const n = [0, 0, 0];
        p[eje] = lado / 2;
        p[a] = u / 2;
        p[b] = v / 2;
        n[eje] = lado;
        datos.push(...p, ...n);
      });
    })
  );
  return new Float32Array(datos);
}

function preparar(gl) {
  const pr = gl.createProgram();
  [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([tipo, codigo]) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    gl.attachShader(pr, s);
  });
  ['p', 'n', 'iC', 'iS', 'iD'].forEach((nombre, i) => gl.bindAttribLocation(pr, i, nombre));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'link');
  gl.useProgram(pr);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, cubo(), gl.STATIC_DRAW);
  [0, 1].forEach((i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
  });
  const piezas = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, piezas);
  gl.bufferData(gl.ARRAY_BUFFER, PIEZAS.length * DATOS * 4, gl.DYNAMIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return Object.fromEntries(['uCam', 'uPose', 'uTam', 'uDpr', 'uFoso', 'uAbierto'].map((k) => [k, gl.getUniformLocation(pr, k)]));
}

/**
 * Lienzo del edificio. `avance` devuelve cuanto va construido (0..1) y
 * `quieto` quita el giro y el suavizado (movimiento reducido). Solo dibuja
 * cuando algo cambia.
 */
export default function Obra({ avance, quieto = false, className = '' }) {
  const lienzo = useRef(null);

  useEffect(() => {
    const canvas = lienzo.current;
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return; // queda el eclipse con los textos
    let u;
    try {
      u = preparar(gl);
    } catch (err) {
      console.warn('[Obra]', err);
      return;
    }
    const datos = new Float32Array(PIEZAS.length * DATOS);
    let w = 1;
    let h = 1;
    let dpr = 1;
    let q = avance();
    let mira = 0; // giro que pide el cursor
    let giro = 0;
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

    // Las piezas se dibujan en dos tandas (opacas y vidrios), desde `i`.
    const tanda = (i, n) => {
      const paso = DATOS * 4;
      [[2, 3, 0], [3, 3, 12], [4, 4, 24]].forEach(([lugar, tam, desde]) => {
        gl.enableVertexAttribArray(lugar);
        gl.vertexAttribPointer(lugar, tam, gl.FLOAT, false, paso, i * paso + desde);
        gl.vertexAttribDivisor(lugar, 1);
      });
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n);
    };

    const pintar = () => {
      const clave = `${q.toFixed(4)}|${giro.toFixed(4)}`;
      if (perdido || clave === pintado) return;
      pintado = clave;
      gl.depthMask(true);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (q <= 0) return;
      colocar(q, datos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, datos);
      const vista = (quieto ? 0.7 : 0.5 + q * 0.38) + giro;
      const pose = poseObra(w, h);
      gl.uniform4f(u.uCam, Math.cos(vista), Math.sin(vista), Math.cos(0.4), Math.sin(0.4));
      gl.uniform3f(u.uPose, pose.x, pose.y, pose.k);
      gl.uniform2f(u.uTam, w, h);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform4f(u.uFoso, FOSO.x0, FOSO.z0, FOSO.x1, FOSO.z1);
      gl.uniform1f(u.uAbierto, q > FOSO.abre ? 1 : 0);
      tanda(0, OPACAS);
      gl.depthMask(false);
      tanda(OPACAS, PIEZAS.length - OPACAS);
    };

    const cuadro = (ahora) => {
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      const meta = avance();
      q = quieto || Math.abs(meta - q) < 0.0002 ? meta : q + (meta - q) * (1 - Math.exp(-dt * 9));
      giro += (mira - giro) * (1 - Math.exp(-dt * 3));
      pintar();
      raf = requestAnimationFrame(cuadro);
    };

    medir();
    const ro = new ResizeObserver(() => {
      medir();
      pintar();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) {
        antes = performance.now();
        raf = requestAnimationFrame(cuadro);
      }
    });
    io.observe(canvas);

    const mover = (e) => {
      if (e.pointerType === 'mouse') mira = (e.clientX / window.innerWidth - 0.5) * -0.22;
    };
    if (!quieto) window.addEventListener('pointermove', mover, { passive: true });
    const alPerder = (e) => {
      e.preventDefault();
      perdido = true;
    };
    const alVolver = () => {
      u = preparar(gl);
      perdido = false;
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

  return <canvas ref={lienzo} aria-hidden="true" className={`block ${className}`} />;
}
