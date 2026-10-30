import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import SmartImage from './SmartImage';
import { PINES } from '../data/mapa';
import { projects, localizeProject } from '../data/projects';
import { useLang, UI } from '../context/LanguageContext';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';

/**
 * Mapa de relieve 3D a pantalla completa: el mundo entero en escala de grises,
 * sin recuadro, cargado a la derecha con un desplazamiento de la camara
 * (`setViewOffset`). No se cruza con el logo: la vista inicial lo deja libre y,
 * al acercar o girar, la franja del logo se oscurece y oculta las miniaturas.
 *
 * El relieve viene preparado en public/mapa/relieve.webp (R = altura,
 * G = mascara de tierra; scripts/mapa/generar-mapa.mjs). La malla da el volumen;
 * la costa y el sombreado se calculan por pixel desde esa textura, asi de cerca
 * no se ven los escalones de la malla. En PC, tras la entrada, se cambia por
 * relieve-hd.webp (doble resolucion).
 *
 * Pines: palito rojo con tamano fijo en pantalla (se escala con la distancia
 * a la camara, asi no crece al acercarse) y una miniatura del proyecto que se
 * amplia al pasar el mouse y abre su pagina al hacer clic.
 *
 * Entrada en tres tiempos, al terminar la intro del logo: el terreno sube,
 * los pines caen escalonados y la camara se acerca.
 *
 * Rendimiento: se arma y compila antes de la intro (`contraluz:mapa-listo`), con
 * la sombra calculada una sola vez. Luego solo dibuja en pantalla y con algo en
 * movimiento, baja la resolucion si los cuadros tardan y todo se libera al
 * desmontar. La malla solo da el volumen: el detalle sale de la textura.
 *
 * Scroll: la seccion de la portada es mas alta que la pantalla y el mapa se queda
 * fijo. Al bajar (`avance` de 0 a 1) pasa del encuadre junto al logo al mapa
 * completo centrado, y ahi se detiene un tramo.
 *
 * Rueda: en esas dos paradas y con el mouse sobre el mapa, acerca al pin mas
 * cercano e inclina la vista hasta un plano 3D; hacia arriba se aleja. Con el zoom
 * al maximo, seguir bajando mueve la pagina. Fuera del mapa (junto al logo, arriba
 * o abajo de el) la rueda siempre mueve la pagina. En pantallas tactiles el dedo
 * mueve la pagina: solo botones y toque en la miniatura.
 */

const VOID = 0x0a0a0a;
const ROJO = 0xd9102b;
const BASE = 0.35;
const RELIEF = 9;
// Tamanos de los pines, en pixeles de pantalla.
const CABEZA_PX = 3;
const PALO_PX = 0.6;
const ALTO_PX = 22;
// Acercamiento con la rueda.
const DIST_CERCA = 45; // distancia final de la camara, en grados del mapa
const POLAR_LEJOS = 0.62;
const POLAR_MAPA = 0.5; // el mapa completo, mas de frente
const POLAR_CERCA = 1.08; // mas inclinado: el plano 3D
const LAT_SUR = -62; // el terreno termina aqui, sin Antartida
const LAT_NORTE = 84;
const RUEDA = 0.0008; // avance de zoom por pixel de rueda
const RUEDA_MAX = 120; // tope por evento: una rueda de pasos no da saltos
const RESORTE = 5.5; // rapidez con que el zoom alcanza su meta
// Calidad adaptativa: si los cuadros pasan de CUADRO_MS, baja la resolucion.
const CUADRO_MS = 28;
const CALIDAD_MIN = 0.75;
const SOLTAR_MS = 700; // pausa al llegar al maximo antes de soltar la pagina

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
// Resorte sin rebote: cada paso de la rueda acelera y frena, sin tirones.
function amortiguar(actual, meta, vel, dt) {
  const x = RESORTE * dt;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const c = actual - meta;
  const tmp = (vel + RESORTE * c) * dt;
  return [meta + (c + tmp) * e, (vel - RESORTE * tmp) * e];
}

async function cargarRelieve() {
  const [meta, img] = await Promise.all([
    fetch('/mapa/relieve.json').then((r) => r.json()),
    new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = '/mapa/relieve.webp';
    }),
  ]);
  const c = document.createElement('canvas');
  c.width = meta.ancho;
  c.height = meta.alto;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return { meta, lienzo: c, data: g.getImageData(0, 0, meta.ancho, meta.alto).data };
}

export default function MapaRelieve() {
  const stage = useRef(null);
  const miniaturas = useRef({});
  const franja = useRef(null);
  const franjaMovil = useRef(null);
  const api = useRef({});
  const [listo, setListo] = useState(false);
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const coarse = useCoarse();
  const { lang } = useLang();
  const t = UI[lang];

  // Textos de los pines en el idioma actual (el efecto 3D no se rehace).
  const info = (id) => {
    if (id === 'sede') return { nombre: t.mapaSede, lugar: t.mapaSedeLugar, href: '/#contacto', img: null };
    const p = localizeProject(projects.find((x) => x.id === id), lang);
    return { nombre: p.name, lugar: p.location, href: `/proyecto/${id}`, img: p.cover };
  };
  const infoRef = useRef(info);
  infoRef.current = info;
  const navRef = useRef(navigate);
  navRef.current = navigate;

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let vivo = true;
    let raf = 0;
    let visible = true;
    const cuerpos = [];

    /* ---------- escena ---------- */
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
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
    scene.background = new THREE.Color(VOID);
    scene.fog = new THREE.Fog(VOID, 600, 1800);

    const camera = new THREE.PerspectiveCamera(30, 1, 1, 5000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = false; // la rueda la maneja onWheel
    controls.enablePan = false;
    controls.enabled = !coarse;
    controls.minDistance = DIST_CERCA * 0.9;
    controls.minPolarAngle = 0.1;
    controls.maxPolarAngle = 1.25;
    controls.screenSpacePanning = false;
    controls.rotateSpeed = 0.6;
    // OrbitControls pone touch-action: none; en tactil el mapa llena la pantalla
    // y debe dejar bajar la pagina.
    if (coarse) renderer.domElement.style.touchAction = 'pan-y';

    scene.add(new THREE.HemisphereLight(0xffffff, 0x202020, 0.45));
    const sol = new THREE.DirectionalLight(0xffffff, 2.1);
    sol.position.set(-180, 240, -135);
    sol.castShadow = true;
    const sombraPx = coarse || modesto ? 2048 : 4096;
    sol.shadow.mapSize.set(sombraPx, sombraPx);
    Object.assign(sol.shadow.camera, { left: -240, right: 240, top: 160, bottom: -160, near: 1, far: 700 });
    sol.shadow.bias = -0.0004;
    sol.shadow.normalBias = 0.04;
    scene.add(sol);
    const relleno = new THREE.DirectionalLight(0xffffff, 0.3);
    relleno.position.set(60, 40, 60);
    scene.add(relleno);

    const pisoGeo = new THREE.PlaneGeometry(6000, 6000);
    const pisoMat = new THREE.ShadowMaterial({ opacity: 0.55 });
    const piso = new THREE.Mesh(pisoGeo, pisoMat);
    piso.rotation.x = -Math.PI / 2;
    piso.position.y = -0.02;
    piso.receiveShadow = true;
    scene.add(piso);
    cuerpos.push(pisoGeo, pisoMat);

    /* ---------- terreno ---------- */
    let terreno = null;
    let Y = null;
    let marco = null;
    const pines = [];
    const hits = [];

    const uRelieve = { value: null };
    const uTexel = { value: new THREE.Vector2() };
    function usarTextura(tex, ancho, alto) {
      uRelieve.value?.dispose();
      tex.anisotropy = 4;
      uRelieve.value = tex;
      uTexel.value.set(2 / ancho, 2 / alto); // salto de 2 texeles: evita bandas del 8 bits
      cuerpos.push(tex);
    }

    function construir({ meta, data, lienzo }) {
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
          let m = 0;
          for (let dj = Math.max(0, sj - paso); dj <= Math.min(meta.alto - 1, sj + paso); dj += 2) {
            for (let di = Math.max(0, si - paso); di <= Math.min(meta.ancho - 1, si + paso); di += 2) {
              m = Math.max(m, data[(dj * meta.ancho + di) * 4 + 1]);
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
          const v = Math.pow((0.6 + 0.28 * hn) * (0.5 + 0.5 * tt), 2.2);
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
        alphaToCoverage: true, // borde de la costa suavizado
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
          .replace('#include <common>', 'uniform sampler2D uRelieve;\nuniform vec2 uTexel;\nvarying vec2 vMapa;\n#include <common>')
          // La costa sale de la mascara, no de los triangulos.
          .replace(
            '#include <alphamap_fragment>',
            `#include <alphamap_fragment>
            float mascara = texture2D(uRelieve, vMapa).g;
            float ancho = max(fwidth(mascara), 0.02);
            diffuseColor.a = smoothstep(0.5 - ancho, 0.5 + ancho, mascara);
            if (diffuseColor.a < 0.02) discard;`
          )
          // El sombreado sale de la altura en la textura, no de las caras de la malla.
          .replace(
            '#include <normal_fragment_begin>',
            `#include <normal_fragment_begin>
            vec2 paso = max(fwidth(vMapa), uTexel);
            float hx = texture2D(uRelieve, vMapa + vec2(paso.x, 0.0)).r - texture2D(uRelieve, vMapa - vec2(paso.x, 0.0)).r;
            float hz = texture2D(uRelieve, vMapa - vec2(0.0, paso.y)).r - texture2D(uRelieve, vMapa + vec2(0.0, paso.y)).r;
            vec3 relieve = normalize(vec3(
              -${num(RELIEF)} * hx / (2.0 * paso.x * ${num(spanLon)}),
              1.0,
              -${num(RELIEF)} * hz / (2.0 * paso.y * ${num(spanLat)})
            ));
            normal = normalize((viewMatrix * vec4(relieve, 0.0)).xyz);`
          );
      };
      terreno = new THREE.Mesh(geo, mat);
      terreno.castShadow = true;
      terreno.receiveShadow = true;
      terreno.scale.y = 0.001;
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

    /* ---------- pines ---------- */
    // Geometrias de radio 1: cada grupo se escala a "1 unidad = 1 pixel".
    const cabezaGeo = new THREE.SphereGeometry(1, 20, 14);
    const paloGeo = new THREE.CylinderGeometry(1, 1, 1, 8);
    paloGeo.translate(0, 0.5, 0);
    const anilloGeo = new THREE.RingGeometry(1, 1.3, 40);
    anilloGeo.rotateX(-Math.PI / 2);
    const hitGeo = new THREE.SphereGeometry(9, 8, 6);
    const paloMat = new THREE.MeshStandardMaterial({ color: ROJO, roughness: 0.4, emissive: ROJO, emissiveIntensity: 0.25 });
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    cuerpos.push(cabezaGeo, paloGeo, anilloGeo, hitGeo, paloMat, hitMat);

    function crearPines() {
      PINES.forEach((p) => {
        const h = p.alto ?? ALTO_PX;
        const g = new THREE.Group();
        g.position.set(marco.toX(p.lon), alturaEn(p.lon, p.lat), marco.toZ(p.lat));
        const palo = new THREE.Mesh(paloGeo, paloMat);
        palo.scale.set(PALO_PX, h, PALO_PX);
        const mat = new THREE.MeshStandardMaterial({
          color: ROJO,
          roughness: 0.35,
          metalness: 0.15,
          emissive: ROJO,
          emissiveIntensity: 0.12,
        });
        const cabeza = new THREE.Mesh(cabezaGeo, mat);
        cabeza.position.y = h;
        cabeza.scale.setScalar(CABEZA_PX);
        const anilloMat = new THREE.MeshBasicMaterial({
          color: ROJO,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const anillo = new THREE.Mesh(anilloGeo, anilloMat);
        anillo.position.y = 0.2;
        const hit = new THREE.Mesh(hitGeo, hitMat);
        hit.position.y = h;
        hit.userData.id = p.id;
        g.add(palo, cabeza, anillo, hit);
        g.visible = false;
        scene.add(g);
        hits.push(hit);
        cuerpos.push(mat, anilloMat);
        pines.push({ p, g, cabeza, mat, anilloMat, anillo, baseY: g.position.y, a: 0 });
      });
    }

    /* ---------- camara ---------- */
    const v = new THREE.Vector3();
    let vuelo = null;
    let tocado = false; // el usuario ya movio el mapa: no recentrar al redimensionar
    const volar = (tt, tp, dur = 1400) => {
      vuelo = { t0: performance.now(), dur, ft: controls.target.clone(), fp: camera.position.clone(), tt, tp };
      despertar();
    };
    controls.addEventListener('start', () => {
      vuelo = null;
      tocado = true;
    });
    // Avance del scroll: 0 junto al logo, 1 el mapa completo centrado.
    const recorrido = el.closest('[data-recorrido]');
    let avance = 0;
    let avanceMeta = 0;
    let aparcado = true; // en una de las dos paradas: ahi la rueda hace zoom
    const leerAvance = () => {
      const r = recorrido.getBoundingClientRect();
      const alto = el.clientHeight || 1;
      avanceMeta = clamp(-r.top / alto, 0, 1);
      aparcado = r.top > -2 || (avanceMeta >= 1 && r.bottom >= alto - 2);
    };
    // Unidades del mundo visibles a lo ancho de la pantalla, y donde cae el
    // centro del encuadre: a la derecha en PC, abajo del logo en vertical.
    const encuadre = () => {
      const ini = camera.aspect < 1 ? { ancho: 270, cx: 0.5, cy: 0.6 } : { ancho: 400, cx: 0.73, cy: 0.5 };
      const fin = { ancho: camera.aspect < 1 ? 380 : 430, cx: 0.5, cy: 0.5 };
      const k = smooth(0, 1, avance);
      return {
        ancho: ini.ancho + (fin.ancho - ini.ancho) * k,
        cx: ini.cx + (fin.cx - ini.cx) * k,
        cy: ini.cy + (fin.cy - ini.cy) * k,
      };
    };
    function vistaInicial() {
      const vf = THREE.MathUtils.degToRad(camera.fov);
      const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
      const d = encuadre().ancho / 2 / Math.tan(hf / 2);
      const k = smooth(0, 1, avance);
      // De entre Medellin y Hong Kong al centro de la tierra firme.
      const tt = new THREE.Vector3(19 * (1 - k), 0, -2 - 9 * k);
      return { t: tt, d, p: tt.clone().add(new THREE.Vector3().setFromSphericalCoords(d, polarEn(0), 0)) };
    }
    // Acercamiento: `nivel` (0 lejos, 1 cerca) es la meta y `nivelSuave` lo sigue.
    let nivel = 0;
    let nivelSuave = 0;
    let velNivel = 0;
    let foco = null; // pin al que se acerca
    let finT = 0;
    let puntero = null;
    const enfocar = () => {
      // Se elige al empezar a acercarse: despues el camino no cambia de pin.
      if (nivelSuave > 0.02 && foco) return;
      const r = el.getBoundingClientRect();
      const { cx, cy } = encuadre();
      const mx = puntero ? puntero[0] - r.left : r.width * cx;
      const my = puntero ? puntero[1] - r.top : r.height * cy;
      let mejor = Infinity;
      pines.forEach((pin) => {
        v.copy(pin.g.position).project(camera);
        const dist = Math.hypot((v.x * 0.5 + 0.5) * r.width - mx, (-v.y * 0.5 + 0.5) * r.height - my);
        if (dist < mejor) {
          mejor = dist;
          foco = pin;
        }
      });
    };
    const acercarA = (n) => {
      if (n > nivel) enfocar();
      nivel = clamp(n, 0, 1); // si hay un vuelo en curso, sigue al terminar: sin saltos
      tocado = nivel > 0;
      despertar();
    };
    const polarEn = (n, a = avance) => {
      const base = POLAR_LEJOS + (POLAR_MAPA - POLAR_LEJOS) * smooth(0, 1, a);
      return base + (POLAR_CERCA - base) * smooth(0.2, 1, n);
    };
    function aplicarNivel(antes, avanceAntes = avance, dt = 0) {
      const vista = vistaInicial();
      // Respeta el giro que el usuario le dio arrastrando; al bajar, se endereza.
      let extra = controls.getPolarAngle() - polarEn(antes, avanceAntes);
      let giro = controls.getAzimuthalAngle();
      if (avanceAntes !== avance) {
        const k = Math.exp(-dt * 8);
        extra *= k;
        giro *= k;
      }
      const dist = vista.d * Math.pow(DIST_CERCA / vista.d, nivelSuave);
      const k = (vista.d - dist) / (vista.d - DIST_CERCA);
      const polar = clamp(polarEn(nivelSuave) + extra, controls.minPolarAngle, controls.maxPolarAngle);
      controls.target.copy(vista.t);
      if (foco) controls.target.lerp(foco.g.position, k);
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSphericalCoords(dist, polar, giro));
    }
    api.current = {
      acercar: () => acercarA(nivel + 0.25),
      alejar: () => acercarA(nivel - 0.25),
      centrar: () => {
        tocado = false;
        nivel = 0;
        nivelSuave = 0;
        velNivel = 0;
        foco = null;
        const v = vistaInicial();
        volar(v.t, v.p);
      },
      resaltar: (id) => {
        sobre = id;
        despertar();
      },
    };

    /* ---------- puntero ---------- */
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let sobre = null;
    let abajo = null;
    const apuntar = (e) => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
    };
    const pinEn = (e) => {
      apuntar(e);
      const hit = ray.intersectObjects(hits, false)[0];
      return hit ? hit.object.userData.id : null;
    };
    const onMove = (e) => {
      puntero = [e.clientX, e.clientY];
      if (e.buttons || coarse) return;
      const id = pinEn(e);
      if (id !== sobre) {
        sobre = id;
        el.style.cursor = id ? 'pointer' : '';
        despertar();
      }
    };
    const onLeave = () => {
      sobre = null;
      el.style.cursor = '';
      despertar();
    };
    const onDown = (e) => {
      abajo = [e.clientX, e.clientY];
    };
    const onUp = (e) => {
      if (!abajo) return;
      const movio = Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]);
      abajo = null;
      if (movio > 6) return;
      const id = pinEn(e);
      if (id) navRef.current(infoRef.current(id).href);
    };
    // El mapa en pantalla: junto al logo, o arriba y abajo de la tierra, no cuenta.
    const enRango = (x, y) => {
      const r = el.getBoundingClientRect();
      if (x - r.left < topeLogo()) return false;
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      [-180, 180].forEach((lon) =>
        [LAT_SUR, LAT_NORTE].forEach((lat) => {
          v.set(marco.toX(lon), 0, marco.toZ(lat)).project(camera);
          const sx = (v.x * 0.5 + 0.5) * anchoEl;
          const sy = (-v.y * 0.5 + 0.5) * altoEl;
          x0 = Math.min(x0, sx);
          x1 = Math.max(x1, sx);
          y0 = Math.min(y0, sy);
          y1 = Math.max(y1, sy);
        })
      );
      return x - r.left > x0 && x - r.left < x1 && y - r.top > y0 && y - r.top < y1;
    };
    // La rueda acerca o aleja sobre el mapa, en las paradas. stopPropagation:
    // Lenis escucha en window y no debe mover la pagina a la vez.
    const onWheel = (e) => {
      if (coarse || !t0 || !aparcado || !enRango(e.clientX, e.clientY)) return;
      const dy = clamp(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, -RUEDA_MAX, RUEDA_MAX);
      if (!dy) return;
      if (dy < 0 && nivel <= 0) return;
      if (dy > 0 && nivel >= 1 && performance.now() - finT > SOLTAR_MS) return; // sigue la pagina
      e.preventDefault();
      e.stopPropagation();
      puntero = [e.clientX, e.clientY];
      const antes = nivel;
      acercarA(nivel + dy * RUEDA);
      if (nivel >= 1 && antes < 1) finT = performance.now();
    };
    const cv = renderer.domElement;
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerleave', onLeave);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointerup', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });

    /* ---------- tamano ---------- */
    let finLogo = 0; // borde derecho del logo; a la izquierda no va ninguna miniatura
    const topeLogo = () => (avance < 0.35 ? finLogo : 0); // al bajar, el logo ya se fue
    let anchoEl = 1;
    let altoEl = 1;
    const aplicarEncuadre = () => {
      const { cx, cy } = encuadre();
      camera.setViewOffset(anchoEl, altoEl, anchoEl * (0.5 - cx), altoEl * (0.5 - cy), anchoEl, altoEl);
      camera.updateProjectionMatrix();
    };
    const medir = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      anchoEl = w;
      altoEl = h;
      pines.forEach((pin) => (pin.etAncho = 0));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      leerAvance();
      avance = avanceMeta;
      aplicarEncuadre();
      const vista = vistaInicial();
      // La distancia mayor de las dos paradas: el mapa completo.
      controls.maxDistance = (430 / 2 / (tanVf() * camera.aspect)) * 1.05;
      // Con el contenedor del logo y su ancho: el logo mismo puede estar en
      // plena animacion de entrada. En vertical el logo va arriba, sin cruce.
      const logo = document.querySelector('[data-portada-logo]');
      finLogo =
        logo && camera.aspect >= 1
          ? logo.parentElement.getBoundingClientRect().left - el.getBoundingClientRect().left + logo.offsetWidth + 16
          : 0;
      if (terreno && t0 && !tocado && !vuelo) {
        camera.position.copy(vista.p);
        controls.target.copy(vista.t);
      }
      despertar();
    };
    const ro = new ResizeObserver(medir);

    /* ---------- bucle ---------- */
    // Solo dibuja mientras algo cambia: entrada, vuelo, inercia o un pin con foco.
    let t0 = 0;
    let quieto = 0;
    let ultimo = 0;
    let ventana = 0; // tiempo y cuadros en movimiento, para la calidad adaptativa
    let cuadros = 0;
    let hd = null; // textura HD lista, a la espera de un momento quieto
    const tanVf = () => Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    function cuadro(now) {
      raf = 0;
      if (!vivo) return;
      let mueve = false;
      const ms = ultimo ? now - ultimo : 0;
      const dt = Math.min(0.05, ms ? ms / 1000 : 1 / 60);
      ultimo = now;

      const avanceAntes = avance;
      if (avance !== avanceMeta) {
        avance = avanceMeta;
        aplicarEncuadre();
        mueve = true;
        if (vuelo) {
          const destino = vistaInicial();
          vuelo.tt = destino.t;
          vuelo.tp = destino.p;
        }
      }
      if (vuelo) {
        const k = Math.min(1, (now - vuelo.t0) / vuelo.dur);
        const e = ease(k);
        controls.target.lerpVectors(vuelo.ft, vuelo.tt, e);
        camera.position.lerpVectors(vuelo.fp, vuelo.tp, e);
        if (k >= 1) vuelo = null;
        mueve = true;
      }
      if (!vuelo && (Math.abs(nivel - nivelSuave) > 0.0005 || Math.abs(velNivel) > 0.001)) {
        const antes = nivelSuave;
        if (reduced) nivelSuave = nivel;
        else [nivelSuave, velNivel] = amortiguar(nivelSuave, nivel, velNivel, dt);
        aplicarNivel(antes, avanceAntes, dt);
        mueve = true;
      } else if (!vuelo && nivelSuave !== nivel) {
        const antes = nivelSuave;
        nivelSuave = nivel;
        velNivel = 0;
        aplicarNivel(antes, avanceAntes, dt);
      } else if (!vuelo && avanceAntes !== avance) {
        aplicarNivel(nivelSuave, avanceAntes, dt);
      }
      const antes = camera.position.clone();
      controls.update();
      if (antes.distanceToSquared(camera.position) > 1e-6) mueve = true;
      controls.target.x = clamp(controls.target.x, -180, 180);
      controls.target.z = clamp(controls.target.z, -85, 85);

      if (terreno && t0) {
        const k = reduced ? 1 : clamp((now - t0) / 2200, 0, 1);
        terreno.scale.y = 0.001 + (1 - Math.pow(1 - k, 3)) * 0.999;
        if (k < 1) mueve = true;
      }

      const lejos = camera.position.distanceTo(controls.target);
      scene.fog.near = lejos * 2;
      scene.fog.far = lejos * 6;

      // Vista inicial: el mapa no llega al logo. Al acercar o girar, si: se oscurece.
      if (franja.current) {
        franja.current.style.opacity =
          avance < 0.35 && (nivelSuave > 0.02 || Math.abs(controls.getAzimuthalAngle()) > 0.03) ? '1' : '0';
      }
      if (franjaMovil.current) franjaMovil.current.style.opacity = String(1 - smooth(0, 0.5, avance));

      let pulso = false;
      const altoPx = altoEl;
      pines.forEach((pin, i) => {
        if (!t0) return;
        const k = reduced ? 1 : clamp((now - (t0 + 1500 + i * 120)) / 700, 0, 1);
        if (k > 0) pin.g.visible = true;
        const caida = 1 - Math.pow(1 - k, 3);
        pin.g.position.y = pin.baseY + (1 - caida) * 60;
        if (k < 1) mueve = true;
        // Tamano fijo en pantalla: 1 unidad del grupo = 1 pixel a esta distancia.
        pin.g.scale.setScalar((2 * camera.position.distanceTo(pin.g.position) * tanVf()) / altoPx);
        const on = pin.p.id === sobre ? 1 : 0;
        pin.a += (on - pin.a) * (1 - Math.exp(-dt * 9));
        if (Math.abs(on - pin.a) > 0.002) mueve = true;
        pin.cabeza.scale.setScalar(CABEZA_PX * (1 + pin.a * 0.45));
        pin.mat.emissiveIntensity = 0.12 + pin.a * 0.9;
        // Pulso solo en el pin con foco.
        if (pin.a > 0.01 && k >= 1 && !reduced) {
          const ph = (now / 1400 + i * 0.13) % 1;
          pin.anillo.scale.setScalar(CABEZA_PX * (1 + ph * 3));
          pin.anilloMat.opacity = pin.a * (1 - ph) * 0.85;
          pulso = true;
        } else pin.anilloMat.opacity = 0;

        // Miniatura: sobre la cabeza, o a un lado si los pines estan muy juntos.
        const et = miniaturas.current[pin.p.id];
        if (!et) return;
        pin.cabeza.getWorldPosition(v);
        v.project(camera);
        const lado = pin.p.lado === 'izq' ? -1 : pin.p.lado === 'der' ? 1 : 0;
        if (!pin.etAncho) pin.etAncho = et.offsetWidth;
        // En vertical el mapa completo es angosto: miniaturas menores para no taparlo.
        const escala = camera.aspect < 1 ? 1 - 0.25 * smooth(0, 1, avance) : 1;
        const x = (v.x * 0.5 + 0.5) * anchoEl + (lado * pin.etAncho * escala) / 2;
        const y = (-v.y * 0.5 + 0.5) * altoEl - 6;
        et.style.transformOrigin = '50% 100%';
        et.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%) scale(${escala})`;
        const libre = k >= 1 && v.z < 1 && x + pin.etAncho / 2 > topeLogo();
        et.style.opacity = libre ? '1' : '0';
        et.style.pointerEvents = libre ? 'auto' : 'none';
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
      // Unos cuadros mas para que la inercia termine; luego se duerme.
      // (`controls.update()` dispara 'change' -> despertar: puede que ya haya
      // un cuadro pedido, y pedir otro duplicaria el bucle.)
      if (visible && quieto < 30 && !raf) raf = requestAnimationFrame(cuadro);
    }
    function despertar() {
      quieto = 0;
      if (!t0 || !vivo || !visible || raf) return; // antes de la entrada no se dibuja
      ultimo = 0;
      raf = requestAnimationFrame(cuadro);
    }
    controls.addEventListener('change', despertar);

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

    // Al salir de una parada el zoom vuelve solo: el recorrido es con el mapa lejos.
    const onScroll = () => {
      leerAvance();
      if (!aparcado && nivel > 0) acercarA(0);
      despertar();
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    /* ---------- arranque ---------- */
    medir();
    ro.observe(el);
    const inicial = vistaInicial();
    camera.position.copy(inicial.p).add(new THREE.Vector3(0, inicial.d * 0.3, inicial.d * 0.15));
    controls.target.copy(inicial.t);

    // Lo pesado, de una vez y a oscuras: compilar y calcular la sombra del relieve
    // completo. Asi ni la intro ni la entrada se traban.
    function preparar() {
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      terreno.scale.y = 1;
      pines.forEach((pin) => (pin.g.visible = true));
      renderer.render(scene, camera);
      pines.forEach((pin) => (pin.g.visible = false));
      terreno.scale.y = 0.001;
      renderer.setClearColor(VOID);
      renderer.clear();
    }

    const entrar = () => {
      if (!vivo || !terreno) return;
      const vista = vistaInicial();
      t0 = performance.now();
      if (reduced) {
        camera.position.copy(vista.p);
        controls.target.copy(vista.t);
      } else volar(vista.t, vista.p, 2600);
      despertar();
      if (!coarse && !modesto) esperaHd = setTimeout(cargarHd, 4000);
    };
    let esperaHd;
    function cargarHd() {
      new THREE.TextureLoader().load(
        '/mapa/relieve-hd.webp',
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
    cargarRelieve()
      .then((r) => {
        if (!vivo) return;
        const armar = () => {
          if (!vivo) return;
          construir(r);
          crearPines();
          preparar();
          setListo(true);
          window.__mapaListo = true;
          window.dispatchEvent(new Event('contraluz:mapa-listo'));
          // Espera a que termine la intro del logo para la entrada.
          if (window.__introFin) entrar();
          else window.addEventListener('contraluz:intro-fin', entrar, { once: true });
        };
        // Con red lenta la intro ya arranco: armar ahora la trabaria.
        if (window.__introEnCurso) window.addEventListener('contraluz:intro-fin', armar, { once: true });
        else armar();
      })
      .catch((e) => console.error('Mapa de relieve:', e));

    return () => {
      vivo = false;
      clearTimeout(esperaHd);
      cancelAnimationFrame(raf);
      window.removeEventListener('contraluz:intro-fin', entrar);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('scroll', onScroll);
      io.disconnect();
      ro.disconnect();
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerleave', onLeave);
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointerup', onUp);
      el.removeEventListener('wheel', onWheel);
      controls.dispose();
      cuerpos.forEach((c) => c.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      cv.remove();
    };
  }, [coarse, reduced]);

  return (
    <div ref={stage} className="relative h-full w-full overflow-hidden" aria-label={t.mapaLabel} role="group">
      {/* El mapa no pasa por el logo: franja negra hasta su borde y fundido suave. */}
      <div
        ref={franja}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-[1] hidden w-[60%] bg-gradient-to-r from-void via-void via-75% to-transparent opacity-0 transition-opacity duration-500 lg:block"
      />
      <div
        ref={franjaMovil}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-[45%] bg-gradient-to-b from-void via-void via-60% to-transparent lg:hidden"
      />

      {/* Y arriba, para que el menu se lea sobre el relieve de cerca. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-24 bg-gradient-to-b from-void/85 to-transparent"
      />

      <span
        className={`label pointer-events-none absolute inset-0 z-[2] grid place-items-center transition-opacity duration-700 ${
          listo ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {t.mapaCargando}
      </span>

      {/* Miniaturas: se amplian al pasar el mouse; el clic abre el proyecto. */}
      {PINES.map((p) => {
        const d = info(p.id);
        const origen = p.lado === 'izq' ? 'origin-bottom-right' : p.lado === 'der' ? 'origin-bottom-left' : 'origin-bottom';
        const nota = p.lado === 'izq' ? 'right-0' : p.lado === 'der' ? 'left-0' : 'left-1/2 -translate-x-1/2';
        return (
          <a
            key={p.id}
            ref={(n) => (miniaturas.current[p.id] = n)}
            href={d.href}
            aria-label={d.lugar ? `${d.nombre}, ${d.lugar}` : d.nombre}
            onClick={(e) => {
              e.preventDefault();
              navigate(d.href);
            }}
            onMouseEnter={() => api.current.resaltar?.(p.id)}
            onMouseLeave={() => api.current.resaltar?.(null)}
            className="group absolute left-0 top-0 z-[3] block opacity-0 transition-opacity duration-300 will-change-transform hover:z-[6] focus-visible:z-[6]"
            data-cursor="hover"
          >
            <span
              className={`block h-8 w-11 overflow-hidden border border-white/30 bg-void transition-transform duration-300 ease-cine group-hover:scale-[2.3] group-hover:border-white/70 group-focus-visible:scale-[2.3] md:h-12 md:w-16 ${origen}`}
            >
              {d.img ? (
                <SmartImage
                  base={d.img}
                  alt=""
                  sizes="160px"
                  className="h-full w-full object-cover grayscale transition-[filter] duration-300 group-hover:grayscale-0"
                />
              ) : (
                <img src="/logo/contraluz-compacto.png" alt="" className="h-full w-full object-contain p-1" />
              )}
            </span>
            {/* Nombre y lugar, solo con la miniatura ampliada */}
            <span
              className={`pointer-events-none absolute top-full mt-1 whitespace-nowrap bg-void/85 px-2 py-1 leading-tight opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 ${nota}`}
            >
              <span className="block text-[11px] text-bone">{d.nombre}</span>
              {d.lugar && <span className="block text-[9px] uppercase tracking-wide2 text-bone/70">{d.lugar}</span>}
            </span>
          </a>
        );
      })}

      {/* Zoom, como en la referencia del mapa */}
      <div className="absolute bottom-6 right-[4.5rem] z-[5] flex gap-1.5 md:right-10 lg:right-16">
        {[
          ['+', t.mapaAcercar, () => api.current.acercar?.()],
          ['−', t.mapaAlejar, () => api.current.alejar?.()],
        ].map(([s, label, fn]) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            onClick={fn}
            className="h-9 w-9 border border-white/15 bg-void/70 text-lg font-light text-bone transition-colors hover:border-white/40"
            data-cursor="hover"
          >
            {s}
          </button>
        ))}
        <button
          type="button"
          onClick={() => api.current.centrar?.()}
          className="label h-9 border border-white/15 bg-void/70 px-3 text-bone transition-colors hover:border-white/40"
          data-cursor="hover"
        >
          {t.mapaCentrar}
        </button>
      </div>
    </div>
  );
}
