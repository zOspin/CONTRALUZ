/**
 * Opciones del formulario de Cotizar. `es` va tambien al correo del estudio,
 * asi la cotizacion llega en espanol aunque el cliente use la web en ingles.
 * Para cambiar una opcion basta editarla aqui.
 */
export const TIPOS = [
  { id: 'vivienda', es: 'Vivienda nueva', en: 'New home' },
  { id: 'remodelacion', es: 'Remodelación', en: 'Renovation' },
  { id: 'interiorismo', es: 'Interiorismo', en: 'Interior design' },
  { id: 'comercial', es: 'Comercial / oficinas', en: 'Commercial / offices' },
  { id: 'institucional', es: 'Institucional / educativo', en: 'Institutional / education' },
  { id: 'otro', es: 'Otro', en: 'Other' },
];

export const ETAPAS = [
  { id: 'idea', es: 'Solo la idea', en: 'Just the idea' },
  { id: 'lote', es: 'Tengo el lote', en: 'I have the lot' },
  { id: 'planos', es: 'Tengo planos', en: 'I have drawings' },
  { id: 'licencia', es: 'Necesito licencia', en: 'I need a permit' },
];

// Rangos en pesos colombianos (millones). Provisionales: confirmar con el estudio.
export const PRESUPUESTOS = [
  { id: 'menos-100', es: 'Menos de $100 M', en: 'Under COP 100 M' },
  { id: '100-300', es: '$100 – 300 M', en: 'COP 100 – 300 M' },
  { id: '300-800', es: '$300 – 800 M', en: 'COP 300 – 800 M' },
  { id: 'mas-800', es: 'Más de $800 M', en: 'Over COP 800 M' },
  { id: 'no-se', es: 'Aún no lo sé', en: 'Not sure yet' },
];

export const buscar = (lista, id) => lista.find((o) => o.id === id);
