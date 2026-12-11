import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SmartImage from './SmartImage';
import { PINES } from '../data/mapa';
import { projects, localizeProject } from '../data/projects';
import { useLang, UI } from '../context/LanguageContext';
import { useCoarse } from '../hooks/useMedia';

/**
 * Mapa del mundo de la portada: un render fijo hecho en Blender (relieve real e
 * imagen satelital en escala de grises, luz rasante) con los pines encima.
 *
 *   public/mapa/mundo-1920.webp, mundo-3840.webp  el render, sobre el negro de la pagina
 *   public/mapa/mundo.json                          la camara del render
 *
 * Se regenera con scripts/mapa/blender/ (preparar.mjs, escena.py, exportar.mjs).
 *
 * El fondo del render es el mismo negro de la pagina y el mundo se apaga hacia el
 * con un borde suave (sin cortes rectos): en PC se ve entero, con aire alrededor. Cada pin se proyecta con la
 * matriz de la camara (lon, lat en Miller, altura -> pantalla), asi que queda clavado en su
 * sitio a cualquier tamano.
 *
 * Pines: rojos, con la foto del proyecto oculta; aparece al pasar el mouse (o con
 * el primer toque en pantallas tactiles) y abre su pagina al hacer clic.
 */

// Que parte del ancho de la pantalla ocupa el mundo (360 grados): en PC se ve
// entero; en pantallas angostas se acerca y los lados salen de la pantalla.
const MUNDO_PC = 0.9;
const MUNDO_ANGOSTA = 1.26;
const AGUJA_PX = 14;
const CABEZA_PX = 11;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Proyeccion Miller del render (en grados): la latitud pasa a la "y" del mapa.
const RAD = Math.PI / 180;
const miller = (lat) => (1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD))) / RAD;

export default function MapaMundo({ principal = false }) {
  const stage = useRef(null);
  const fotos = useRef({});
  const anchoFoto = useRef({});
  const [cam, setCam] = useState(null);
  const [caja, setCaja] = useState({ w: 0, h: 0 });
  const [listo, setListo] = useState(false);
  const [entro, setEntro] = useState(false);
  const [sobre, setSobre] = useState(null);
  const navigate = useNavigate();
  const coarse = useCoarse();
  const { lang } = useLang();
  const t = UI[lang];
  const pines = PINES.filter((p) => p.vistas.includes('mundo'));

  const info = (id) => {
    if (id === 'sede') return { nombre: t.mapaSede, lugar: t.mapaSedeLugar, href: '/#contacto', img: null };
    const p = localizeProject(projects.find((x) => x.id === id), lang);
    return { nombre: p.name, lugar: p.location, href: `/proyecto/${id}`, img: p.cover };
  };

  useEffect(() => {
    let vivo = true;
    fetch('/mapa/mundo.json')
      .then((r) => r.json())
      .then((c) => vivo && setCam(c))
      .catch((e) => console.error('Mapa:', e));
    return () => {
      vivo = false;
    };
  }, []);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const medir = () => setCaja({ w: el.clientWidth, h: el.clientHeight });
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Los pines llegan cuando termina la intro del logo.
  useEffect(() => {
    if (window.__introFin) return setEntro(true);
    const ir = () => setEntro(true);
    window.addEventListener('contraluz:intro-fin', ir, { once: true });
    return () => window.removeEventListener('contraluz:intro-fin', ir);
  }, []);

  const cargada = useCallback(() => {
    setListo(true);
    if (principal && !window.__mapaListo) {
      window.__mapaListo = true;
      window.dispatchEvent(new Event('contraluz:mapa-listo'));
    }
  }, [principal]);

  // Donde va la imagen: el mundo llena el ancho, centrado.
  let img = null;
  if (cam && caja.w) {
    // Grados que cubre la imagen a lo ancho (camara ortografica: 2 / escala).
    const grados = 2 / cam.matriz[0][0];
    const porGrado = (caja.w * (caja.w < 1024 ? MUNDO_ANGOSTA : MUNDO_PC)) / 360;
    // En pantallas muy anchas manda el alto.
    const w = Math.min(porGrado * grados, (caja.h * 1.04 * cam.ancho) / cam.alto);
    const h = (w * cam.alto) / cam.ancho;
    img = { w, h, x: (caja.w - w) / 2, y: (caja.h - h) / 2 };
  }

  const proyectar = (p) => {
    const m = cam.matriz;
    const z = cam.alturas?.[p.id] ?? 0;
    const y = cam.proyeccion === 'miller' ? miller(p.lat) : p.lat;
    // El mapa empieza en lon0 (el estrecho de Bering): lo que queda al oeste da la vuelta.
    const lon = p.lon < (cam.lon0 ?? -180) ? p.lon + 360 : p.lon;
    const c = m.map((r) => r[0] * lon + r[1] * y + r[2] * z + r[3]);
    return [img.x + ((c[0] / c[3] + 1) / 2) * img.w, img.y + ((1 - c[1] / c[3]) / 2) * img.h];
  };

  // En tactil, tocar fuera de un pin cierra la foto.
  const alTocarFondo = (e) => {
    if (coarse && !e.target.closest('[data-pin],[data-foto]')) setSobre(null);
  };

  return (
    <div
      ref={stage}
      className="relative h-full w-full overflow-hidden bg-void"
      aria-label={t.mapaLabel}
      role="group"
      onPointerDown={alTocarFondo}
    >
      {img && (
        <img
          src="/mapa/mundo-1920.webp"
          srcSet="/mapa/mundo-1920.webp 1920w, /mapa/mundo-3840.webp 3840w"
          sizes={`${Math.ceil(img.w)}px`}
          alt=""
          draggable="false"
          decoding="async"
          fetchpriority="high"
          onLoad={cargada}
          onError={cargada}
          className={`pointer-events-none absolute max-w-none select-none transition-opacity duration-1000 ${
            listo ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ left: img.x, top: img.y, width: img.w, height: img.h }}
        />
      )}

      {/* Arriba, para que el menu se lea sobre el mapa. */}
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

      {img &&
        pines.map((p, i) => {
          const [x, y] = proyectar(p);
          const d = info(p.id);
          const on = sobre === p.id;
          const visible = listo && entro;
          return (
            <div key={p.id}>
              {/* Pinchito: aguja clavada y cabeza roja. El area de toque es mas
                  grande que el dibujo. */}
              <div
                data-pin
                aria-hidden="true"
                className="absolute left-0 top-0 z-[2] cursor-pointer"
                style={{ transform: `translate(${x}px, ${y}px)` }}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setSobre(p.id)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && setSobre(null)}
                onClick={() => (coarse && !on ? setSobre(p.id) : navigate(d.href))}
                data-cursor="hover"
              >
                <span
                  className="pin block"
                  data-on={on || undefined}
                  style={{
                    opacity: visible ? 1 : 0,
                    transitionDelay: visible && !on ? `${0.25 + i * 0.12}s` : '0s',
                    '--aguja': `${AGUJA_PX}px`,
                    '--cabeza': `${CABEZA_PX}px`,
                  }}
                >
                  <span className="pin-sombra" />
                  <span className="pin-cuerpo">
                    <span className="pin-aguja" />
                    <span className="pin-cabeza" />
                  </span>
                  <span className="pin-pulso" />
                  <span className="pin-toque" />
                </span>
              </div>

              {/* Foto: oculta hasta tocar su pin (o enfocarla con el teclado). */}
              <a
                data-foto
                ref={(n) => {
                  fotos.current[p.id] = n;
                  if (n && !anchoFoto.current[p.id]) anchoFoto.current[p.id] = n.offsetWidth;
                }}
                href={d.href}
                aria-label={d.lugar ? `${d.nombre}, ${d.lugar}` : d.nombre}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(d.href);
                }}
                onFocus={() => setSobre(p.id)}
                onBlur={() => setSobre(null)}
                className="absolute left-0 top-0 z-[3] block h-24 w-32 overflow-hidden border border-white/40 bg-void transition-opacity duration-200 will-change-transform md:h-[7.5rem] md:w-40"
                style={{
                  transform: `translate(${clamp(
                    x,
                    (anchoFoto.current[p.id] || 160) / 2 + 8,
                    caja.w - (anchoFoto.current[p.id] || 160) / 2 - 8
                  )}px, ${y - AGUJA_PX - CABEZA_PX - 10}px) translate(-50%, -100%)`,
                  opacity: on ? 1 : 0,
                  // Con mouse no estorba: taparia los pines vecinos, y el clic va en el pin.
                  pointerEvents: on && coarse ? 'auto' : 'none',
                }}
                data-cursor="hover"
              >
                {d.img ? (
                  <SmartImage base={d.img} alt="" sizes="320px" className="h-full w-full object-cover" />
                ) : (
                  <img src="/logo/contraluz-compacto.png" alt="" className="h-full w-full object-contain p-4" />
                )}
                <span className="absolute inset-x-0 bottom-0 bg-void/80 px-2 py-1 leading-tight">
                  <span className="block truncate text-[11px] text-bone">{d.nombre}</span>
                  {d.lugar && (
                    <span className="block truncate text-[9px] uppercase tracking-wide2 text-bone/70">{d.lugar}</span>
                  )}
                </span>
              </a>
            </div>
          );
        })}
    </div>
  );
}
