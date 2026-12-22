import { Link } from 'react-router-dom';
import ProjectImage from './ProjectImage';
import { useLang, UI } from '../context/LanguageContext';
import { localizeProject } from '../data/projects';

/**
 * Tarjeta del mosaico: la foto lo es todo. El nombre va sobre ella, abajo, y al
 * pasar el cursor sube un poco para dejar ver la categoria y el ano.
 * Con `foto` (1, 2, 3...) muestra esa foto de la galeria, limpia: el nombre
 * solo aparece al pasar el cursor.
 */
export default function ProjectCard({ project, foto = 0, aspect = 'aspect-[4/5]' }) {
  const { lang } = useLang();
  const t = UI[lang];
  const p = localizeProject(project, lang);

  const alPasar = foto
    ? 'opacity-0 transition-opacity duration-500 group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100'
    : '';

  return (
    <article className="group">
      <Link
        to={`/proyecto/${project.id}`}
        className="relative isolate block overflow-hidden rounded-2xl focus-visible:outline-ember"
        aria-label={foto ? `${p.name} — ${t.vista} ${foto}` : `${p.name}, ${p.year}, ${p.category}`}
        data-cursor="hover"
      >
        <ProjectImage
          src={foto ? p.gallery[foto - 1] : p.cover}
          alt={foto ? '' : p.alt}
          aspect={aspect}
          priority={false}
          parallax
          viva
          sizes="(min-width: 1280px) 19vw, (min-width: 1024px) 24vw, (min-width: 768px) 32vw, 46vw"
        />

        {/* Base oscura solo detras del nombre: el resto de la foto queda limpio */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-t from-void/75 via-void/30 to-transparent md:h-28 ${alPasar}`}
        />

        {project.video && !foto && (
          <span className="label absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-void/55 px-2.5 py-1.5 text-[10px] text-bone md:right-4 md:top-4">
            <svg viewBox="0 0 8 10" className="h-2 w-auto fill-current" aria-hidden="true">
              <path d="M0 0l8 5-8 5z" />
            </svg>
            {t.proyVideo}
          </span>
        )}

        <div className={`absolute inset-x-0 bottom-0 z-10 p-3.5 md:p-4 ${alPasar}`}>
          <h3 className="display [text-shadow:0_1px_14px_rgba(10,10,10,0.65)] text-[4.8vw] leading-[1.1] transition-transform duration-500 ease-cine group-focus-within:-translate-y-6 sm:text-[3.4vw] md:text-[1.3rem] [@media(hover:hover)]:group-hover:-translate-y-6">
            {p.name}
          </h3>
          <p
            aria-hidden="true"
            className="label absolute inset-x-3.5 bottom-3.5 flex justify-between gap-3 text-bone/80 opacity-0 transition-opacity duration-500 group-focus-within:opacity-100 md:inset-x-4 md:bottom-4 [@media(hover:hover)]:group-hover:opacity-100"
          >
            <span>{p.category}</span>
            <span className="tabular-nums">{p.year}</span>
          </p>
        </div>
      </Link>
    </article>
  );
}
