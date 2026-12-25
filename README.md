# CONTRA/LUZ

> Portafolio web de un estudio de arquitectura: una experiencia cinematográfica en blanco y negro, con un eclipse de luz que acompaña todo el recorrido.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r170-000000?logo=threedotjs)
![GSAP](https://img.shields.io/badge/GSAP-3-88CE02?logo=greensock&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)

## ¿Qué hace?

CONTRA/LUZ presenta el trabajo de un estudio de arquitectura bajo un concepto simple: *arquitectura moldeada por la luz*. El sitio:

- **Abre con un eclipse** (WebGL) que sigue la luz del cursor y, al bajar, viaja de sección en sección con el título de cada una.
- **Muestra 31 proyectos** en una galería en columnas, con página de detalle, visor de imágenes a pantalla completa y videos en tres de ellos.
- **Habla 8 idiomas** (español, inglés, francés, alemán, portugués, italiano, chino y japonés), con detección automática del idioma del navegador.
- **Cuida el rendimiento**: imágenes en WebP con versiones de 960 px, carga diferida y animaciones solo sobre `transform` y `opacity`.
- **Es accesible**: HTML semántico, textos alternativos y foco visible. Las animaciones se ven siempre, también con `prefers-reduced-motion` (`SIEMPRE_ANIMADO` en `src/hooks/useMedia.js`).
- **Incluye un video de presentación** hecho con código (Remotion), con voz en off, subtítulos sincronizados y música original generada en Python.

## Capturas

| Portada | Página de proyecto | Vista móvil |
|---|---|---|
| ![Portada](docs/capturas/portada.jpg) | ![Proyecto](docs/capturas/proyecto.jpg) | ![Móvil](docs/capturas/movil.jpg) |

## Tecnologías

| Área | Herramientas |
|---|---|
| Interfaz | React 18, React Router 7, Tailwind CSS 3 |
| Animación | GSAP + ScrollTrigger, Framer Motion, Lenis (scroll suave) |
| Gráficos | WebGL y Canvas (eclipse y partículas) |
| Mapas (sin uso en la web actual) | Three.js, TopoJSON / Natural Earth, AWS Terrain Tiles |
| Procesamiento de imágenes | sharp (Node.js) |
| Pruebas visuales | Playwright (auditoría de consola, rutas y responsive) |
| Video | Remotion (React + TypeScript), edge-tts, NumPy |
| Despliegue | Vercel (una página HTML por proyecto) |

### Pipeline de datos del mapa (sin uso en la web actual)

El relieve no se descarga de servicios externos en cada visita. Un script lo prepara una sola vez:

1. Descarga la **elevación** de AWS Terrain Tiles (datos públicos) y la **línea de costa** de Natural Earth.
2. Rasteriza, suaviza y normaliza la altura con `sharp`.
3. Empaqueta altura y máscara de tierra en los canales de una imagen WebP sin pérdida (`public/mapa/`), más un JSON con el encuadre geográfico.
4. La versión con mapa leía esa textura y construía la malla 3D en el navegador.

```bash
node scripts/mapa/generar-mapa.mjs       # mapa del mundo
node scripts/mapa/generar-medellin.mjs   # Valle de Aburrá con el río
```

## Cómo correrlo

**Requisitos:** Node.js 20 o superior.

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
│   ├── pages/        Home, ProjectDetail, Legal, NotFound
│   ├── sections/     Portada, Projects, ComoSeConstruye, Services, Studio, Contact
│   ├── components/   Eclipse (WebGL), obra/ (Casa L, que se construye por fases), lux/ (asistente en pausa), FotoEsfera, VideoProyecto, Lightbox, Preloader, Cursor...
│   ├── data/         projects.js, visualizaciones.js, enProceso.js, tablero.js, filtros.js, servicios.js, contacto.js, legal.js, sitio.js
│   ├── context/      LanguageContext y traducciones (8 idiomas)
│   └── hooks/        useLenis, useAnimations, useMedia, usePageMeta
├── public/           imágenes optimizadas, logos y texturas del mapa
├── scripts/
│   ├── paginas.js    una página HTML por proyecto, 404 y sitemap (al compilar)
│   ├── imagenes/     optimización de renders a WebP / JPG
│   ├── logo/         logo e intro en 3D (Blender)
│   ├── videos/       videos narrados de los proyectos
│   ├── mapa/         generación de las texturas de relieve
│   └── pruebas/      auditorías con Playwright (responsive, hero, rutas)
└── video/            proyecto Remotion del video de presentación
```

Los renders en máxima resolución no van al repositorio: se guardan en `material-fuente/` (ignorada por Git) y `node scripts/imagenes/optimize-images.mjs` los exporta a `public/proyectos/`.

## Qué editar y dónde

| Quiero cambiar... | Archivo |
|---|---|
| Proyectos (textos, fotos, ubicación) | `src/data/projects.js` (y `proyectosIdiomas.js` para los demás idiomas), `visualizaciones.js` y `enProceso.js` |
| Orden y forma de las portadas de la galería | `src/data/tablero.js` |
| Filtros de la galería | `src/data/filtros.js` |
| Imágenes de cada servicio | `src/data/servicios.js` |
| Datos de contacto y redes | `src/data/contacto.js` |
| Términos y política de datos | `src/data/legal.js` |
| Colores y tipografías | `tailwind.config.js` y `src/index.css` |
| Textos de las secciones | `src/context/LanguageContext.jsx`, `complementos.js` y `traducciones.js` |

## Despliegue

`npm run build` genera `dist/` con una página HTML por proyecto y por documento legal, `404.html` y `sitemap.xml` (`scripts/paginas.js`). El sitio está en Vercel; `vercel.json` define las cabeceras de seguridad.

## Autor

**Emmanuel Ospina** · [@zOspin](https://github.com/zOspin)
