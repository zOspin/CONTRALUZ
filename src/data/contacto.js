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

// WhatsApp del estudio, solo digitos con indicativo (ej. '573001234567'). Vacio:
// el boton de WhatsApp no aparece en Cotizar.
export const WHATSAPP = '';

// Sin enlace todavia: con la `url` puesta, el simbolo pasa a abrirla.
export const YOUTUBE = { url: '' };
export const FACEBOOK = { url: '' };
