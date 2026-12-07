import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { fr, de, pt, it, zh, ja } from './traducciones';

/**
 * IDIOMA DEL SITIO
 * ================
 * Contexto minimo con el idioma actual. Persistido en localStorage; la primera
 * vez sale del idioma del navegador. Diccionario completo de UI: todo texto
 * visible pasa por `UI[lang]`. es y en estan aqui; el resto en traducciones.js
 * (lo que falte alli sale del ingles).
 */

/** Idiomas del selector, cada uno escrito en su propio idioma. */
export const IDIOMAS = [
  { code: 'es', label: 'Español' },
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'pt', label: 'Português' },
  { code: 'it', label: 'Italiano' },
  { code: 'zh', label: '中文' },
  { code: 'ja', label: '日本語' },
];
const CODIGOS = IDIOMAS.map((i) => i.code);

const LanguageContext = createContext(null);

const STORAGE_KEY = 'contraluz:lang';

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    if (typeof window === 'undefined') return 'es';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (CODIGOS.includes(saved)) return saved;
    const nav = (window.navigator?.language || 'es').toLowerCase().slice(0, 2);
    return CODIGOS.includes(nav) ? nav : 'es';
  });

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(
    () => ({ lang, setLang }),
    [lang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLang debe usarse dentro de <LanguageProvider>');
  return ctx;
}

/** Diccionario completo de la interfaz. */
export const UI = {
  es: {
    menu: 'Menú',
    close: 'Cerrar',
    nav: 'Navegación',
    services: 'Servicios',
    projects: 'Proyectos',
    studio: 'Nosotros',
    contact: 'Cotizar',
    language: 'Idioma',
    home: 'Inicio',
    architecture: 'Arquitectura — internacional',
    portfolio: 'Portfolio',
    tagline: 'Arquitectura al descubierto.',
    mapaLabel: 'Mapa de proyectos y sede',
    mapaSede: 'Sede',
    mapaSedeLugar: 'Medellín, Colombia',
    mapaCargando: 'Cargando relieve',
    mapaValle: 'Valle de Aburrá',
    mapaRio: 'Río Medellín',
    aperturaAlt: 'Edificio de vivienda con balcones verdes en Medellín, al atardecer',
    badge2: '02 — La luz comanda',
    meta2: 'El volumen, la sombra, la hora',
    line21: 'La arquitectura',
    line22: 'revela el volumen',
    para2: 'Cada proyecto empieza con un estudio de luz. Modelamos el recorrido del sol sobre el sitio antes de dibujar una planta.',
    badge3: '03 — Fin del recorrido',
    line31: 'El scroll termina aquí.',
    line32: 'La luz no.',
    viewProjects: 'Ver proyectos',
    contactCta: 'Contacto',
    // Proyectos
    projectsTitle: 'Proyectos',
    projectsSubtitle: 'Selección 2020—2024',
    viewProject: 'Ver proyecto',
    filterLabel: 'Filtrar por categoría',
    filterAll: 'Todos',
    filterCount: (n) => (n === 1 ? '1 proyecto' : `${n} proyectos`),
    // Estudio
    studioTitle: 'Nosotros',
    bio0: 'CONTRA/LUZ es una firma de arquitectura enfocada en el diseño de vivienda en altura y unifamiliar. Para nosotros la luz es uno de los materiales más importantes: es la que le da vida a la arquitectura y hace posible apreciarla.',
    bio1: 'Nos encanta hacer parte de todo el proceso, desde la conceptualización y el anteproyecto hasta la construcción y la supervisión. Nos inclinamos por proyectos bioclimáticos, económicos y amigables con el medio ambiente, pensados para un contexto y una cultura específicos.',
    bio2: 'Sin dejar a un lado las necesidades de cada cliente, implementamos la domótica como medio para la comodidad y el confort, con la seriedad y la seguridad que exige cada obra.',
    filoTitle: 'Filosofía',
    filoSub: 'Lo que nos guía',
    filo1t: 'La luz, material',
    filo1x: 'La luz le da vida a la arquitectura. Diseñamos desde ella: cómo entra, cómo cae y cómo revela el volumen.',
    filo2t: 'Bioclimática',
    filo2x: 'Proyectos económicos y amigables con el medio ambiente: orientación, ventilación y sombra trabajan antes que cualquier máquina.',
    filo3t: 'Contexto y cultura',
    filo3x: 'Cada proyecto se piensa para un lugar y una cultura específicos, y para las necesidades reales de quien lo va a habitar.',
    filo4t: 'Confort y domótica',
    filo4x: 'La tecnología al servicio de la comodidad: espacios que se adaptan a la vida diaria con sobriedad, sin complicarla.',
    citaTexto: 'La arquitectura es el juego sabio, correcto y magnífico de los volúmenes bajo la luz.',
    citaAutor: 'Le Corbusier',
    procSub: 'De la idea a la obra',
    proc1t: 'Conceptualización',
    proc1x: 'Escuchamos al cliente y leemos el lugar: la idea nace del contexto, el clima y la luz.',
    proc2t: 'Anteproyecto',
    proc2x: 'La idea toma forma en volumen, distribución y presupuesto, para decidir con claridad.',
    proc3t: 'Proyecto final',
    proc3x: 'Planos técnicos completos y coordinados, listos para licencia y construcción.',
    proc4t: 'Construcción',
    proc4x: 'Acompañamos la obra para que lo construido sea fiel a lo diseñado.',
    proc5t: 'Supervisión',
    proc5x: 'Seguimiento técnico hasta la entrega, con seriedad y seguridad en cada detalle.',
    signLabel: 'Firma',
    signRole: 'Arquitecto — CONTRA/LUZ',
    dataStudio: 'Enfoque',
    dataStudioV: 'Vivienda en altura y unifamiliar',
    dataFounded: 'Fundación',
    dataFoundedV: '2014',
    dataOffice: 'Oficina',
    dataOfficeV: 'Urbanización Los Cabos',
    dataEmail: 'Correo',
    // Contacto
    contactTitle: 'Cotizar',
    nameLabel: 'Tu nombre',
    namePh: 'Nombre y apellido',
    emailLabel: 'Email',
    emailPh: 'tu@email.com',
    serviceLabel: 'Servicio',
    services3: ['Diseño arquitectónico', 'Renderizado', 'Apoyo social'],
    // Opciones que se despliegan al marcar cada servicio (null: ninguna).
    subServices: [
      ['Diseño interior', 'Diseño residencial', 'Diseño comercial'],
      ['Interior', 'Residencial', 'Comercial', 'Exterior'],
      null,
    ],
    areaLabel: 'Área',
    msgLabel: 'Mensaje',
    msgPh: 'Cuéntanos sobre tu proyecto',
    sendBtn: 'Enviar mensaje',
    sendingBtn: 'Enviando…',
    errRequired: 'Completa tu nombre, tu email y el mensaje.',
    errEmail: 'Revisa el email: parece incompleto.',
    errSend: 'No pudimos enviar el mensaje. Inténtalo de nuevo o escríbenos a',
    sentMsg: 'Recibimos tu mensaje. Te responderemos pronto.',
    mailSubject: 'Cotización',
    directEmail: 'Email',
    officeLabel: 'Estudio',
    officeCity: 'Medellín, Colombia',
    // Cierre
    rights: 'Arquitectura al descubierto',
    directContact: 'Contacto directo',
    // Detalle
    backTo: '← Proyectos',
    specLocation: 'Ubicación',
    specArea: 'Área',
    specYear: 'Año',
    specCategory: 'Categoría',
    specStatus: 'Estado',
    techSheet: 'Ficha técnica',
    gallery: 'Galería',
    lbOpen: (i, n) => `Ampliar imagen ${i} de ${n}`,
    lbDialog: 'Visor de imágenes',
    lbPrev: 'Imagen anterior',
    lbNext: 'Imagen siguiente',
    nextProject: 'Siguiente proyecto',
    ctaKicker: '¿Tienes un proyecto similar?',
    ctaTitle: 'Hablemos',
    ctaText: 'Cuéntanos tu idea y la acompañamos de la conceptualización a la obra.',
    notFoundKicker: '404 — Proyecto no encontrado',
    notFoundTitle: 'Este proyecto no existe',
    notFoundBack: 'Volver a proyectos',
    // 404 global
    page404kicker: '404 — Página no encontrada',
    page404title: 'Nada por aquí',
    page404text: 'La ruta que buscás no existe en este portafolio.',
    page404back: 'Volver al inicio',
    reelKicker: 'Reel',
    introCargando: 'Cargando portafolio',
    introSaltar: 'Saltar',
    vista: 'vista',
  },
  en: {
    menu: 'Menu',
    reelKicker: 'Reel',
    close: 'Close',
    nav: 'Navigation',
    services: 'Services',
    projects: 'Projects',
    studio: 'About us',
    contact: 'Get a quote',
    language: 'Language',
    home: 'Home',
    architecture: 'Architecture — international',
    portfolio: 'Portfolio',
    tagline: 'Architecture uncovered.',
    mapaLabel: 'Map of projects and studio',
    mapaSede: 'Studio',
    mapaSedeLugar: 'Medellín, Colombia',
    mapaCargando: 'Loading relief',
    mapaValle: 'Aburrá Valley',
    mapaRio: 'Medellín River',
    aperturaAlt: 'Residential tower with green balconies in Medellín at dusk',
    badge2: '02 — Light commands',
    meta2: 'Volume, shadow, the hour',
    line21: 'Architecture',
    line22: 'reveals the volume',
    para2: 'Every project begins with a study of light. We model the sun across the site before drawing a single floor plan.',
    badge3: '03 — End of the scroll',
    line31: 'The scroll ends here.',
    line32: 'The light does not.',
    viewProjects: 'View projects',
    contactCta: 'Contact',
    projectsTitle: 'Projects',
    projectsSubtitle: 'Selection 2020—2024',
    viewProject: 'View project',
    filterLabel: 'Filter by category',
    filterAll: 'All',
    filterCount: (n) => (n === 1 ? '1 project' : `${n} projects`),
    studioTitle: 'About us',
    bio0: 'CONTRA/LUZ is an architecture firm focused on high-rise and single-family housing. For us, light is one of the most important materials: it is what gives architecture life and makes it possible to appreciate it.',
    bio1: 'We love being part of the whole process, from concept and schematic design to construction and supervision. We lean towards bioclimatic, cost-efficient and environmentally friendly projects, designed for a specific context and culture.',
    bio2: "Always attentive to each client's needs, we use home automation as a means to comfort and ease, with the rigour and assurance every build demands.",
    filoTitle: 'Philosophy',
    filoSub: 'What guides us',
    filo1t: 'Light as material',
    filo1x: 'Light gives architecture life. We design from it: how it enters, how it falls and how it reveals volume.',
    filo2t: 'Bioclimatic',
    filo2x: 'Cost-efficient, environmentally friendly projects: orientation, ventilation and shade do the work before any machine.',
    filo3t: 'Context and culture',
    filo3x: 'Every project is conceived for a specific place and culture, and for the real needs of the people who will live in it.',
    filo4t: 'Comfort and automation',
    filo4x: 'Technology at the service of comfort: spaces that adapt to daily life with restraint, without complicating it.',
    citaTexto: 'Architecture is the masterly, correct and magnificent play of volumes brought together in light.',
    citaAutor: 'Le Corbusier',
    procSub: 'From idea to building',
    proc1t: 'Concept',
    proc1x: 'We listen to the client and read the site: the idea grows out of context, climate and light.',
    proc2t: 'Schematic design',
    proc2x: 'The idea takes shape in volume, layout and budget, so decisions can be made clearly.',
    proc3t: 'Final design',
    proc3x: 'Complete, coordinated technical drawings, ready for permits and construction.',
    proc4t: 'Construction',
    proc4x: 'We stay with the build so that what is built stays true to what was designed.',
    proc5t: 'Supervision',
    proc5x: 'Technical follow-up through handover, with rigour and assurance in every detail.',
    signLabel: 'Signature',
    signRole: 'Architect — CONTRA/LUZ',
    dataStudio: 'Focus',
    dataStudioV: 'High-rise and single-family housing',
    dataFounded: 'Founded',
    dataFoundedV: '2014',
    dataOffice: 'Office',
    dataOfficeV: 'Urbanización Los Cabos',
    dataEmail: 'Email',
    contactTitle: 'Get a quote',
    nameLabel: 'Your name',
    namePh: 'Full name',
    emailLabel: 'Email',
    emailPh: 'you@email.com',
    serviceLabel: 'Service',
    services3: ['Architectural design', 'Rendering', 'Social support'],
    subServices: [
      ['Interior design', 'Residential design', 'Commercial design'],
      ['Interior', 'Residential', 'Commercial', 'Exterior'],
      null,
    ],
    areaLabel: 'Area',
    msgLabel: 'Message',
    msgPh: 'Tell us about your project',
    sendBtn: 'Send message',
    sendingBtn: 'Sending…',
    errRequired: 'Please add your name, email and message.',
    errEmail: 'Check the email: it looks incomplete.',
    errSend: "We couldn't send your message. Please try again or write to",
    sentMsg: "We got your message. We'll reply soon.",
    mailSubject: 'Cotización',
    directEmail: 'Email',
    officeLabel: 'Studio',
    officeCity: 'Medellín, Colombia',
    rights: 'Architecture uncovered',
    directContact: 'Direct contact',
    backTo: '← Projects',
    specLocation: 'Location',
    specArea: 'Area',
    specYear: 'Year',
    specCategory: 'Category',
    specStatus: 'Status',
    techSheet: 'Fact sheet',
    gallery: 'Gallery',
    lbOpen: (i, n) => `Enlarge image ${i} of ${n}`,
    lbDialog: 'Image viewer',
    lbPrev: 'Previous image',
    lbNext: 'Next image',
    nextProject: 'Next project',
    ctaKicker: 'Have a similar project?',
    ctaTitle: "Let's talk",
    ctaText: 'Tell us your idea and we will take it from concept to construction.',
    notFoundKicker: '404 — Project not found',
    notFoundTitle: 'This project does not exist',
    notFoundBack: 'Back to projects',
    page404kicker: '404 — Page not found',
    page404title: 'Nothing here',
    page404text: 'The route you are looking for does not exist in this portfolio.',
    page404back: 'Back home',
    introCargando: 'Loading portfolio',
    introSaltar: 'Skip',
    vista: 'view',
  },
};

for (const [code, dic] of Object.entries({ fr, de, pt, it, zh, ja })) UI[code] = { ...UI.en, ...dic };
