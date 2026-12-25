import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { chatWhatsApp } from '../data/contacto';
import { COTIZAR } from '../data/cotizar';
import { getProject } from '../data/projects';
import { useLang } from '../context/LanguageContext';
import { WhatsAppMarca } from './WhatsAppLink';

/**
 * Boton fijo de WhatsApp, abajo a la derecha: una capsula blanca que dice para
 * que sirve. Al bajar se recoge al icono y se abre al pasar el mouse o con el
 * teclado; en celular es siempre el icono, junto a la barra lateral. El chat se
 * abre con el saludo escrito y, en la pagina de un proyecto, con su nombre.
 * En el inicio no sale sobre la portada, y se guarda en Cotizar, que ya lo ofrece.
 */
export default function BotonWhatsApp() {
  const { lang } = useLang();
  const { pathname } = useLocation();
  const [ver, setVer] = useState(false);
  const [abierta, setAbierta] = useState(true);
  // Donde aparecio: se recoge despues de bajar un poco desde ahi.
  const desde = useRef(null);
  const c = COTIZAR[lang];
  const proyecto = getProject(pathname.match(/^\/proyecto\/([^/]+)/)?.[1]);

  useEffect(() => {
    desde.current = null;
    let raf = 0;
    const medir = () => {
      raf = 0;
      const pasada = pathname !== '/' || window.scrollY > window.innerHeight * 0.7;
      const c = document.getElementById('contacto')?.getBoundingClientRect();
      const sale = pasada && !(c && c.top < window.innerHeight * 0.6);
      setVer(sale);
      if (!sale) desde.current = null;
      else {
        desde.current ??= window.scrollY;
        setAbierta(window.scrollY < desde.current + window.innerHeight * 0.6);
      }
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
      href={chatWhatsApp(proyecto ? c.visto(proyecto.name) : c.saludo)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={c.boton}
      data-cursor="hover"
      data-whatsapp-fijo
      data-abierta={abierta}
      // El enlace no se toca: solo la parte visible de la capsula.
      className={`pointer-events-none fixed bottom-4 right-[3.75rem] z-[60] rounded-full drop-shadow-[0_4px_14px_rgba(0,0,0,0.6)] transition-[opacity,transform,visibility] duration-500 ease-cine md:bottom-6 md:right-6 ${
        ver ? 'visible opacity-100' : 'invisible translate-y-4 opacity-0'
      }`}
    >
      <span className={`capsula flex h-14 items-center rounded-full bg-ember text-void md:h-[3.75rem] ${ver ? 'pointer-events-auto' : ''}`}>
        <span className="capsula-texto hidden whitespace-nowrap pl-6 text-base font-medium md:block">{c.boton}</span>
        <span className="grid h-14 w-14 shrink-0 place-items-center md:h-[3.75rem] md:w-[3.75rem]">
          <WhatsAppMarca className="h-7 w-7" />
        </span>
      </span>
    </a>
  );
}
