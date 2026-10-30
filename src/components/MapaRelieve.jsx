import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PINES } from '../data/mapa';
import { projects, localizeProject } from '../data/projects';
import { useLang, UI } from '../context/LanguageContext';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';

/**
 * Mapa de relieve 3D de la portada: mundo en escala de grises con pines
 * cobre en los proyectos y la sede.
 *
 * El relieve viene preparado en public/mapa/relieve.png (R = altura,
 * G = mascara de tierra; scripts/mapa/generar-mapa.mjs).
 *
 * Entrada en tres tiempos, al terminar la intro del logo: el terreno sube,
 * los pines caen escalonados y la camara se acerca.
 *
 * Rendimiento: solo dibuja en pantalla y con la pestana visible, la sombra se
 * calcula una vez al terminar la entrada, la malla es mas liviana en movil y
 * todo se libera al desmontar.
 *
 * Scroll: la rueda sigue moviendo la pagina; el zoom es con Ctrl + rueda o
 * con los botones. En pantallas tactiles no se gira (chocaria con el scroll):
 * un toque en un pin muestra su ficha.
 */

const VOID = 0x0a0a0a;
const COBRE = 0xd9a15b;
const BASE = 0.35;
const RELIEF = 9;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

async function cargarRelieve() {
  const [meta, img] = await Promise.all([
    fetch('/mapa/relieve.json').then((r) => r.json()),
    new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = '/mapa/relieve.png';
    }),
  ]);
  const c = document.createElement('canvas');
  c.width = meta.ancho;
  c.height = meta.alto;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return { meta, data: g.getImageData(0, 0, meta.ancho, meta.alto).data };
}

export default function MapaRelieve() {
  const stage = useRef(null);
  const tip = useRef(null);
  const api = useRef({});
  const [listo, setListo] = useState(false);
  const [ficha, setFicha] = useState(null);
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const coarse = useCoarse();
  const { lang } = useLang();
  const t = UI[lang];

  // Textos de los pines en el idioma actual (el efecto 3D no se rehace).
  const info = (id) => {
    if (id === 'sede') return { nombre: t.mapaSede, lugar: t.mapaSedeLugar, href: null };
    const p = localizeProject(projects.find((x) => x.id === id), lang);
    return { nombre: p.name, lugar: p.location, href: `/proyecto/${id}` };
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.className = 'block h-full w-full outline-none';
    const fundido = 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 80%, transparent 100%)';
    renderer.domElement.style.maskImage = fundido;
    renderer.domElement.style.webkitMaskImage = fundido;
    if (coarse) renderer.domElement.style.touchAction = 'pan-y';
    el.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(VOID);
    scene.fog = new THREE.Fog(VOID, 420, 900);

    const camera = new THREE.PerspectiveCamera(30, 1, 1, 1600);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enableZoom = false; // la rueda es de la pagina; ver onWheel
    controls.enabled = !coarse;
    controls.minDistance = 30;
    controls.maxDistance = 560;
    controls.minPolarAngle = 0.1;
    controls.maxPolarAngle = 1.25;
    controls.screenSpacePanning = false;
    controls.rotateSpeed = 0.6;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x202020, 0.45));
    const sol = new THREE.DirectionalLight(0xffffff, 2.1);
    sol.position.set(-60, 80, -45);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -115, right: 115, top: 60, bottom: -60, near: 1, far: 260 });
    sol.shadow.bias = -0.0004;
    sol.shadow.normalBias = 0.04;
    scene.add(sol);
    const relleno = new THREE.DirectionalLight(0xffffff, 0.3);
    relleno.position.set(60, 40, 60);
    scene.add(relleno);

    const pisoGeo = new THREE.PlaneGeometry(1600, 1600);
    const pisoMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 1 });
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

    function construir({ meta, data }) {
      const paso = coarse ? 3 : 2; // malla mas liviana en movil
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
      const T = new Float32Array(N);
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
          const m = data[q + 1] / 255;
          const k = j * W + i;
          const tt = m > 0.02 ? smooth(0.25, 0.6, m) : 0;
          const y = (BASE + RELIEF * hn) * tt;
          pos[k * 3] = marco.toX(lon);
          pos[k * 3 + 1] = y;
          pos[k * 3 + 2] = marco.toZ(lat);
          Y[k] = y;
          T[k] = tt;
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
          if (T[a] + T[b] + T[c] > 0) idx.push(a, c, b);
          if (T[b] + T[c] + T[d] > 0) idx.push(b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0 });
      terreno = new THREE.Mesh(geo, mat);
      terreno.castShadow = true;
      terreno.receiveShadow = true;
      terreno.scale.y = 0.001;
      scene.add(terreno);
      cuerpos.push(geo, mat);
    }

    function alturaEn(lon, lat) {
      const i = Math.round(((lon - marco.lon0) / marco.spanLon) * (marco.W - 1));
      const j = Math.round(((marco.lat1 - lat) / marco.spanLat) * (marco.H - 1));
      let m = 0;
      for (let dj = -2; dj <= 2; dj++)
        for (let di = -2; di <= 2; di++) {
          const k = clamp(j + dj, 0, marco.H - 1) * marco.W + clamp(i + di, 0, marco.W - 1);
          m = Math.max(m, Y[k]);
        }
      return m;
    }

    /* ---------- pines ---------- */
    const cabezaGeo = new THREE.SphereGeometry(1.7, 28, 18);
    const paloGeo = new THREE.CylinderGeometry(0.2, 0.2, 1, 8);
    paloGeo.translate(0, 0.5, 0);
    const anilloGeo = new THREE.RingGeometry(1.8, 2.4, 48);
    anilloGeo.rotateX(-Math.PI / 2);
    const hitGeo = new THREE.SphereGeometry(4.2, 8, 6);
    const paloMat = new THREE.MeshStandardMaterial({ color: 0xcfcfcf, roughness: 0.3, metalness: 0.6 });
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    cuerpos.push(cabezaGeo, paloGeo, anilloGeo, hitGeo, paloMat, hitMat);

    function crearPines() {
      PINES.forEach((p) => {
        const sede = p.tipo === 'sede';
        const h = sede ? 15 : 11;
        const g = new THREE.Group();
        g.position.set(marco.toX(p.lon), alturaEn(p.lon, p.lat), marco.toZ(p.lat));
        const palo = new THREE.Mesh(paloGeo, paloMat);
        palo.scale.y = h;
        palo.castShadow = true;
        const mat = new THREE.MeshStandardMaterial({
          color: COBRE,
          roughness: 0.35,
          metalness: 0.15,
          emissive: COBRE,
          emissiveIntensity: 0.12,
        });
        const cabeza = new THREE.Mesh(cabezaGeo, mat);
        cabeza.position.y = h;
        cabeza.scale.setScalar(sede ? 1.25 : 1);
        cabeza.castShadow = true;
        const anilloMat = new THREE.MeshBasicMaterial({
          color: COBRE,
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
        pines.push({ p, g, cabeza, mat, anilloMat, anillo, sede, baseY: g.position.y, a: 0 });
      });
    }

    /* ---------- camara ---------- */
    let vuelo = null;
    const volar = (tt, tp, dur = 1400) => {
      vuelo = { t0: performance.now(), dur, ft: controls.target.clone(), fp: camera.position.clone(), tt, tp };
      despertar();
    };
    controls.addEventListener('start', () => {
      vuelo = null;
    });
    function vistaInicial() {
      const span = marco ? marco.spanLon : 210;
      const vf = THREE.MathUtils.degToRad(camera.fov);
      const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
      const d = Math.max((span * 0.6) / Math.tan(hf / 2), 80);
      const tt = new THREE.Vector3(0, 0, 2);
      return { t: tt, p: tt.clone().add(new THREE.Vector3().setFromSphericalCoords(Math.min(d, 540), 0.62, 0)) };
    }
    function zoom(f) {
      const off = camera.position.clone().sub(controls.target);
      const len = clamp(off.length() * f, controls.minDistance, controls.maxDistance);
      volar(controls.target.clone(), controls.target.clone().add(off.setLength(len)), 500);
    }
    api.current = {
      acercar: () => zoom(0.7),
      alejar: () => zoom(1.4),
      centrar: () => {
        const v = vistaInicial();
        volar(v.t, v.p);
        activo = null;
        setFicha(null);
      },
    };

    /* ---------- puntero ---------- */
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let sobre = null;
    let activo = null;
    let abajo = null;
    const pinEn = (e) => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(hits, false)[0];
      return hit ? hit.object.userData.id : null;
    };
    const onMove = (e) => {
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
      // Escritorio: el clic abre el proyecto. Tactil: el toque muestra la ficha.
      if (id && !coarse && infoRef.current(id).href) {
        navRef.current(infoRef.current(id).href);
        return;
      }
      activo = id && id !== activo ? id : null;
      despertar();
    };
    const onWheel = (e) => {
      if (!(e.ctrlKey || e.metaKey) || coarse) return; // sin Ctrl, scroll normal
      e.preventDefault();
      zoom(e.deltaY > 0 ? 1.15 : 0.87);
    };
    const cv = renderer.domElement;
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerleave', onLeave);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('wheel', onWheel, { passive: false });

    /* ---------- tamano ---------- */
    const medir = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      despertar();
    };
    const ro = new ResizeObserver(medir);
    ro.observe(el);

    /* ---------- bucle ---------- */
    // Solo dibuja mientras algo cambia: entrada, vuelo, inercia o un pin activo.
    let t0 = 0;
    let quieto = 0;
    let sombraLista = false;
    const v = new THREE.Vector3();
    const ultimaFicha = { id: undefined };
    function cuadro(now) {
      raf = 0;
      if (!vivo) return;
      let mueve = false;

      if (vuelo) {
        const k = Math.min(1, (now - vuelo.t0) / vuelo.dur);
        const e = ease(k);
        controls.target.lerpVectors(vuelo.ft, vuelo.tt, e);
        camera.position.lerpVectors(vuelo.fp, vuelo.tp, e);
        if (k >= 1) vuelo = null;
        mueve = true;
      }
      const antes = camera.position.clone();
      controls.update();
      if (antes.distanceToSquared(camera.position) > 1e-6) mueve = true;
      controls.target.x = clamp(controls.target.x, -110, 110);
      controls.target.z = clamp(controls.target.z, -40, 40);

      if (terreno && t0) {
        const k = reduced ? 1 : clamp((now - t0) / 2200, 0, 1);
        terreno.scale.y = 0.001 + (1 - Math.pow(1 - k, 3)) * 0.999;
        if (k < 1) mueve = true;
      }

      const foco = sobre || activo;
      let pulso = false;
      pines.forEach((pin, i) => {
        if (!t0) return;
        const k = reduced ? 1 : clamp((now - (t0 + 1500 + i * 140)) / 700, 0, 1);
        if (k > 0) pin.g.visible = true;
        const caida = 1 - Math.pow(1 - k, 3);
        pin.g.position.y = pin.baseY + (1 - caida) * 40;
        if (k < 1) mueve = true;
        const on = pin.p.id === foco ? 1 : 0;
        pin.a += (on - pin.a) * 0.15;
        if (Math.abs(on - pin.a) > 0.002) mueve = true;
        pin.cabeza.scale.setScalar((pin.sede ? 1.25 : 1) * (1 + pin.a * 0.45));
        pin.mat.emissiveIntensity = 0.12 + pin.a * 0.9;
        // Pulso: la sede siempre (salvo movimiento reducido), los demas al foco.
        const fuerza = Math.max(pin.a, pin.sede && !reduced ? 0.6 : 0);
        if (fuerza > 0.01 && k >= 1) {
          const ph = (now / 1400 + i * 0.13) % 1;
          pin.anillo.scale.setScalar(1 + ph * 3.2);
          pin.anilloMat.opacity = fuerza * (1 - ph) * 0.85;
          pulso = true;
        } else pin.anilloMat.opacity = 0;
      });

      // Ficha del pin con foco, posicionada sobre la cabeza.
      const fp = pines.find((p) => p.p.id === foco);
      if (fp && fp.g.visible && tip.current) {
        if (ultimaFicha.id !== foco) {
          ultimaFicha.id = foco;
          setFicha(foco);
        }
        fp.cabeza.getWorldPosition(v);
        v.project(camera);
        tip.current.style.transform = `translate(${(v.x * 0.5 + 0.5) * el.clientWidth}px, ${(-v.y * 0.5 + 0.5) * el.clientHeight}px) translate(-50%, calc(-100% - 18px))`;
      } else if (ultimaFicha.id !== null) {
        ultimaFicha.id = null;
        setFicha(null);
      }

      // La sombra se calcula mientras el terreno sube y los pines caen; luego queda fija.
      if (!sombraLista && t0 && !mueve) {
        renderer.shadowMap.needsUpdate = true;
        renderer.shadowMap.autoUpdate = false;
        sombraLista = true;
      }

      renderer.render(scene, camera);
      quieto = mueve || pulso ? 0 : quieto + 1;
      // Unos cuadros mas para que la inercia termine; luego se duerme.
      // (`controls.update()` dispara 'change' -> despertar: puede que ya haya
      // un cuadro pedido, y pedir otro duplicaria el bucle.)
      if (visible && quieto < 30 && !raf) raf = requestAnimationFrame(cuadro);
    }
    function despertar() {
      quieto = 0;
      if (vivo && visible && !raf) raf = requestAnimationFrame(cuadro);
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

    /* ---------- arranque ---------- */
    medir();
    const inicial = vistaInicial();
    camera.position.copy(inicial.p).add(new THREE.Vector3(0, 120, 60));
    controls.target.copy(inicial.t);

    const entrar = () => {
      if (!vivo || !terreno) return;
      const vista = vistaInicial();
      t0 = performance.now();
      if (reduced) {
        camera.position.copy(vista.p);
        controls.target.copy(vista.t);
      } else volar(vista.t, vista.p, 2600);
      despertar();
    };
    cargarRelieve()
      .then((r) => {
        if (!vivo) return;
        construir(r);
        crearPines();
        setListo(true);
        // Espera a que termine la intro del logo para la entrada.
        if (window.__introFin) entrar();
        else window.addEventListener('contraluz:intro-fin', entrar, { once: true });
        despertar();
      })
      .catch((e) => console.error('Mapa de relieve:', e));

    return () => {
      vivo = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('contraluz:intro-fin', entrar);
      document.removeEventListener('visibilitychange', onVis);
      io.disconnect();
      ro.disconnect();
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerleave', onLeave);
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('wheel', onWheel);
      controls.dispose();
      cuerpos.forEach((c) => c.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      cv.remove();
    };
  }, [coarse, reduced]);

  const datos = ficha ? info(ficha) : null;

  return (
    <div ref={stage} className="relative h-full w-full" role="img" aria-label={t.mapaLabel}>
      <span
        className={`label pointer-events-none absolute inset-0 z-[2] grid place-items-center transition-opacity duration-700 ${
          listo ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {t.mapaCargando}
      </span>

      {/* Ficha del pin */}
      <div
        ref={tip}
        className={`absolute left-0 top-0 z-[3] whitespace-nowrap border border-white/15 bg-void/90 px-4 py-3 backdrop-blur transition-opacity duration-200 ${
          datos ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {datos && (
          <>
            <b className="block font-display text-xs font-medium uppercase tracking-wide2 text-bone">{datos.nombre}</b>
            <span className="mt-1 block text-xs text-smoke">{datos.lugar}</span>
            {coarse && datos.href && (
              <button
                type="button"
                onClick={() => navigate(datos.href)}
                className="label mt-2 block text-cobre"
              >
                {t.viewProject} →
              </button>
            )}
          </>
        )}
      </div>

      {/* Controles (solo con mouse) */}
      {!coarse && (
        <div className="absolute bottom-4 right-4 z-[3] flex gap-1.5">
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
            >
              {s}
            </button>
          ))}
          <button
            type="button"
            onClick={() => api.current.centrar?.()}
            className="label h-9 border border-white/15 bg-void/70 px-3 text-bone transition-colors hover:border-white/40"
          >
            {t.mapaCentrar}
          </button>
        </div>
      )}
      {!coarse && <span className="label pointer-events-none absolute left-4 top-4 z-[3] hidden xl:block">{t.mapaAyuda}</span>}
    </div>
  );
}
