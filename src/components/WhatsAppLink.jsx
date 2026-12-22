import { WHATSAPP } from '../data/contacto';

/** Icono de WhatsApp (trazo, hereda el color del texto). */
export function WhatsAppIcon({ className = 'h-5 w-5' }) {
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
      <path d="M3 21l1.65-4.8A9 9 0 1 1 8 19.4z" />
      <path d="M8.6 7.9c.3-.5 1-.6 1.3 0l.7 1.5c.1.3.1.6-.1.9l-.6.8a6 6 0 0 0 3 3l.8-.6c.3-.2.6-.2.9-.1l1.5.7c.6.3.5 1 0 1.3-.7.6-1.5.8-2.4.6-2.8-.7-5-2.9-5.7-5.7-.2-.9 0-1.7.6-2.4z" />
    </svg>
  );
}

/** Abre el chat de WhatsApp con el estudio, en pestana nueva. */
export default function WhatsAppLink({ className = '', iconClassName }) {
  return (
    <a
      href={WHATSAPP.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`WhatsApp ${WHATSAPP.numero}`}
      data-cursor="hover"
      className={`inline-flex min-h-[44px] min-w-[44px] items-center gap-3 transition-colors hover:text-ember ${className}`}
    >
      <WhatsAppIcon className={iconClassName} />
      <span>{WHATSAPP.numero}</span>
    </a>
  );
}
