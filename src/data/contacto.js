/** Datos de contacto del estudio: un solo lugar para cambiarlos. */
export const EMAIL = 'contraluz.studio.arq@gmail.com';

// El formulario de Cotizar envia por FormSubmit (formsubmit.co), sin servidor
// propio. El primer envio le llega a EMAIL como un correo de activacion: hasta
// que el estudio lo confirma, los mensajes no se entregan. Despues, FormSubmit
// da un codigo que puede reemplazar el correo en esta direccion.
export const FORMULARIO = `https://formsubmit.co/ajax/${EMAIL}`;

export const INSTAGRAM = {
  url: 'https://www.instagram.com/contraluz.arq/',
  usuario: '@contraluz.arq',
};

// wa.me abre el chat directo: el numero va con indicativo, sin + ni espacios.
export const WHATSAPP = {
  url: 'https://wa.me/573126122976',
  numero: '+57 312 612 2976',
};
/** Abre el chat con `texto` ya escrito; la persona lo revisa y lo envia. */
export const chatWhatsApp = (texto) => `${WHATSAPP.url}?text=${encodeURIComponent(texto)}`;

// Sin enlace todavia: con la `url` puesta, el icono aparece solo.
export const YOUTUBE = { url: '' };
export const FACEBOOK = { url: '' };
