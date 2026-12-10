# Video de presentación (Remotion)

Video de intro de CONTRA/LUZ hecho con código: escenas en React + TypeScript, voz en off con subtítulos sincronizados y música original.

## Cómo generarlo

```bash
npm install
python scripts/voz.py      # voz en off (edge-tts) y tiempos palabra por palabra
python scripts/musica.py   # música sintetizada con NumPy sobre la grilla de beats
python scripts/sfx.py      # efectos de sonido
npm run dev                # abre Remotion Studio
```

Para exportar el video final:

```bash
npx remotion render Contraluz out/contraluz.mp4
```

## Estructura

```text
video/
├── guion.json     texto de cada escena y tempo (bpm)
├── src/           escenas, efectos, tema y composición principal
├── scripts/       generación de voz, música, efectos e imágenes
└── public/        imágenes, logo, voz, música y efectos de sonido
```
