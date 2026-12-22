/**
 * Al compilar escribe una pagina HTML por proyecto y por documento legal, con su
 * titulo, descripcion e imagen: asi un enlace compartido por WhatsApp o redes
 * muestra ese proyecto (esos servicios no ejecutan JavaScript). Tambien genera
 * sitemap.xml y 404.html. Lo usa vite.config.js.
 */
import fs from 'node:fs';
import path from 'node:path';
import { projects } from '../src/data/projects.js';
import { SITE_URL } from '../src/data/sitio.js';

const IDIOMAS = ['es', 'en', 'fr', 'de', 'pt', 'it', 'zh', 'ja'];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const alternas = (ruta) =>
  [...IDIOMAS.map((l) => [l, `${SITE_URL}${ruta}?lang=${l}`]), ['x-default', SITE_URL + ruta]]
    .map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${u}" />`)
    .join('\n    ');

function pagina(base, { ruta, titulo, texto, imagen, alt, robots }) {
  let h = base;
  const poner = (re, valor) => {
    if (!re.test(h)) throw new Error(`paginas: no encontre ${re} en index.html`);
    h = h.replace(re, (_, a, b) => a + esc(valor) + b);
  };
  const meta = (k, n) => new RegExp(`(<meta\\s+${k}="${n}"\\s+content=")[^"]*(")`);
  if (titulo) {
    poner(/(<title>)[^<]*(<\/title>)/, titulo);
    poner(meta('property', 'og:title'), titulo);
    poner(meta('name', 'twitter:title'), titulo);
  }
  if (texto) {
    poner(meta('name', 'description'), texto);
    poner(meta('property', 'og:description'), texto);
    poner(meta('name', 'twitter:description'), texto);
  }
  if (imagen) {
    poner(meta('property', 'og:image'), SITE_URL + imagen);
    poner(meta('property', 'og:image:alt'), alt);
    poner(meta('name', 'twitter:image'), SITE_URL + imagen);
  }
  poner(/(<link rel="canonical" href=")[^"]*(")/, SITE_URL + ruta);
  poner(meta('property', 'og:url'), SITE_URL + ruta);
  return h.replace('</head>', `  ${robots ? `<meta name="robots" content="${robots}" />` : alternas(ruta)}\n  </head>`);
}

export default function paginas() {
  let salida;
  return {
    name: 'contraluz-paginas',
    apply: 'build',
    configResolved(c) {
      salida = path.resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      const base = fs.readFileSync(path.join(salida, 'index.html'), 'utf8');
      const lista = [
        { ruta: '/' },
        ...projects.map((p) => ({
          ruta: `/proyecto/${p.id}`,
          titulo: `${p.name} — CONTRA/LUZ`,
          texto: p.excerpt,
          imagen: p.cover,
          alt: p.alt,
        })),
        { ruta: '/terminos', titulo: 'Términos y condiciones — CONTRA/LUZ', texto: 'Términos y condiciones de uso de la página de CONTRA/LUZ.' },
        { ruta: '/privacidad', titulo: 'Política de datos y cookies — CONTRA/LUZ', texto: 'Cómo trata CONTRA/LUZ los datos personales y qué guarda la página.' },
      ];
      for (const p of lista) {
        const dir = path.join(salida, p.ruta);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), pagina(base, p));
      }
      // Una direccion que no existe responde 404 y no aparece en Google.
      fs.writeFileSync(path.join(salida, '404.html'), base.replace(/\s*<link rel="canonical"[^>]*>/, '').replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>'));
      const hoy = new Date().toISOString().slice(0, 10);
      const urls = lista.map(({ ruta }) => `  <url><loc>${SITE_URL}${ruta}</loc><lastmod>${hoy}</lastmod></url>`).join('\n');
      fs.writeFileSync(path.join(salida, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
      console.log(`paginas: ${lista.length} + 404 + sitemap`);
    },
  };
}
