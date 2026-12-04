import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import SmartImage from './SmartImage';
import { PINES } from '../data/mapa';
import { projects, localizeProject } from '../data/projects';
import { useLang, UI } from '../context/LanguageContext';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';

/**
 * Mapa de relieve a pantalla completa, en escala de grises, sin recuadro y fijo.
 * No se arrastra, no gira y no hace zoom. Tiene dos vistas (`vista`):
 *
 * - medellin: el Valle de Aburra con el rio, para la primera pantalla. Viene de
 *   public/mapa/medellin.webp (R y G = altura en 16 bits, B = rio;
 *   scripts/mapa/generar-medellin.mjs); en PC se cambia por medellin-hd.webp. El
 *   lienzo es transparente: el relieve se apaga hacia el fondo de la pagina.
 * - mundo: la tierra entera, de public/mapa/relieve.webp (R = altura, G = mascara
 *   de tierra; scripts/mapa/generar-mapa.mjs). En PC, tras la entrada, se cambia
 *   por relieve-hd.webp (doble resolucion).
 *
 * La malla da el volumen; la costa y el sombreado se calculan por pixel desde la
 * textura.
 *
 * Puntos: rojos, con tamano fijo en pantalla; en el mapa grande son pinchitos 3D
 * (aguja y cabeza con la luz de la escena). La foto del proyecto esta oculta:
 * aparece al pasar el mouse por el punto (o con el primer toque en pantallas
 * tactiles) y abre su pagina al hacer clic.
 *
 * Rendimiento: la vista `principal` se arma y compila antes de la intro
 * (`contraluz:mapa-listo`); la otra espera a que la intro termine. La sombra se
 * calcula una sola vez. Luego solo dibuja con algo cambiando, baja la resolucion
 * si los cuadros tardan y todo se libera al desmontar.
 *
 * El paso de una vista a la otra al bajar lo hace la portada (Portada.jsx), que
 * recibe con `alSede` donde queda la sede en pantalla.
 */

const VOID = 0x0a0a0a;
const ROJO = 0xd9102b;
const POLAR = 0.55; // inclinacion fija de la camara
// Tamanos de los puntos, en pixeles de pantalla.
const PUNTO_PX = 3.5;
// Pinchito 3D del mapa grande: aguja clavada y cabeza roja, en pixeles.
const AGUJA_PX = 13;
const CABEZA_PX = 5;
const CABEZA_Y = AGUJA_PX + CABEZA_PX * 0.35; // la cabeza se monta sobre la aguja
const SUBE_PX = 3; // lo que sube con el mouse encima
const ALCANCE_PX = 14; // distancia a la que el mouse ya toca un punto
const ALCANCE_TOQUE_PX = 24;
// Calidad adaptativa: si los cuadros pasan de CUADRO_MS, baja la resolucion.
const CUADRO_MS = 28;
const CALIDAD_MIN = 0.75;

// Exageracion vertical del valle: con la altura real las montanas se verian planas.
const EXAGERA_VALLE = 3;
const METROS_GRADO = 111000;

// Encuadre: unidades (grados) visibles a lo ancho y donde cae el centro (lon, lat)
// en la pantalla. En PC el valle va a la izquierda del logo; en pantallas angostas
// (menos de 1024 px, como el `lg` del logo) el logo va arriba y el mapa abajo.
const VISTAS = {
  medellin: {
    fuente: '/mapa/medellin',
    hd: '/mapa/medellin-hd.webp',
    alto16: true, // altura en R (byte alto) + G (byte bajo): relieve sin escalones
    costa: false,
    base: 0,
    relieve: (meta) => (EXAGERA_VALLE * (meta.maxM - meta.minM)) / METROS_GRADO,
    tono: 0.62, // el valle llena la pantalla: mas oscuro, para que no encandile
    sol: [-1.1, 1.5, -0.85],
    sombra: [0.8, 0.8, 5],
    encuadre: (angosta) =>
      angosta
        ? { ancho: 0.62, cx: 0.5, cy: 0.62, centro: [-75.51, 6.27] }
        : { ancho: 0.95, cx: 0.73, cy: 0.52, centro: [-75.53, 6.26] },
  },
  mundo: {
    fuente: '/mapa/relieve',
    hd: '/mapa/relieve-hd.webp',
    costa: true,
    base: 0.35,
    relieve: () => 9,
    tono: 1,
    sol: [-180, 240, -135],
    sombra: [240, 160, 700],
    encuadre: (angosta) => ({ ancho: angosta ? 380 : 430, cx: 0.5, cy: 0.5, centro: [0, 11] }),
  },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

async function cargarRelieve(fuente) {
  const [meta, img] = await Promise.all([
    fetch(`${fuente}.json`).then((r) => r.json()),
    new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = `${fuente}.webp`;
    }),
  ]);
  const c = document.createElement('canvas');
  c.width = meta.ancho;
  c.height = meta.alto;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return { meta, lienzo: c, data: g.getImageData(0, 0, meta.ancho, meta.alto).data };
}

export default function MapaRelieve({ vista: nombreVista = 'mundo', principal = false, alSede }) {
  const vista = VISTAS[nombreVista];
  const stage = useRef(null);
  const fotos = useRef({});
  const api = useRef({});
  const [listo, setListo] = useState(false);
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const coarse = useCoarse();
  const { lang } = useLang();
  const t = UI[lang];

  // Textos de los puntos en el idioma actual (el efecto 3D no se rehace).
  const info = (id) => {
    if (id === 'sede') return { nombre: t.mapaSede, lugar: t.mapaSedeLugar, href: '/#contacto', img: null };
    const p = localizeProject(projects.find((x) => x.id === id), lang);
    return { nombre: p.name, lugar: p.location, href: `/proyecto/${id}`, img: p.cover };
  };
  const infoRef = useRef(info);
  infoRef.current = info;
  const navRef = useRef(navigate);
  navRef.current = navigate;
  const alSedeRef = useRef(alSede);
  alSedeRef.current = alSede;
  const pinesVista = PINES.filter((p) => p.vistas.includes(nombreVista));

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let vivo = true;
    let raf = 0;
    let visible = true;
    const cuerpos = [];

    /* ---------- escena ---------- */
    const costa = vista.costa;
    // El valle va sobre un lienzo transparente: se apaga hacia el fondo de la pagina.
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !costa, powerPreference: 'high-performance' });
    // PC modesto: arranca con menos pixeles, sombra menor y sin textura HD.
    const modesto = !coarse && (navigator.hardwareConcurrency || 8) <= 4;
    const calidadBase = Math.min(window.devicePixelRatio, modesto ? 1 : 1.5);
    let calidad = calidadBase;
    renderer.setPixelRatio(calidad);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.className = 'block h-full w-full outline-none';
    el.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    if (costa) {
      scene.background = new THREE.Color(VOID);
      scene.fog = new THREE.Fog(VOID, 600, 1800);
    }

    const camera = new THREE.PerspectiveCamera(30, 1, 1, 5000);
    const [sx, sy, sz] = vista.sombra;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x202020, 0.45));
    const sol = new THREE.DirectionalLight(0xffffff, 2.1);
    sol.position.set(...vista.sol);
    sol.castShadow = true;
    const sombraPx = coarse || modesto ? 2048 : 4096;
    sol.shadow.mapSize.set(sombraPx, sombraPx);
    Object.assign(sol.shadow.camera, { left: -sx, right: sx, top: sy, bottom: -sy, near: sz / 700, far: sz });
    sol.shadow.bias = -0.0004;
    sol.shadow.normalBias = (0.04 * sx) / 240;
    scene.add(sol);
    const relleno = new THREE.DirectionalLight(0xffffff, 0.3);
    relleno.position.set(1, 0.67, 1);
    scene.add(relleno);

    // Piso que recibe la sombra de los continentes sobre el mar.
    if (costa) {
      const pisoGeo = new THREE.PlaneGeometry(6000, 6000);
      const pisoMat = new THREE.ShadowMaterial({ opacity: 0.55 });
      const piso = new THREE.Mesh(pisoGeo, pisoMat);
      piso.rotation.x = -Math.PI / 2;
      piso.position.y = -0.02;
      piso.receiveShadow = true;
      scene.add(piso);
      cuerpos.push(pisoGeo, pisoMat);
    }

    /* ---------- terreno ---------- */
    let terreno = null;
    let Y = null;
    let marco = null;
    const pines = [];

    const uRelieve = { value: null };
    const uTexel = { value: new THREE.Vector2() };
    function usarTextura(tex, ancho, alto) {
      uRelieve.value?.dispose();
      tex.anisotropy = 4;
      uRelieve.value = tex;
      // Con 8 bits, salto de 2 texeles para evitar bandas; con 16 bits basta 1.
      const salto = vista.alto16 ? 1 : 2;
      uTexel.value.set(salto / ancho, salto / alto);
      cuerpos.push(tex);
    }

    let BASE = 0;
    let RELIEF = 1;
    function construir({ meta, data, lienzo }) {
      BASE = vista.base;
      RELIEF = vista.relieve(meta);
      const paso = coarse ? 6 : 4; // malla mas liviana en movil
      const W = Math.floor((meta.ancho - 1) / paso) + 1;
      const H = Math.floor((meta.alto - 1) / paso) + 1;
      const spanLon = meta.lon1 - meta.lon0;
      const spanLat = meta.lat1 - meta.lat0;
      const lonC = (meta.lon0 + meta.lon1) / 2;
      const latC = (meta.lat0 + meta.lat1) / 2;
      marco = {
        ...meta,
        W,
        H,
        spanLon,
        spanLat,
        toX: (lon) => lon - lonC,
        toZ: (lat) => -(lat - latC),
      };

      const N = W * H;
      Y = new Float32Array(N);
      const M = new Uint8Array(N); // tierra o junto a ella: ahi hay malla
      const pos = new Float32Array(N * 3);
      const col = new Float32Array(N * 3);
      for (let j = 0; j < H; j++) {
        const sj = Math.min(meta.alto - 1, j * paso);
        const lat = meta.lat1 - (sj / (meta.alto - 1)) * spanLat;
        for (let i = 0; i < W; i++) {
          const si = Math.min(meta.ancho - 1, i * paso);
          const lon = meta.lon0 + (si / (meta.ancho - 1)) * spanLon;
          const q = (sj * meta.ancho + si) * 4;
          const hn = data[q] / 255;
          // La tierra mas cercana en toda la celda: asi ni las islas chicas se pierden.
          // El valle es todo tierra.
          let m = costa ? 0 : 255;
          if (costa) {
            for (let dj = Math.max(0, sj - paso); dj <= Math.min(meta.alto - 1, sj + paso); dj += 2) {
              for (let di = Math.max(0, si - paso); di <= Math.min(meta.ancho - 1, si + paso); di += 2) {
                m = Math.max(m, data[(dj * meta.ancho + di) * 4 + 1]);
              }
            }
          }
          m /= 255;
          const k = j * W + i;
          const tt = m > 0.02 && lat > -62 ? smooth(0.25, 0.6, m) : 0; // sin Antartida: terminaria en un corte recto
          const y = (BASE + RELIEF * hn) * tt;
          pos[k * 3] = marco.toX(lon);
          pos[k * 3 + 1] = y;
          pos[k * 3 + 2] = marco.toZ(lat);
          Y[k] = y;
          M[k] = m > 0.02 && lat > -62 ? 1 : 0;
          const v = Math.pow((0.6 + 0.28 * hn) * (0.5 + 0.5 * tt) * vista.tono, 2.2);
          col[k * 3] = v;
          col[k * 3 + 1] = v;
          col[k * 3 + 2] = v;
        }
      }
      const idx = [];
      for (let j = 0; j < H - 1; j++) {
        for (let i = 0; i < W - 1; i++) {
          const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
          if (M[a] + M[b] + M[c] > 0) idx.push(a, c, b);
          if (M[b] + M[c] + M[d] > 0) idx.push(b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: 0.88,
        metalness: 0,
        alphaToCoverage: costa, // borde de la costa suavizado
      });
      usarTextura(new THREE.CanvasTexture(lienzo), meta.ancho, meta.alto);
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uRelieve = uRelieve;
        sh.uniforms.uTexel = uTexel;
        const num = (n) => n.toFixed(4);
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', 'varying vec2 vMapa;\n#include <common>')
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            vMapa = vec2(
              (position.x + ${num(lonC - meta.lon0)}) / ${num(spanLon)},
              (-position.z + ${num(latC - meta.lat0)}) / ${num(spanLat)}
            );`
          );
        sh.fragmentShader = sh.fragmentShader
          .replace(
            '#include <common>',
            `uniform sampler2D uRelieve;
            uniform vec2 uTexel;
            varying vec2 vMapa;
            float alturaRel(vec2 p) {
              vec4 t = texture2D(uRelieve, p);
              return ${vista.alto16 ? 't.r + t.g / 256.0' : 't.r'};
            }
            #include <common>`
          )
          // La costa sale de la mascara, no de los triangulos.
          .replace(
            '#include <alphamap_fragment>',
            costa
              ? `#include <alphamap_fragment>
            float mascara = texture2D(uRelieve, vMapa).g;
            float ancho = max(fwidth(mascara), 0.02);
            diffuseColor.a = smoothstep(0.5 - ancho, 0.5 + ancho, mascara);
            if (diffuseColor.a < 0.02) discard;`
              : '#include <alphamap_fragment>'
          )
          // El sombreado sale de la altura en la textura, no de las caras de la malla.
          .replace(
            '#include <normal_fragment_begin>',
            `#include <normal_fragment_begin>
            vec2 paso = max(fwidth(vMapa), uTexel);
            float hx = alturaRel(vMapa + vec2(paso.x, 0.0)) - alturaRel(vMapa - vec2(paso.x, 0.0));
            float hz = alturaRel(vMapa - vec2(0.0, paso.y)) - alturaRel(vMapa + vec2(0.0, paso.y));
            vec3 relieve = normalize(vec3(
              -${num(RELIEF)} * hx / (2.0 * paso.x * ${num(spanLon)}),
              1.0,
              -${num(RELIEF)} * hz / (2.0 * paso.y * ${num(spanLat)})
            ));
            normal = normalize((viewMatrix * vec4(relieve, 0.0)).xyz);`
          );
        // Valle: el rio en blanco y el relieve que se apaga hacia el borde
        // (alfa premultiplicado: el lienzo es transparente).
        if (!costa)
          sh.fragmentShader = sh.fragmentShader
            .replace(
              '#include <opaque_fragment>',
              `outgoingLight = mix(outgoingLight, vec3(0.92), texture2D(uRelieve, vMapa).b * 0.9);
              #include <opaque_fragment>`
            )
            .replace(
              '#include <dithering_fragment>',
              `#include <dithering_fragment>
              // Se apaga hacia el negro en el ultimo 18% de cada lado.
              vec2 lado = min(vMapa, 1.0 - vMapa);
              float borde = smoothstep(0.0, 0.18, lado.x) * smoothstep(0.0, 0.18, lado.y);
              gl_FragColor = vec4(gl_FragColor.rgb * borde, borde);`
            );
      };
      terreno = new THREE.Mesh(geo, mat);
      terreno.castShadow = true;
      terreno.receiveShadow = true;
      scene.add(terreno);
      cuerpos.push(geo, mat);
    }

    function alturaEn(lon, lat) {
      const fi = clamp(((lon - marco.lon0) / marco.spanLon) * (marco.W - 1), 0, marco.W - 2);
      const fj = clamp(((marco.lat1 - lat) / marco.spanLat) * (marco.H - 1), 0, marco.H - 2);
      const i = Math.floor(fi), j = Math.floor(fj);
      const a = j * marco.W + i;
      const fx = fi - i, fy = fj - j;
      return (Y[a] * (1 - fx) + Y[a + 1] * fx) * (1 - fy) + (Y[a + marco.W] * (1 - fx) + Y[a + marco.W + 1] * fx) * fy;
    }

    /* ---------- puntos ---------- */
    // Geometrias de radio 1: cada grupo se escala a "1 unidad = 1 pixel".
    const puntoGeo = new THREE.SphereGeometry(1, 20, 14);
    const anilloGeo = new THREE.RingGeometry(1, 1.3, 40);
    anilloGeo.rotateX(-Math.PI / 2);
    // Color plano y sin prueba de profundidad: el relieve nunca los tapa.
    const puntoMat = new THREE.MeshBasicMaterial({ color: ROJO, toneMapped: false, depthTest: false, fog: false });
    cuerpos.push(puntoGeo, anilloGeo, puntoMat);

    // Mapa grande: pinchito 3D con luz de la escena. El valle sigue con puntos.
    const pinchito = nombreVista === 'mundo';
    const sinProfundidad = { depthTest: false, depthWrite: false, fog: false };
    const agujaGeo = new THREE.CylinderGeometry(0.5, 0.22, AGUJA_PX, 10);
    agujaGeo.translate(0, AGUJA_PX / 2, 0);
    const cabezaGeo = new THREE.SphereGeometry(CABEZA_PX, 28, 18);
    const baseGeo = new THREE.CircleGeometry(2.4, 24);
    baseGeo.rotateX(-Math.PI / 2);
    const agujaMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d4, metalness: 0.7, roughness: 0.3, ...sinProfundidad });
    const cabezaMat = new THREE.MeshStandardMaterial({
      color: ROJO,
      roughness: 0.28,
      metalness: 0.05,
      emissive: ROJO,
      emissiveIntensity: 0.22, // que no se apague del lado sin sol
      ...sinProfundidad,
    });
    // Sombrita donde entra la aguja: lo "clava" en el relieve.
    const baseMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, ...sinProfundidad });
    cuerpos.push(agujaGeo, cabezaGeo, baseGeo, agujaMat, cabezaMat, baseMat);

    function crearPines() {
      pinesVista.forEach((p) => {
        const g = new THREE.Group();
        g.position.set(marco.toX(p.lon), alturaEn(p.lon, p.lat), marco.toZ(p.lat));
        g.renderOrder = 2;
        let punto;
        let cuerpo = null;
        if (pinchito) {
          const base = new THREE.Mesh(baseGeo, baseMat);
          base.renderOrder = 2;
          cuerpo = new THREE.Group();
          const aguja = new THREE.Mesh(agujaGeo, agujaMat);
          aguja.renderOrder = 3;
          const cabeza = new THREE.Mesh(cabezaGeo, cabezaMat);
          cabeza.position.y = CABEZA_Y;
          cabeza.renderOrder = 4; // encima de la aguja
          cuerpo.add(aguja, cabeza);
          punto = base;
          g.add(cuerpo);
        } else {
          punto = new THREE.Mesh(puntoGeo, puntoMat);
          punto.scale.setScalar(PUNTO_PX);
          punto.renderOrder = 2;
        }
        const anilloMat = new THREE.MeshBasicMaterial({
          color: ROJO,
          toneMapped: false,
          transparent: true,
          opacity: 0,
          depthTest: false,
          depthWrite: false,
          fog: false,
          side: THREE.DoubleSide,
        });
        const anillo = new THREE.Mesh(anilloGeo, anilloMat);
        anillo.renderOrder = 2;
        g.add(punto, anillo);
        g.visible = false;
        scene.add(g);
        cuerpos.push(anilloMat);
        pines.push({ p, g, punto, cuerpo, anilloMat, anillo, a: 0, sx: 0, sy: 0, hx: 0, hy: 0 });
      });
    }

    /* ---------- camara ---------- */
    const v = new THREE.Vector3();
    const tanVf = () => Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    let anchoEl = 1;
    let altoEl = 1;
    function colocarCamara() {
      if (!marco) return;
      const { ancho, cx, cy, centro } = vista.encuadre(anchoEl < 1024);
      camera.setViewOffset(anchoEl, altoEl, anchoEl * (0.5 - cx), altoEl * (0.5 - cy), anchoEl, altoEl);
      const d = ancho / 2 / (tanVf() * camera.aspect);
      camera.near = d / 100;
      camera.far = d * 10;
      camera.updateProjectionMatrix();
      const destino = new THREE.Vector3(marco.toX(centro[0]), 0, marco.toZ(centro[1]));
      camera.position.copy(destino).add(new THREE.Vector3().setFromSphericalCoords(d, POLAR, 0));
      camera.lookAt(destino);
      camera.updateMatrixWorld();
      if (scene.fog) {
        scene.fog.near = d * 2;
        scene.fog.far = d * 6;
      }
    }

    /* ---------- puntero ---------- */
    let sobre = null; // punto cuya foto se muestra
    const resaltar = (id) => {
      if (id === sobre) return;
      sobre = id;
      el.style.cursor = id ? 'pointer' : '';
      despertar();
    };
    api.current = { resaltar };
    let abajo = null;
    // El punto mas cercano al puntero, por distancia en pantalla.
    const pinEn = (e) => {
      const r = el.getBoundingClientRect();
      let mejor = coarse ? ALCANCE_TOQUE_PX : ALCANCE_PX;
      let id = null;
      pines.forEach((pin) => {
        // El pinchito se toca por la cabeza; el punto, por su centro.
        const dist = Math.hypot(pin.hx - (e.clientX - r.left), pin.hy - (e.clientY - r.top));
        if (dist < mejor) {
          mejor = dist;
          id = pin.p.id;
        }
      });
      return id;
    };
    const onMove = (e) => {
      if (!coarse && t0) resaltar(pinEn(e));
    };
    const onLeave = () => {
      if (!coarse) resaltar(null);
    };
    const onDown = (e) => {
      abajo = [e.clientX, e.clientY];
    };
    const onUp = (e) => {
      if (!abajo) return;
      const movio = Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]);
      abajo = null;
      if (movio > 6 || !t0) return;
      const id = pinEn(e);
      // En tactil no hay mouse: el toque muestra la foto y la foto abre el proyecto.
      if (coarse) resaltar(id);
      else if (id) navRef.current(infoRef.current(id).href);
    };
    const cv = renderer.domElement;
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerleave', onLeave);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointerup', onUp);

    /* ---------- tamano ---------- */
    const medir = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      anchoEl = w;
      altoEl = h;
      pines.forEach((pin) => (pin.fotoAncho = 0));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      colocarCamara();
      despertar();
    };
    const ro = new ResizeObserver(medir);

    /* ---------- bucle ---------- */
    // Solo dibuja mientras algo cambia: la entrada, el tamano o un punto con foco.
    let t0 = 0;
    let quieto = 0;
    let ultimo = 0;
    let ventana = 0; // tiempo y cuadros en movimiento, para la calidad adaptativa
    let cuadros = 0;
    let hd = null; // textura HD lista, a la espera de un momento quieto
    function cuadro(now) {
      raf = 0;
      if (!vivo) return;
      let mueve = false;
      const ms = ultimo ? now - ultimo : 0;
      const dt = Math.min(0.05, ms ? ms / 1000 : 1 / 60);
      ultimo = now;

      let pulso = false;
      pines.forEach((pin, i) => {
        // Tamano fijo en pantalla: 1 unidad del grupo = 1 pixel a esta distancia.
        pin.g.scale.setScalar((2 * camera.position.distanceTo(pin.g.position) * tanVf()) / altoEl);
        const on = pin.p.id === sobre ? 1 : 0;
        pin.a += (on - pin.a) * (1 - Math.exp(-dt * 9));
        if (Math.abs(on - pin.a) > 0.002) mueve = true;
        if (pin.cuerpo) {
          // Con el mouse encima, el pinchito sube un poco y crece.
          pin.cuerpo.position.y = pin.a * SUBE_PX;
          pin.cuerpo.scale.setScalar(1 + pin.a * 0.15);
        } else pin.punto.scale.setScalar(PUNTO_PX * (1 + pin.a * 0.45));
        // Pulso solo en el punto con foco.
        if (pin.a > 0.01 && !reduced) {
          const ph = (now / 1400 + i * 0.13) % 1;
          pin.anillo.scale.setScalar(PUNTO_PX * (1 + ph * 3));
          pin.anilloMat.opacity = pin.a * (1 - ph) * 0.85;
          pulso = true;
        } else pin.anilloMat.opacity = 0;

        v.copy(pin.g.position).project(camera);
        const px = (v.x * 0.5 + 0.5) * anchoEl;
        const py = (-v.y * 0.5 + 0.5) * altoEl;
        if (pin.p.id === 'sede' && (px !== pin.sx || py !== pin.sy)) alSedeRef.current?.(px, py);
        pin.sx = px;
        pin.sy = py;
        // Donde queda la cabeza del pinchito en pantalla (en el punto, su centro).
        let arriba = 12;
        if (pin.cuerpo) {
          const s = pin.g.scale.x;
          const alto = pin.cuerpo.position.y + CABEZA_Y * pin.cuerpo.scale.x;
          v.copy(pin.g.position);
          v.y += alto * s;
          v.project(camera);
          pin.hx = (v.x * 0.5 + 0.5) * anchoEl;
          pin.hy = (-v.y * 0.5 + 0.5) * altoEl;
          arriba = CABEZA_PX * pin.cuerpo.scale.x + 8;
        } else {
          pin.hx = px;
          pin.hy = py;
        }

        // Foto: oculta, salvo la del punto con foco. Encima de el y sin salirse.
        const foto = fotos.current[pin.p.id];
        if (!foto) return;
        if (!pin.fotoAncho) pin.fotoAncho = foto.offsetWidth;
        const x = clamp(pin.hx, pin.fotoAncho / 2 + 8, anchoEl - pin.fotoAncho / 2 - 8);
        foto.style.transform = `translate(${x}px, ${pin.hy - arriba}px) translate(-50%, -100%)`;
        foto.style.opacity = on ? '1' : '0';
        // Con mouse no estorba: taparia los puntos vecinos, y el clic va en el punto.
        foto.style.pointerEvents = on && coarse ? 'auto' : 'none';
      });

      renderer.render(scene, camera);
      quieto = mueve || pulso ? 0 : quieto + 1;

      // Si moverlo cuesta demasiado, menos pixeles: mejor fluido que nitido.
      if (mueve && ms) {
        ventana += ms;
        cuadros += 1;
        if (cuadros === 24) {
          if (ventana / cuadros > CUADRO_MS && calidad > CALIDAD_MIN) {
            calidad = Math.max(CALIDAD_MIN, calidad * 0.8);
            renderer.setPixelRatio(calidad);
          }
          ventana = 0;
          cuadros = 0;
        }
      } else {
        ventana = 0;
        cuadros = 0;
      }
      // Subir la textura HD traba un instante: solo con el mapa quieto.
      if (hd && quieto > 20) {
        usarTextura(hd, hd.image.width, hd.image.height);
        renderer.initTexture(hd);
        hd = null;
        quieto = 0;
      }
      // Unos cuadros mas y se duerme.
      if (visible && quieto < 30 && !raf) raf = requestAnimationFrame(cuadro);
    }
    function despertar() {
      quieto = 0;
      if (!t0 || !vivo || !visible || raf) return; // antes de la entrada no se dibuja
      ultimo = 0;
      raf = requestAnimationFrame(cuadro);
    }

    // Fuera de pantalla o pestana oculta: no se dibuja.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && !document.hidden;
      if (visible) despertar();
    });
    io.observe(el);
    const onVis = () => {
      visible = !document.hidden;
      if (visible) despertar();
    };
    document.addEventListener('visibilitychange', onVis);

    /* ---------- arranque ---------- */
    medir();
    ro.observe(el);

    // Lo pesado, de una vez y a oscuras: compilar y calcular la sombra del relieve
    // completo. Asi ni la intro ni la entrada se traban.
    function preparar() {
      colocarCamara();
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      pines.forEach((pin) => (pin.g.visible = true));
      renderer.render(scene, camera);
      pines.forEach((pin) => (pin.g.visible = false));
      renderer.setClearColor(VOID, costa ? 1 : 0);
      renderer.clear();
    }

    const entrar = () => {
      if (!vivo || !terreno) return;
      t0 = performance.now();
      pines.forEach((pin) => (pin.g.visible = true));
      despertar();
      if (vista.hd && !coarse && !modesto) esperaHd = setTimeout(cargarHd, 4000);
    };
    let esperaHd;
    function cargarHd() {
      new THREE.TextureLoader().load(
        vista.hd,
        (tex) => {
          if (!vivo || calidad < calidadBase) return tex.dispose(); // ya va justo: sin HD
          hd = tex;
          cuerpos.push(tex);
          despertar();
        },
        undefined,
        () => {} // sin la HD el mapa sigue con la normal
      );
    }
    let esperaArmar;
    const despues = () => (esperaArmar = setTimeout(armar, 1800));
    let armar = () => {};
    cargarRelieve(vista.fuente)
      .then((r) => {
        if (!vivo) return;
        armar = () => {
          if (!vivo) return;
          construir(r);
          crearPines();
          preparar();
          setListo(true);
          if (principal) {
            window.__mapaListo = true;
            window.dispatchEvent(new Event('contraluz:mapa-listo'));
          }
          // Espera a que termine la intro del logo para la entrada.
          if (window.__introFin) entrar();
          else window.addEventListener('contraluz:intro-fin', entrar, { once: true });
        };
        // La vista de abajo se arma despues, cuando el logo ya se acomodo.
        if (!principal) {
          if (window.__introFin) armar();
          else window.addEventListener('contraluz:intro-fin', despues, { once: true });
        }
        // Con red lenta la intro ya arranco: armar ahora la trabaria.
        else if (window.__introEnCurso) window.addEventListener('contraluz:intro-fin', armar, { once: true });
        else armar();
      })
      .catch((e) => console.error('Mapa de relieve:', e));

    return () => {
      vivo = false;
      clearTimeout(esperaHd);
      clearTimeout(esperaArmar);
      window.removeEventListener('contraluz:intro-fin', despues);
      window.removeEventListener('contraluz:intro-fin', armar);
      cancelAnimationFrame(raf);
      window.removeEventListener('contraluz:intro-fin', entrar);
      document.removeEventListener('visibilitychange', onVis);
      io.disconnect();
      ro.disconnect();
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerleave', onLeave);
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointerup', onUp);
      cuerpos.forEach((c) => c.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      cv.remove();
    };
  }, [coarse, reduced, nombreVista, principal]);

  return (
    <div ref={stage} className="relative h-full w-full overflow-hidden" aria-label={t.mapaLabel} role="group">
      {/* Arriba, para que el menu se lea sobre el relieve. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-24 bg-gradient-to-b from-void/85 to-transparent"
      />

      {principal && (
        <span
          className={`label pointer-events-none absolute inset-0 z-[2] grid place-items-center transition-opacity duration-700 ${
            listo ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {t.mapaCargando}
        </span>
      )}

      {/* Fotos: ocultas hasta tocar su punto (o enfocarlas con el teclado); el clic
          abre el proyecto. */}
      {pinesVista.map((p) => {
        const d = info(p.id);
        return (
          <a
            key={p.id}
            ref={(n) => (fotos.current[p.id] = n)}
            href={d.href}
            aria-label={d.lugar ? `${d.nombre}, ${d.lugar}` : d.nombre}
            onClick={(e) => {
              e.preventDefault();
              navigate(d.href);
            }}
            onFocus={() => api.current.resaltar?.(p.id)}
            onBlur={() => api.current.resaltar?.(null)}
            className="pointer-events-none absolute left-0 top-0 z-[3] block h-24 w-32 overflow-hidden border border-white/40 bg-void opacity-0 transition-opacity duration-200 will-change-transform md:h-[7.5rem] md:w-40"
            data-cursor="hover"
          >
            {d.img ? (
              <SmartImage base={d.img} alt="" sizes="320px" className="h-full w-full object-cover" />
            ) : (
              <img src="/logo/contraluz-compacto.png" alt="" className="h-full w-full object-contain p-4" />
            )}
            <span className="absolute inset-x-0 bottom-0 bg-void/80 px-2 py-1 leading-tight">
              <span className="block truncate text-[11px] text-bone">{d.nombre}</span>
              {d.lugar && <span className="block truncate text-[9px] uppercase tracking-wide2 text-bone/70">{d.lugar}</span>}
            </span>
          </a>
        );
      })}
    </div>
  );
}
