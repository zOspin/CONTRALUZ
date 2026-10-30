import { FACEBOOK, YOUTUBE } from '../data/contacto';
import InstagramLink from './InstagramLink';

/** Iconos de trazo, heredan el color del texto. */
function YoutubeIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10.2 9.2v5.6l4.6-2.8z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M14.5 21v-8h3l.5-3.4h-3.5V7.7c0-1 .4-1.7 1.8-1.7H18V3.1c-.5-.1-1.3-.1-2.2-.1-2.6 0-4.3 1.5-4.3 4.3v2.3h-3V13h3v8" />
    </svg>
  );
}

const CAJA = 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center';

/** Sin `url` todavia es solo el simbolo; con ella, un enlace en pestana nueva. */
function Red({ nombre, url, Icono, iconClassName, className }) {
  if (!url) {
    return (
      <span className={`${CAJA} ${className}`} aria-hidden="true">
        <Icono className={iconClassName} />
      </span>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={nombre}
      data-cursor="hover"
      className={`${CAJA} transition-colors hover:text-ember ${className}`}
    >
      <Icono className={iconClassName} />
    </a>
  );
}

/** Instagram, YouTube y Facebook, en fila o en columna segun `className`. */
export default function Redes({ className = '', iconClassName = 'h-5 w-5', colorClassName = '' }) {
  return (
    <div className={`flex items-center ${className}`}>
      <InstagramLink iconClassName={iconClassName} className={colorClassName} />
      <Red nombre="YouTube" url={YOUTUBE.url} Icono={YoutubeIcon} iconClassName={iconClassName} className={colorClassName} />
      <Red nombre="Facebook" url={FACEBOOK.url} Icono={FacebookIcon} iconClassName={iconClassName} className={colorClassName} />
    </div>
  );
}
