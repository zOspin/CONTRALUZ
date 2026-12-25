import { useEffect, useRef, useState } from 'react';
import { useLang } from '../context/LanguageContext';
import { luzCursor } from './luzCursor';

// Salmo 36:9 en traducciones publicadas (no es traduccion propia); en frances y
// aleman la numeracion corre un versiculo. [primera parte, la de la luz, cita].
const TEXTO = {
  es: ['Porque contigo está el manantial de la vida;', 'en tu luz veremos la luz.', 'Salmo 36:9'],
  en: ['For with thee is the fountain of life:', 'in thy light shall we see light.', 'Psalm 36:9'],
  fr: ['Car auprès de toi est la source de la vie ;', 'par ta lumière nous voyons la lumière.', 'Psaume 36:10'],
  de: ['Denn bei dir ist die Quelle des Lebens,', 'und in deinem Licht sehen wir das Licht.', 'Psalm 36,10'],
  pt: ['Pois em ti está o manancial da vida;', 'na tua luz vemos a luz.', 'Salmo 36:9'],
  it: ['Poiché in te è la fonte della vita', 'e per la tua luce noi vediamo la luce.', 'Salmo 36:9'],
  zh: ['因为，在你那里有生命的源头；', '在你的光中，我们必得见光。', '诗篇 36:9'],
  ja: ['いのちの泉はあなたにあり、', '私たちは、あなたの光のうちに光を見るからです。', '詩篇 36:9'],
};

/**
 * El cierre de la pagina: una tarjeta oscura con la luz detras, a contraluz. Al
 * llegar, la luz sube por el borde y enciende la segunda frase.
 */
export default function Versiculo() {
  const { lang } = useLang();
  const root = useRef(null);
  const [luz, setLuz] = useState(false);
  const [vida, claridad, cita] = TEXTO[lang];

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setLuz(true);
        io.disconnect();
      },
      { threshold: 0.45 }
    );
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  return (
    <figure ref={root} data-luz={luz} className="versiculo relative mx-auto w-full max-w-4xl">
      <span aria-hidden="true" className="versiculo-halo" />
      <div
        {...luzCursor}
        className="panel-luz versiculo-tarjeta flex flex-col items-center rounded-3xl px-6 py-16 text-center sm:px-14 md:py-24"
      >
        <blockquote className="display text-balance leading-[1.15]">
          <p className="text-xl text-bone/70 sm:text-2xl md:text-3xl">{vida}</p>
          <p className="versiculo-claridad mt-4 text-[2rem] text-ember sm:text-5xl md:text-6xl">{claridad}</p>
        </blockquote>
        <figcaption className="mt-10 text-base text-bone/75">{cita}</figcaption>
      </div>
    </figure>
  );
}
