import { EMAIL, WHATSAPP } from './contacto';

/**
 * TEXTOS LEGALES: terminos y politica de datos (Ley 1581 de 2012 y Decreto
 * 1074 de 2015, Colombia). En espanol y en ingles; los demas idiomas muestran
 * la version en ingles con un aviso.
 *
 * Es un borrador: el estudio debe confirmar los datos de RESPONSABLE y hacerlo
 * revisar por un abogado. Lo que quede vacio no se muestra. Si cambia un texto,
 * cambiar tambien VIGENCIA.
 */
export const RESPONSABLE = {
  nombre: 'CONTRA/LUZ',
  titular: 'Santiago Quintero Ospina, arquitecto',
  nit: '', // NIT o cedula del titular
  matricula: '', // matricula profesional (CPNAA)
  direccion: 'Urbanización Los Cabos, Medellín, Colombia',
};
export const VIGENCIA = '2026-12-29';

const R = RESPONSABLE;
const ficha = (es) =>
  [
    `${es ? 'Responsable' : 'Controller'}: ${R.nombre} (${es ? R.titular : R.titular.replace('arquitecto', 'architect')})`,
    R.nit && `NIT / C.C.: ${R.nit}`,
    R.matricula && `${es ? 'Matrícula profesional' : 'Professional license'}: ${R.matricula}`,
    `${es ? 'Domicilio' : 'Address'}: ${R.direccion}`,
    `${es ? 'Correo' : 'Email'}: ${EMAIL}`,
    `${es ? 'Teléfono' : 'Phone'}: ${WHATSAPP.numero}`,
  ].filter(Boolean);

/** Cada seccion: { h: titulo, p: [parrafos], l: [lista] }. */
export const LEGAL = {
  privacidad: {
    es: [
      { h: 'Quién responde por tus datos', l: ficha(true) },
      {
        h: 'Qué datos recogemos',
        p: ['Solo los que tú escribes en el formulario de Cotizar. La página no los guarda: los pone en un mensaje de WhatsApp que tú revisas y envías.'],
        l: ['Tu nombre y, al enviarnos el mensaje, tu número de WhatsApp.', 'El servicio que te interesa y lo que decidas contar de tu proyecto: tipo, área, ciudad, plazo y mensaje.', 'Tu autorización, que va escrita en el mismo mensaje.'],
      },
      { p: ['No pedimos datos sensibles ni datos de menores de edad. Por favor no los incluyas en el mensaje.'] },
      {
        h: 'Para qué los usamos',
        l: ['Responder tu solicitud y preparar una cotización.', 'Hacer seguimiento a esa conversación y, si llegamos a un acuerdo, al proyecto.', 'Cumplir obligaciones legales.'],
      },
      { p: ['No vendemos tus datos ni los usamos para publicidad de terceros.'] },
      {
        h: 'Quién más interviene',
        p: ['Para que la página funcione usamos proveedores que pueden tratar datos fuera de Colombia, solo para prestar su servicio:'],
        l: ['WhatsApp (Meta): recibe y entrega el mensaje de tu cotización, con sus propias políticas.', 'Google (Gmail): solo si nos escribes al correo del estudio.', 'Vercel: aloja la página y puede registrar datos técnicos de la visita, como la dirección IP.', 'Instagram: solo si tú abres ese enlace; allí aplican sus propias políticas.'],
      },
      { p: ['Al enviar el mensaje autorizas esa transmisión.'] },
      {
        h: 'Cuánto tiempo los guardamos',
        p: ['El tiempo necesario para atender tu solicitud y, si hay contrato, el que exija la ley. Después los eliminamos. Puedes pedir que los eliminemos antes.'],
      },
      {
        h: 'Tus derechos',
        l: ['Conocer, actualizar y corregir tus datos.', 'Pedir prueba de la autorización que nos diste.', 'Saber cómo los hemos usado.', 'Revocar la autorización o pedir que los eliminemos, si no hay un deber legal de conservarlos.', 'Consultarlos gratis.', 'Presentar una queja ante la Superintendencia de Industria y Comercio, después de haber hecho el reclamo ante nosotros.'],
      },
      {
        h: 'Cómo ejercerlos',
        p: [
          `Escribe a ${EMAIL} con tu nombre, lo que pides y un medio para responderte. El estudio se encarga de atenderlo.`,
          'Las consultas se responden en máximo 10 días hábiles, que pueden ampliarse 5 más. Los reclamos, en máximo 15 días hábiles, que pueden ampliarse 8 más. Si necesitamos la ampliación, te avisaremos el motivo.',
        ],
      },
      {
        h: 'Cookies',
        id: 'cookies',
        p: ['Esta página no usa cookies de publicidad ni de analítica. Solo guarda en tu navegador datos que no te identifican: el idioma que elegiste, si ya viste la animación de entrada y en qué punto de la página ibas. Puedes borrarlos desde la configuración del navegador.'],
      },
      { h: 'Seguridad', p: ['La página viaja cifrada (HTTPS) y limitamos el acceso a los mensajes al equipo del estudio. Ningún sistema es infalible: si ocurre un incidente que te afecte, te avisaremos y lo reportaremos a la autoridad.'] },
      { h: 'Cambios', p: ['Si esta política cambia, publicaremos aquí la nueva versión con su fecha.'] },
    ],
    en: [
      { h: 'Who is responsible for your data', l: ficha(false) },
      {
        h: 'What we collect',
        p: ['Only what you write in the quote form. The site does not store it: it places it in a WhatsApp message that you review and send.'],
        l: ['Your name and, when you send us the message, your WhatsApp number.', 'The service you are interested in and whatever you choose to share about your project: type, area, city, timing and message.', 'Your authorization, written in the same message.'],
      },
      { p: ['We do not ask for sensitive data or data about minors. Please do not include them in your message.'] },
      { h: 'What we use it for', l: ['To answer your request and prepare a quote.', 'To follow up on that conversation and, if we reach an agreement, on the project.', 'To meet legal obligations.'] },
      { p: ['We do not sell your data or use it for third-party advertising.'] },
      {
        h: 'Who else is involved',
        p: ['To run the site we use providers that may process data outside Colombia, only to provide their service:'],
        l: ['WhatsApp (Meta): receives and delivers your quote message, under its own policies.', 'Google (Gmail): only if you write to the studio email.', 'Vercel: hosts the site and may log technical data about the visit, such as the IP address.', 'Instagram: only if you open that link; its own policies apply there.'],
      },
      { p: ['By sending the message you authorize that transmission.'] },
      { h: 'How long we keep it', p: ['For as long as needed to handle your request and, if there is a contract, for as long as the law requires. Then we delete it. You can ask us to delete it sooner.'] },
      {
        h: 'Your rights',
        l: ['To know, update and correct your data.', 'To ask for proof of the authorization you gave us.', 'To know how we have used it.', 'To withdraw the authorization or ask for deletion, unless there is a legal duty to keep it.', 'To access it free of charge.', 'To file a complaint with the Colombian Superintendence of Industry and Commerce, after having made the claim to us.'],
      },
      {
        h: 'How to exercise them',
        p: [
          `Write to ${EMAIL} with your name, your request and a way to reply. The studio handles it.`,
          'Queries are answered within 10 business days, which may be extended by 5. Claims, within 15 business days, which may be extended by 8. If we need the extension we will tell you why.',
        ],
      },
      { h: 'Cookies', id: 'cookies', p: ['This site uses no advertising or analytics cookies. It only stores items in your browser that do not identify you: the language you chose, whether you have already seen the opening animation and where you were on the page. You can delete them in your browser settings.'] },
      { h: 'Security', p: ['The site travels encrypted (HTTPS) and access to the messages is limited to the studio team. No system is infallible: if an incident affects you, we will let you know and report it to the authority.'] },
      { h: 'Changes', p: ['If this policy changes, we will publish the new version here with its date.'] },
    ],
  },
  terminos: {
    es: [
      { h: 'Quiénes somos', l: ficha(true) },
      { h: 'Qué es esta página', p: ['Es el portafolio de CONTRA/LUZ y un medio para pedir una cotización. Al usarla aceptas estos términos. Si no estás de acuerdo, te pedimos no usarla.'] },
      {
        h: 'Las imágenes de los proyectos',
        p: [
          'Muchas imágenes son renders: representaciones digitales de un diseño. La obra terminada puede variar en materiales, colores, medidas, vegetación y entorno.',
          'En la categoría Visualización, CONTRA/LUZ realizó las imágenes; el diseño arquitectónico pertenece a la firma o persona que lo creó, salvo que la página del proyecto diga otra cosa.',
        ],
      },
      { h: 'Cotizaciones', p: ['Enviar el formulario no crea un contrato ni obliga a ninguna de las partes. Los precios, plazos y alcances solo son válidos en una propuesta escrita y aceptada por ambas partes.', 'La información de la página es general y no reemplaza un estudio técnico, estructural o legal de tu caso.'] },
      { h: 'Propiedad intelectual', p: ['La marca, los textos, los diseños, los videos, las imágenes y el código de esta página están protegidos por la ley colombiana de derechos de autor (Ley 23 de 1982) y los tratados internacionales. Pertenecen a CONTRA/LUZ o a sus titulares.', 'Puedes ver la página y compartir sus enlaces. Para copiar, modificar o usar el contenido con fines comerciales necesitas autorización escrita.', `Si crees que un contenido afecta tus derechos, escríbenos a ${EMAIL} y lo revisaremos.`] },
      { h: 'Uso correcto', l: ['No enviar información falsa ni hacerse pasar por otra persona.', 'No enviar mensajes masivos ni publicidad por el formulario.', 'No intentar dañar la página ni entrar a sistemas sin permiso.'] },
      { h: 'Enlaces a otros sitios', p: ['WhatsApp, Instagram y otros enlaces llevan a servicios de terceros, con sus propias condiciones. No respondemos por su contenido.'] },
      { h: 'Disponibilidad y responsabilidad', p: ['Cuidamos que la página funcione y esté al día, pero puede tener errores o interrupciones. Dentro de lo que permite la ley, no respondemos por daños causados por esas fallas. Nada aquí limita los derechos que la ley te da como consumidor.'] },
      { h: 'Datos personales', p: ['El uso de tus datos se explica en la Política de datos y cookies.'] },
      { h: 'Ley aplicable y cambios', p: ['Estos términos se rigen por las leyes de Colombia. Si hay un desacuerdo, primero buscaremos resolverlo directamente contigo. Si los términos cambian, publicaremos aquí la nueva versión con su fecha.'] },
    ],
    en: [
      { h: 'Who we are', l: ficha(false) },
      { h: 'What this site is', p: ['It is the CONTRA/LUZ portfolio and a way to ask for a quote. By using it you accept these terms. If you do not agree, please do not use it.'] },
      { h: 'The project images', p: ['Many images are renders: digital representations of a design. The finished building may differ in materials, colors, dimensions, planting and surroundings.', 'In the Visualization category, CONTRA/LUZ produced the images; the architectural design belongs to the firm or person who created it, unless the project page says otherwise.'] },
      { h: 'Quotes', p: ['Sending the form does not create a contract or bind either party. Prices, deadlines and scope are only valid in a written proposal accepted by both parties.', 'The information on the site is general and does not replace a technical, structural or legal study of your case.'] },
      { h: 'Intellectual property', p: ['The brand, texts, designs, videos, images and code of this site are protected by Colombian copyright law (Law 23 of 1982) and international treaties. They belong to CONTRA/LUZ or to their owners.', 'You may view the site and share its links. To copy, modify or use the content commercially you need written permission.', `If you believe any content affects your rights, write to ${EMAIL} and we will review it.`] },
      { h: 'Proper use', l: ['Do not send false information or impersonate anyone.', 'Do not send bulk messages or advertising through the form.', 'Do not try to damage the site or access systems without permission.'] },
      { h: 'Links to other sites', p: ['WhatsApp, Instagram and other links lead to third-party services with their own terms. We are not responsible for their content.'] },
      { h: 'Availability and liability', p: ['We take care to keep the site working and up to date, but it may have errors or interruptions. As far as the law allows, we are not liable for damage caused by those failures. Nothing here limits the rights the law gives you as a consumer.'] },
      { h: 'Personal data', p: ['The use of your data is explained in the Data and cookie policy.'] },
      { h: 'Governing law and changes', p: ['These terms are governed by the laws of Colombia. If there is a disagreement, we will first try to resolve it directly with you. If the terms change, we will publish the new version here with its date.'] },
    ],
  },
};
