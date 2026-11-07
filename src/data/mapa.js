/**
 * Puntos del mapa de la portada: la sede y todos los proyectos. Nombre, lugar e
 * imagen salen de src/data/projects.js; la sede tiene textos en LanguageContext.
 *
 * `vistas`: en que mapa aparece cada punto. El de Medellin (primera pantalla)
 * muestra lo que esta en el Valle de Aburra; el del mundo (al bajar), la sede y
 * los proyectos de afuera.
 *
 * Coordenadas por confirmar con el cliente:
 * - Aproximadas (el proyecto solo dice pais o region): Kiralooro (centro de
 *   Senegal) y Luz de Hecate (Bosque Atlantico, costa de Sao Paulo).
 * - PROVISIONALES, sin ubicacion en los datos: Spa, Preescolar y Ana Frank.
 *   Estan dentro del valle solo para que se vean en el mapa de Medellin.
 */
export const PINES = [
  { id: 'sede', tipo: 'sede', lon: -75.58, lat: 6.24, vistas: ['medellin', 'mundo'] },
  { id: 'spa', tipo: 'proyecto', lon: -75.53, lat: 6.12, vistas: ['medellin'] },
  { id: 'preescolar', tipo: 'proyecto', lon: -75.55, lat: 6.34, vistas: ['medellin'] },
  { id: 'ana-frank', tipo: 'proyecto', lon: -75.62, lat: 6.17, vistas: ['medellin'] },
  { id: 'liuto', tipo: 'proyecto', lon: 114.17, lat: 22.32, vistas: ['mundo'] },
  { id: 'kiralooro', tipo: 'proyecto', lon: -14.5, lat: 14.5, vistas: ['mundo'] },
  { id: 'luz-de-hecate', tipo: 'proyecto', lon: -46.3, lat: -23.6, vistas: ['mundo'] },
];
