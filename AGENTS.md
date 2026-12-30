# Project-specific notes for CONTRA/LUZ. Shared conventions live in AGENTS.md.

## Piso visual

Blanco y negro, oscuro por defecto. Fondo `void` (#0a0a0a), superficies
`coal`/`slate`, texto `bone` (#ececec). El acento `ember` es blanco pleno
(#ffffff): resalta sobre el texto bone sin agregar color. Tipografía grotesca
suiza: Inter Tight en titulares y etiquetas, Inter en texto corrido, sin
cursivas.

## Un solo color

El único color permitido es `rojo` (#d9102b). Era el de los pines del mapa, que ya
no está en la web; hoy solo lo lleva la antena de Lux, el asistente en pausa.
La excepción, pedida por el estudio, es el amarillo de dos símbolos de Valores: la
luz del bombillo y la estrella (`scripts/valores/render.py`). También van a color las banderas del
selector de idioma (`src/components/Bandera.jsx`).
Si agregas un color, pregúntate si pertenece al concepto
(luz y sombra) o si es decoración. Este sitio no admite colores decorativos.

## Animación

- Anima `transform` y `opacity` siempre que puedas. Nada de animar `width`,
  `height` o `top` en loop: provoca layout thrash.
- El sitio se anima completo siempre, también con `prefers-reduced-motion`
  (muchos PC con Windows lo traen activo y la web se veía quieta). Se controla
  con `SIEMPRE_ANIMADO` en `src/hooks/useMedia.js`.
- Las imágenes reveladas con `clip-path` usan `once: true` en ScrollTrigger;
  no re-animen en cada pasada.

## Imágenes

Renders y fotos reales del estudio en `public/proyectos/`, exportados con
`scripts/imagenes/optimize-images.mjs`. En la galería van en blanco y negro
(`img-bw-viva`), con `filter` que se desvanece a color al hover; en la página de
cada proyecto van a color. Deben conservar alto contraste.

## Responsive

Movil primero. La galería de proyectos tiene 2 columnas en movil, 3 en md, 4 en
lg y 5 en xl (`columnasPara` en `src/sections/Projects.jsx`). El orden y la forma
de cada portada están en `src/data/tablero.js`.