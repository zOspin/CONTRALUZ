import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { WHATSAPP } from '../data/contacto';
import { useLang, UI } from '../context/LanguageContext';

/**
 * Simbolo de WhatsApp en 3D (scripts/whatsapp/render.py), fijo abajo a la derecha (en celular, junto a la barra
 * lateral). En el inicio no sale sobre la portada, solo al pasarla, y se guarda
 * donde ya esta el numero (Cotizar).
 */
export default function BotonWhatsApp() {
  const { lang } = useLang();
  const { pathname } = useLocation();
  const [ver, setVer] = useState(false);

  useEffect(() => {
    let raf = 0;
    const medir = () => {
      raf = 0;
      const pasada = pathname !== '/' || window.scrollY > window.innerHeight * 0.7;
      const c = document.getElementById('contacto')?.getBoundingClientRect();
      setVer(pasada && !(c && c.top < window.innerHeight * 0.6));
    };
    const pedir = () => (raf ||= requestAnimationFrame(medir));
    medir();
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', pedir);
      window.removeEventListener('resize', pedir);
    };
  }, [pathname]);

  return (
    <a
      href={WHATSAPP.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={UI[lang].whatsappAria}
      data-cursor="hover"
      data-whatsapp-fijo
      className={`group fixed bottom-4 right-[3.75rem] z-[60] grid h-12 w-12 place-items-center rounded-full transition-[opacity,transform,visibility] duration-500 ease-cine md:bottom-6 md:right-6 md:h-14 md:w-14 ${
        ver ? 'visible opacity-100' : 'invisible translate-y-4 opacity-0'
      }`}
    >
      {/* La sombra lo separa de las fotos claras; sobre el negro no se nota. */}
      <img
        src="/logo/whatsapp.png"
        alt=""
        width="256"
        height="256"
        draggable="false"
        className="h-10 w-10 drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)] transition-transform duration-500 ease-cine group-hover:-rotate-6 group-hover:scale-110 md:h-12 md:w-12"
      />
    </a>
  );
}
