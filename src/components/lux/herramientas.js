import { projects } from '../../data/projects';
import { IDIOMAS } from '../../context/LanguageContext';

/**
 * Las "manos" de Lux: lo que puede hacer en la pagina. Los nombres y
 * parametros son los mismos que las herramientas de cliente del agente de
 * ElevenLabs, asi el cerebro local y el de ElevenLabs usan el mismo codigo.
 *
 * Cada herramienta devuelve un texto corto para el agente: que hizo o por que
 * no pudo.
 */

export const SECCIONES = ['inicio', 'servicios', 'proyectos', 'estudio', 'contacto'];
// Nombres que la gente usa para cada seccion (sin acentos, en minuscula).
const ALIAS_SECCION = {
  nosotros: 'estudio',
  about: 'estudio',
  cotizar: 'contacto',
  contact: 'contacto',
  services: 'servicios',
  projects: 'proyectos',
  mapa: 'inicio',
  home: 'inicio',
};

const sinAcentos = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** Busca un proyecto por id o por nombre ("Luz de Hecate", "hecate"). */
export function buscarProyecto(texto) {
  const q = sinAcentos(texto);
  if (!q) return null;
  return (
    projects.find((p) => p.id === q) ||
    projects.find((p) => sinAcentos(p.name) === q) ||
    projects.find((p) => q.includes(sinAcentos(p.name)) || sinAcentos(p.name).includes(q)) ||
    null
  );
}

export function crearHerramientas({ navigate, setLang }) {
  const ir = (id) => {
    if (window.location.pathname !== '/') {
      navigate(`/#${id}`);
      return;
    }
    if (id === 'inicio') {
      window.__lenis ? window.__lenis.scrollTo(0, { duration: 1.6 }) : window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (!el) return;
    if (window.__lenis) window.__lenis.scrollTo(el, { duration: 1.6, offset: 0 });
    else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return {
    ir_a_seccion: ({ seccion } = {}) => {
      const s = sinAcentos(seccion);
      const id = SECCIONES.includes(s) ? s : ALIAS_SECCION[s];
      if (!id) return `Seccion desconocida. Opciones: ${SECCIONES.join(', ')}.`;
      ir(id);
      return `Listo: la pagina va a ${id}.`;
    },

    abrir_proyecto: ({ proyecto } = {}) => {
      const p = buscarProyecto(proyecto);
      if (!p) return `No encontre ese proyecto. Hay: ${projects.map((x) => x.name).join(', ')}.`;
      navigate(`/proyecto/${p.id}`);
      return `Abierto el proyecto ${p.name}.`;
    },

    // servicio: diseno | render | supervision | social; tipo: interior | residencial |
    // comercial | exterior; metros: numero aproximado (solo diseno).
    cotizar: ({ servicio, tipo, metros } = {}) => {
      const s = sinAcentos(servicio);
      const servicioOk = ['diseno', 'render', 'supervision', 'social'].includes(s) ? s : 'diseno';
      const detalle = {
        servicio: servicioOk,
        tipo: tipo ? sinAcentos(tipo) : null,
        metros: Number(metros) > 0 ? Number(metros) : null,
      };
      // Si Cotizar aun no existe (otra pagina), lo toma al montarse.
      window.__luxCotizar = detalle;
      ir('contacto');
      setTimeout(() => window.dispatchEvent(new CustomEvent('contraluz:lux-cotizar', { detail: detalle })), 1300);
      return 'Abierto Cotizar con lo que pidio la persona; ella confirma y envia.';
    },

    cambiar_idioma: ({ idioma } = {}) => {
      const q = sinAcentos(idioma);
      const op = IDIOMAS.find((i) => i.code === q.slice(0, 2) || sinAcentos(i.label) === q);
      if (!op) return `Idioma no disponible. Hay: ${IDIOMAS.map((i) => i.label).join(', ')}.`;
      setLang(op.code);
      return `Idioma cambiado a ${op.label}.`;
    },
  };
}
