/**
 * Titulo de seccion encerrado por el eclipse. `lado` lo pone a la izquierda, a
 * la derecha o al centro: se alternan para que el disco baje en diagonal. Este circulo
 * esta vacio: marca el lugar y el tamano que busca el disco (Eclipse.jsx), y
 * `--llegada` (0..1, la pone el eclipse) enciende el titulo cuando llega.
 * `children` va debajo y aparece con el (los filtros de Proyectos).
 */

// Ancho aproximado del texto en "em": los caracteres chinos y japoneses ocupan
// uno entero y las mayusculas seguidas (CONTRALUZ) casi. Los titulos largos se achican para no tocar el borde.
const ancho = (texto) =>
  [...texto].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 1 : 0.52), 0) +
  (texto.match(/[A-Z]{2,}/g) ?? []).join('').length * 0.18;

// Un titulo largo ("Demander un devis") va en dos lineas, partido donde queden
// mas parejas.
function lineas(texto) {
  const palabras = texto.split(' ');
  if (ancho(texto) < 6.5 || palabras.length < 2) return [texto];
  const cortes = palabras.slice(1).map((_, i) => [palabras.slice(0, i + 1).join(' '), palabras.slice(i + 1).join(' ')]);
  const peor = (par) => Math.max(...par.map(ancho));
  return cortes.reduce((a, b) => (peor(b) < peor(a) ? b : a));
}

const LADO = { izquierda: 'items-start', centro: 'items-center', derecha: 'items-end' };

export default function TituloEclipse({ title, lado = 'izquierda', diametro = 'min(19rem,56vw,42svh)', className = '', children }) {
  const partes = lineas(title);
  const cuerpo = Math.min(0.147, (partes.length > 1 ? 0.7 : 0.76) / Math.max(1, ...partes.map(ancho)));
  return (
    <header className={`flex flex-col ${LADO[lado]} ${className}`} style={{ '--d': diametro }}>
      <div data-eclipse-destino className="grid aspect-square w-[var(--d)] place-items-center rounded-full text-center">
        <h2
          className="eclipse-titulo display whitespace-nowrap leading-[1.05] text-bone"
          style={{ fontSize: `calc(var(--d) * ${cuerpo.toFixed(4)})` }}
        >
          {partes.map((l, i) => (
            <span key={i} className="block">
              {l}{i < partes.length - 1 ? ' ' : ''}
            </span>
          ))}
        </h2>
      </div>
      {children}
    </header>
  );
}
