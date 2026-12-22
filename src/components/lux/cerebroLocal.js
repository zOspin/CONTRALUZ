import { projects } from '../../data/projects';

/**
 * Cerebro provisional de Lux, mientras no este conectado el agente de
 * ElevenLabs: reconoce unas pocas intenciones por palabras clave y usa las
 * mismas herramientas. No conversa: entiende "proyectos", "cotizar una casa
 * de 80 m2", "nosotros", "servicios", un proyecto por nombre o un idioma.
 *
 * Devuelve { texto, herramienta, args } con el texto en el idioma de la web.
 */

const norm = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
const tiene = (q, ...palabras) => palabras.some((p) => q.includes(p));

const IDIOMA = [
  ['es', 'espanol', 'spanish', 'castellano'],
  ['en', 'ingles', 'english'],
  ['fr', 'frances', 'francais', 'french'],
  ['de', 'aleman', 'deutsch', 'german'],
  ['pt', 'portugues', 'portuguese'],
  ['it', 'italiano', 'italian'],
  ['zh', 'chino', 'chinese', '中文'],
  ['ja', 'japones', 'japanese', '日本語'],
];

export function cerebroLocal(textoUsuario, t) {
  const q = norm(textoUsuario);

  const idioma = IDIOMA.find(([, ...nombres]) => tiene(q, ...nombres));
  if (idioma && tiene(q, 'idioma', 'language', 'langue', 'sprache', 'lingua', 'cambia', 'change', 'pon', 'habla', 'speak', '语言', '言語')) {
    return { texto: t.luxR.idioma, herramienta: 'cambiar_idioma', args: { idioma: idioma[0] } };
  }

  // Un proyecto por su nombre ("Kiralooro", "Luz de Hecate", "el spa").
  const p = projects.find((x) => new RegExp(`\\b${norm(x.name).split(' ').pop()}\\b`).test(q));
  if (p) return { texto: t.luxR.proyecto(p.name), herramienta: 'abrir_proyecto', args: { proyecto: p.id } };

  if (tiene(q, 'cotiz', 'presupuest', 'precio', 'cuanto cuesta', 'quote', 'price', 'devis', 'angebot', 'orcamento', 'preventivo', '报价', '見積', 'disen', 'design', 'render', 'visualiz', 'supervis', 'casa', 'apartamento', 'local', 'construir', 'build')) {
    const servicio = tiene(q, 'render', 'visualiz') ? 'render' : tiene(q, 'supervis') ? 'supervision' : tiene(q, 'social') ? 'social' : 'diseno';
    const tipo = tiene(q, 'interior', 'interieur', 'innen', 'interni')
      ? 'interior'
      : tiene(q, 'exterior', 'fachada', 'facade', 'aussen', 'esterni')
        ? 'exterior'
        : tiene(q, 'comerc', 'commerc', 'local', 'tienda', 'shop', 'store', 'oficina', 'office', 'gewerbe')
          ? 'comercial'
          : tiene(q, 'casa', 'vivienda', 'resid', 'home', 'house', 'apartamento', 'maison', 'haus', 'wohn')
            ? 'residencial'
            : null;
    const m = q.match(/(\d+(?:[.,]\d+)?)\s*(m2|m²|mts|metros|meters|metres|m\b)/);
    const metros = m ? Number(m[1].replace(',', '.')) : null;
    return { texto: t.luxR.cotizar, herramienta: 'cotizar', args: { servicio, tipo, metros } };
  }

  if (tiene(q, 'proyect', 'project', 'projet', 'projekt', 'progett', 'obra', 'trabajo', 'portafolio', 'portfolio', 'mapa', '项目', 'プロジェクト')) {
    return { texto: t.luxR.proyectos, herramienta: 'ir_a_seccion', args: { seccion: 'proyectos' } };
  }
  if (tiene(q, 'servic', 'leistung', 'servizi', 'que hacen', 'what do you do', '服务', 'サービス')) {
    return { texto: t.luxR.servicios, herramienta: 'ir_a_seccion', args: { seccion: 'servicios' } };
  }
  if (tiene(q, 'nosotros', 'quien', 'estudio', 'about', 'who', 'equipo', 'team', 'propos', 'uber uns', 'chi siamo', 'sobre', '关于', '私たち')) {
    return { texto: t.luxR.nosotros, herramienta: 'ir_a_seccion', args: { seccion: 'estudio' } };
  }
  if (tiene(q, 'contact', 'correo', 'email', 'mail', 'escrib', 'hablar con', 'talk to')) {
    return { texto: t.luxR.contacto, herramienta: 'ir_a_seccion', args: { seccion: 'contacto' } };
  }
  if (/^(hola|hey|buenas|hi|hello|bonjour|hallo|ola|oi|ciao|你好|こんにちは)\b/.test(q)) {
    return { texto: t.luxR.hola };
  }
  return { texto: t.luxR.noEntiendo };
}
