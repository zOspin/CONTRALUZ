/**
 * FILTROS de la galeria de proyectos. Cada proyecto va en un solo grupo: en el
 * que lo nombre en `proyectos` o, si ninguno lo nombra, en el de su categoria
 * (el nombre en espanol de data/projects.js). La ficha de cada proyecto sigue
 * mostrando su categoria exacta. Una categoria nueva hay que sumarla aqui.
 * Traducciones sin revision nativa.
 */
export const FILTROS = [
  {
    // Imagenes para disenos de otras firmas y los que el estudio pidio sumar.
    id: 'renderizados',
    proyectos: ['macarena', 'liuto', 'azahar'],
    categorias: ['Visualización'],
    nombre: { es: 'Renderizados', en: 'Renders', fr: 'Rendus', de: 'Renderings', pt: 'Renderizados', it: 'Render', zh: '效果图', ja: 'レンダリング' },
  },
  {
    id: 'social',
    categorias: ['Cultural', 'Educativo'],
    nombre: { es: 'Social', en: 'Social', fr: 'Social', de: 'Sozial', pt: 'Social', it: 'Sociale', zh: '社会公共', ja: '公共・社会' },
  },
  {
    id: 'arquitectonicos',
    categorias: ['Residencial', 'Interiorismo'],
    nombre: { es: 'Arquitectónicos', en: 'Architectural', fr: 'Architecturaux', de: 'Architektur', pt: 'Arquitetônicos', it: 'Architettonici', zh: '建筑', ja: '建築' },
  },
];

/** Id del filtro al que pertenece un proyecto. */
export const grupoDe = (p) =>
  (FILTROS.find((f) => f.proyectos?.includes(p.id)) ?? FILTROS.find((f) => f.categorias.includes(p.category)))?.id;
