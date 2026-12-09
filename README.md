# CONTRA/LUZ

> Portafolio web de un estudio de arquitectura: una experiencia cinematográfica en blanco y negro, con un mapa 3D de relieve que ubica cada proyecto.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r170-000000?logo=threedotjs)
![GSAP](https://img.shields.io/badge/GSAP-3-88CE02?logo=greensock&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)

## ¿Qué hace?

CONTRA/LUZ presenta el trabajo de un estudio de arquitectura bajo un concepto simple: *arquitectura moldeada por la luz*. El sitio:

- **Abre con un mapa de relieve 3D** (Three.js) del Valle de Aburrá que se transforma en el mapa del mundo. Cada proyecto es un pin; al pasar el mouse aparece su foto y al hacer clic se abre su página.
- **Muestra 6 proyectos** (residencial, educativo y cultural) con página de detalle, galería y visor de imágenes a pantalla completa.
- **Es bilingüe** (español / inglés), con detección automática del idioma del navegador.
- **Cuida el rendimiento**: imágenes en WebP con versiones de 960 px, carga diferida, mapa en alta resolución solo en escritorio y animaciones solo sobre `transform` y `opacity`.
- **Es accesible**: HTML semántico, textos alternativos, foco visible y respeto por `prefers-reduced-motion`.
- **Incluye un video de presentación** hecho con código (Remotion), con voz en off, subtítulos sincronizados y música original generada en Python.

## Capturas

<!-- Reemplaza estas rutas por tus capturas reales -->
| Portada con el mapa | Página de proyecto |
|---|---|
| ![Portada](docs/capturas/portada.png) | ![Proyecto](docs/capturas/proyecto.png) |

| Vista móvil | Video de intro |
|---|---|
| ![Móvil](docs/capturas/movil.png) | ![Intro](docs/capturas/intro.gif) |

## Tecnologías

| Área | Herramientas |
|---|---|
| Interfaz | React 18, React Router 6, Tailwind CSS 3 |
| Animación | GSAP + ScrollTrigger, Framer Motion, Lenis (scroll suave) |
| 3D y mapas | Three.js, TopoJSON / Natural Earth, AWS Terrain Tiles |
| Procesamiento de imágenes | sharp (Node.js) |
| Pruebas visuales | Playwright (auditoría de consola, rutas y responsive) |
| Video | Remotion (React + TypeScript), edge-tts, NumPy |
| Despliegue | Vercel (SPA con rewrites) |

### Pipeline de datos del mapa

El relieve no se descarga de servicios externos en cada visita. Un script lo prepara una sola vez:

1. Descarga la **elevación** de AWS Terrain Tiles (datos públicos) y la **línea de costa** de Natural Earth.
2. Rasteriza, suaviza y normaliza la altura con `sharp`.
3. Empaqueta altura y máscara de tierra en los canales de una imagen WebP sin pérdida (`public/mapa/`), más un JSON con el encuadre geográfico.
4. El sitio lee esa textura y construye la malla 3D en el navegador.

```bash
node scripts/mapa/generar-mapa.mjs       # mapa del mundo
node scripts/mapa/generar-medellin.mjs   # Valle de Aburrá con el río
```

## Cómo correrlo

**Requisitos:** Node.js 18 o superior.

```bash
git clone https://github.com/zOspin/CONTRALUZ.git
cd CONTRALUZ
npm install
npm run dev        # http://localhost:5173
```

Otros comandos:

```bash
npm run build      # build de producción en dist/
npm run preview    # sirve dist/ en local
```

### Video de presentación (opcional)

El video vive en `video/` y tiene su propio `package.json`:

```bash
cd video
npm install
python scripts/voz.py      # genera la voz en off y los tiempos de los subtítulos
python scripts/musica.py   # genera la música sobre la misma grilla de beats
npm run dev                # abre Remotion Studio
```

## Estructura

```text
CONTRALUZ/
├── src/
│   ├── pages/        Home, ProjectDetail, NotFound
│   ├── sections/     Portada, Projects, Services, Studio, Contact
│   ├── components/   MapaRelieve (Three.js), Lightbox, Preloader, Cursor...
│   ├── data/         projects.js, mapa.js, contacto.js, sitio.js
│   ├── context/      LanguageContext (ES / EN)
│   └── hooks/        useLenis, useAnimations, useMedia, usePageMeta
├── public/           imágenes optimizadas, logos y texturas del mapa
├── scripts/
│   ├── imagenes/     optimización de renders a WebP / JPG
│   ├── mapa/         generación de las texturas de relieve
│   └── pruebas/      auditorías con Playwright (responsive, hero, rutas)
└── video/            proyecto Remotion del video de presentación
```

Los renders en máxima resolución no van al repositorio: se guardan en `material-fuente/` (ignorada por Git) y `node scripts/imagenes/optimize-images.mjs` los exporta a `public/proyectos/`.

## Qué editar y dónde

| Quiero cambiar... | Archivo |
|---|---|
| Proyectos (textos, fotos, ubicación) | `src/data/projects.js` y `src/data/mapa.js` |
| Datos de contacto y redes | `src/data/contacto.js` |
| Colores y tipografías | `tailwind.config.js` y `src/index.css` |
| Textos de las secciones | `src/sections/*.jsx` |

## Despliegue

`npm run build` genera `dist/`. Es una SPA: el hosting debe reescribir todas las rutas a `index.html` para que `/proyecto/:id` no devuelva 404. Ya está configurado para Vercel (`vercel.json`) y Netlify (`public/_redirects`).

## Autor

**Emmanuel Ospina** · [@zOspin](https://github.com/zOspin)
