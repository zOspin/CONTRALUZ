import Redes from './Redes';
import SelectorIdioma from './SelectorIdioma';

/**
 * BARRA LATERAL (solo movil)
 * ==========================
 * Franja fija en el borde derecho con las redes y el selector de idioma.
 * La navegacion en movil la da la hamburguesa del Navbar.
 *
 * En md+ no existe: el idioma y las redes viven en el Navbar y el
 * contenido usa todo el ancho (main solo reserva pr-12 en movil).
 */
export default function SidePanel() {
  return (
    <div className="pb-safe fixed right-0 top-0 z-[70] flex h-full w-12 flex-col items-center justify-end border-l border-white/10 bg-void/85 pt-6 backdrop-blur-md md:hidden">
      {/* Por encima de la altura del boton de WhatsApp. */}
      <div className="mb-24 flex flex-col items-center gap-5">
        <Redes className="flex-col" iconClassName="h-7 w-7" colorClassName="text-bone/85" />
        <SelectorIdioma vertical />
      </div>
    </div>
  );
}
