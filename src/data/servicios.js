/**
 * Imagenes de cada servicio (sections/Services.jsx): [proyecto, imagen], hasta
 * tres por servicio y en el orden de `servicios` en LanguageContext. Cada una
 * lleva a la pagina de su proyecto. Una lista vacia no muestra nada.
 *
 * Para cambiarlas: exportar la imagen con scripts/imagenes/optimize-images.mjs
 * y poner aqui su ruta.
 */
// En cada servicio la primera va grande y llena el alto que sobre en la columna.
export const FOTOS_SERVICIOS = [
  // Diseno: dibujos a lineas de los mismos proyectos que los renders de abajo,
  // hechos a partir de ellos (medidas aproximadas, no son planos tecnicos).
  [
    ['casa-l', '/proyectos/casa-l-axonometria-ancha.jpg'],
    ['azahar', '/proyectos/azahar-axonometria.jpg'],
    ['casa-martinez', '/proyectos/martinez-axonometria.jpg'],
  ],
  // Visualizacion: renders.
  [
    ['casa-l', '/proyectos/casa-l-01.jpg'],
    ['azahar', '/proyectos/azahar-01.jpg'],
    ['casa-martinez', '/proyectos/martinez-01.jpg'],
  ],
  // Supervision: solo fotos reales de la construccion, nunca renders. Las
  // que tienen numero son verticales y llevan de pie s.pies[numero].
  [
    ['casa-l', '/proyectos/obra-casa-l-general.jpg'],
    ['casa-l', '/proyectos/obra-casa-l-estructura.jpg', 0],
    ['casa-l', '/proyectos/obra-casa-l-claraboya.jpg', 1],
    ['casa-l', '/proyectos/obra-casa-l-piscina.jpg', 2],
  ],
];
