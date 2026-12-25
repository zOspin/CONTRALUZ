/**
 * FILTROS de la galeria de proyectos. Cada uno agrupa categorias (el nombre en
 * espanol de data/projects.js). La ficha de cada proyecto sigue mostrando su
 * categoria exacta. Una categoria nueva hay que sumarla aqui a un grupo.
 * Traducciones sin revision nativa.
 */
export const FILTROS = [
  {
    // Imagenes hechas para disenos de otras firmas: van aparte de los propios.
    id: 'renderizados',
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
