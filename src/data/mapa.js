/**
 * Puntos del mapa de la portada: la sede y todos los proyectos. Nombre, lugar e
 * imagen salen de src/data/projects.js; la sede tiene textos en LanguageContext.
 *
 * Coordenadas por confirmar con el cliente:
 * - Aproximadas (el proyecto solo dice pais o region): Kiralooro (centro de
 *   Senegal) y Luz de Hecate (Bosque Atlantico, costa de Sao Paulo).
 * - PROVISIONALES, sin ubicacion en los datos: Spa, Preescolar y Ana Frank.
 *   Estan en Colombia solo para que se vean en el mapa.
 */
export const PINES = [
  { id: 'sede', tipo: 'sede', lon: -75.58, lat: 6.24 },
  { id: 'spa', tipo: 'proyecto', lon: -77.2, lat: 3.2 },
  { id: 'preescolar', tipo: 'proyecto', lon: -73.2, lat: 8.2 },
  { id: 'ana-frank', tipo: 'proyecto', lon: -73.2, lat: 3.6 },
  { id: 'liuto', tipo: 'proyecto', lon: 114.17, lat: 22.32 },
  { id: 'kiralooro', tipo: 'proyecto', lon: -14.5, lat: 14.5 },
  { id: 'luz-de-hecate', tipo: 'proyecto', lon: -46.3, lat: -23.6 },
];
