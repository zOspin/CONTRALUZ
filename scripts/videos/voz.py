"""Video con graficos, paso 4: la narracion.

Corta la toma por frases y pone cada una en su plano. Sin reverberacion ni
efectos: solo limpia graves, empareja el volumen y normaliza a -16 LUFS.

Uso: python voz.py azahar|casa-l toma.mp3 video.mp4 salida.mp4
"""
import subprocess, sys

# (inicio y fin en la toma, segundo del video)
AZAHAR = [
    (0.00, 2.11, 0.9),     # ¿Y si una casa pudiera respirar?
    (2.79, 4.11, 3.7),     # Esta es Azahar.
    (4.54, 7.40, 6.0),     # Desde el patio, la vista la atraviesa entera.
    (7.87, 13.11, 9.3),    # En la sala no hay encierro...
    (13.56, 16.19, 15.6),  # Arriba, un gran techo que regala sombra.
    (16.56, 19.27, 18.75), # Las habitaciones despiertan mirando al jardin.
    (19.70, 21.27, 23.5),  # Y el agua lo une todo:
    (21.68, 22.73, 25.8),  # a un lado la sala,
    (23.01, 24.37, 27.2),  # al otro el descanso.
    (24.77, 26.80, 34.0),  # Sala, jardin y agua.
    (27.24, 28.21, 36.6),  # Un solo lugar.
    (28.72, 29.48, 41.9),  # Contraluz.
    (29.83, 31.67, 43.0),  # Arquitectura al descubierto.
]
CASA_L = [
    (0.00, 2.57, 0.9),     # ¿Y si el corazón de una casa fuera un jardín?
    (3.17, 4.79, 4.5),     # Esta es Casa L.
    (5.24, 7.01, 7.4),     # La madera te recibe en la entrada.
    (7.45, 10.42, 11.0),   # Adentro, dos módulos separados por un vacío.
    (10.82, 13.00, 14.9),  # Y en ese vacío, crece el jardín.
    (13.48, 14.69, 17.6),  # Por ahí baja la luz...
    (15.20, 17.15, 21.4),  # y por ahí respira la casa.
    (17.62, 20.54, 24.9),  # La sala se abre al paisaje, a doble altura.
    (20.98, 23.21, 28.8),  # Afuera, el agua marca el camino.
    (23.59, 26.79, 33.5),  # Y la casa se acomoda, poco a poco, a la montaña.
    (27.20, 27.95, 40.3),  # Contraluz.
    (28.31, 29.98, 41.4),  # Arquitectura al descubierto.
]
proyecto, toma, video, salida = sys.argv[1:5]
FRASES = {'azahar': AZAHAR, 'casa-l': CASA_L}[proyecto]
n = len(FRASES)
f = [f'[0:a]aresample=48000,highpass=f=75,asplit={n}' + ''.join(f'[s{i}]' for i in range(n))]
for i, (a, b, en) in enumerate(FRASES):
    a, b = max(0, a - .04), b + .12   # deja respirar la ultima silaba
    d = b - a
    f.append(f'[s{i}]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={d - .08:.3f}:d=0.08,adelay={int(max(0, en - .04) * 1000)}:all=1[f{i}]')
f.append(''.join(f'[f{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0,acompressor=threshold=-20dB:ratio=2.2:attack=12:release=160,'
         'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[a]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', toma, '-i', video, '-filter_complex', ';'.join(f), '-map', '1:v', '-map', '[a]',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', salida], check=True)
