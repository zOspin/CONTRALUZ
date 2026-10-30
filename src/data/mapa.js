/**
 * Pines del mapa de la portada. Los proyectos toman nombre y ubicacion de
 * src/data/projects.js; la sede tiene textos propios en LanguageContext.
 *
 * Coordenadas aproximadas donde el proyecto solo dice pais o region:
 * Kiralooro (Senegal, centro del pais) y Luz de Hecate (Bosque Atlantico,
 * costa de Sao Paulo). Cambiar por las reales cuando el cliente las confirme.
 */
export const PINES = [
  { id: 'sede', tipo: 'sede', lon: -75.58, lat: 6.24 },
  { id: 'liuto', tipo: 'proyecto', lon: 114.17, lat: 22.32 },
  { id: 'kiralooro', tipo: 'proyecto', lon: -14.5, lat: 14.5 },
  { id: 'luz-de-hecate', tipo: 'proyecto', lon: -46.3, lat: -23.6 },
];
