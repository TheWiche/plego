// Lo que se busca y se pregunta de cada herramienta: título y descripción para los buscadores, y preguntas frecuentes.
import type { Ayudas } from '../tipos';
export default {
  'c-cv': { t: 'Crear currículum gratis y descargarlo en PDF', d: 'Haz tu hoja de vida con plantillas que se acomodan solas y descárgala en PDF. Gratis, sin registro, sin marca de agua y sin enviar tus datos.', q: [
    ['¿Cómo hago un currículum gratis?', 'Elige una plantilla, cambia los datos de muestra por los tuyos y descarga el PDF. No hay que registrarse ni pagar al final.'],
    ['¿Lo leen los filtros automáticos (ATS)?', 'Sí. El PDF lleva texto de verdad, no una imagen. Para esos filtros, elige una plantilla sencilla y usa las palabras de la oferta.'],
    ['¿Una página o dos?', 'Una si tienes menos de diez años de experiencia. Si no cabe, Plego ajusta la letra un poco y, si hace falta, sigue en la segunda.'],
    ['¿Dónde se guardan mis datos?', 'Solo en este dispositivo. Puedes volver y seguir editando, y borrarlo cuando quieras.'],
  ] },
  'c-factura': { t: 'Crear factura gratis en PDF, también presupuestos', d: 'Haz facturas, presupuestos y recibos con impuestos y totales calculados. Gratis, en dieciséis monedas, sin registro y en PDF.', q: [
    ['¿Cómo hago una factura gratis?', 'Elige una plantilla, escribe tus datos, los del cliente y los conceptos. Plego calcula impuestos y total, y la descargas en PDF.'],
    ['¿Qué datos debe llevar una factura?', 'Lo habitual: número, fecha, datos fiscales de las dos partes, conceptos, base, impuestos y total. Comprueba lo que exige tu país.'],
    ['¿Sirve como factura electrónica?', 'No. Es un PDF para enviar o imprimir. Si en tu país es obligatoria la factura electrónica, hay que emitirla con el sistema oficial.'],
    ['¿Puedo hacer un presupuesto o una cuenta de cobro?', 'Sí, cambia el tipo de documento y el título se adapta.'],
  ] },
  'c-presentacion': { t: 'Crear presentaciones gratis online con plantilla', d: 'Haz una presentación con plantillas que se diseñan solas, preséntala en pantalla o descárgala en PDF. Gratis y sin registro.', q: [
    ['¿Cómo hago una presentación rápida?', 'Elige un estilo, escribe las ideas de cada diapositiva y su forma. Plego se encarga de colocarlo todo.'],
    ['¿Puedo presentarla desde aquí?', 'Sí. «Presentar» la pone a pantalla completa y avanzas con las flechas o tocando.'],
    ['¿Se puede pasar a PowerPoint?', 'Descárgala en PDF y ábrela en PDF a PowerPoint: tendrás un PPTX editable.'],
    ['¿Cuántas diapositivas puedo hacer?', 'No hay un máximo fijado. Para una charla de diez minutos, unas diez suelen bastar.'],
  ] },
  'c-certificado': { t: 'Crear certificados y diplomas gratis en PDF', d: 'Haz diplomas con firma y sello, y saca uno para cada nombre de una lista. Gratis, sin registro y listos para imprimir.', q: [
    ['¿Cómo hago un diploma con muchos nombres?', 'Pega la lista en «Muchos de una vez», con un nombre por línea, y descarga un certificado para cada persona.'],
    ['¿Puedo añadir mi logo y la firma?', 'Sí, sube el logotipo y escribe el nombre y el cargo de quien firma.'],
    ['¿En qué papel lo imprimo?', 'En A4 o carta apaisado, mejor con un papel de 160 g o más.'],
    ['¿Sirve para un curso o un evento deportivo?', 'Sí, cambia el texto y elige el estilo que mejor le vaya.'],
  ] },
  'c-tarjeta': { t: 'Crear tarjetas de visita gratis para imprimir', d: 'Diseña tu tarjeta de presentación con anverso, reverso y código QR. Gratis, sin registro y con marcas de corte para la imprenta.', q: [
    ['¿Cómo hago una tarjeta de visita gratis?', 'Elige una plantilla, escribe tus datos y descarga el PDF para la imprenta o la hoja con varias para casa.'],
    ['¿Qué tamaño tiene una tarjeta?', '85 × 55 mm en Europa y en gran parte de América, y 89 × 51 mm en Estados Unidos. Están las dos.'],
    ['¿Qué hace el código QR?', 'Quien lo escanea puede guardar tu contacto en el teléfono. No depende de ninguna web, así que no caduca.'],
    ['¿Qué es el sangrado?', 'Unos milímetros de color de más alrededor, para que al cortar no quede un borde blanco. Actívalo si la mandas a imprenta.'],
  ] },
  'c-invitacion': { t: 'Crear invitaciones gratis: boda, cumpleaños', d: 'Haz invitaciones de boda, cumpleaños, bautizo o quinceañera para imprimir o mandar por WhatsApp. Gratis y sin registro.', q: [
    ['¿Cómo hago una invitación para WhatsApp?', 'Elige una plantilla, cambia los datos y pon el tamaño «Historia». Descárgala en PNG y compártela.'],
    ['¿Puedo ponerle una foto?', 'Sí, en las plantillas con foto, y también puedes añadirla en cualquier otra.'],
    ['¿Cómo la imprimo en casa?', 'Descárgala en PDF a su tamaño. En una hoja caben varias si eliges el formato pequeño.'],
    ['¿Qué texto pongo?', 'Quién invita, qué se celebra, fecha, hora, sitio y cómo confirmar. La muestra ya trae uno que puedes adaptar.'],
  ] },
  'c-cartel': { t: 'Crear carteles gratis online para imprimir', d: 'Haz carteles y pósteres de eventos, ofertas o anuncios en A3, A4 o carta. Gratis, con plantillas, sin registro y sin marca de agua.', q: [
    ['¿Cómo hago un cartel para imprimir?', 'Elige una plantilla, escribe el título y los datos y descárgalo en PDF. Se imprime nítido a cualquier tamaño.'],
    ['¿Puedo usarlo también en redes?', 'Sí. Cambia el tamaño a publicación o historia y el diseño se recoloca solo.'],
    ['¿Qué debe tener un buen cartel?', 'Un título que se lea de lejos y pocos datos: qué, cuándo, dónde y cuánto cuesta.'],
    ['¿Puedo poner mis fotos y mi logo?', 'Sí, las subes desde tu dispositivo y no se envían a ningún servidor.'],
  ] },
  'c-menu': { t: 'Crear carta de restaurante gratis en PDF', d: 'Haz la carta o el menú del día de tu restaurante con precios bien alineados y código QR. Gratis, para imprimir o enseñar en el móvil.', q: [
    ['¿Cómo hago la carta de mi restaurante?', 'Escribe cada plato en una línea con su precio, elige el estilo y descárgala en PDF para imprimir.'],
    ['¿Cómo hago una carta con código QR?', 'Sube el PDF a tu web o a tus redes, y añade al diseño un QR con esa dirección.'],
    ['¿Puedo cambiar los precios más adelante?', 'Sí. El diseño se queda guardado en tu dispositivo: lo abres, cambias el precio y descargas otra vez.'],
    ['¿Se pueden indicar los alérgenos?', 'Sí, en la descripción de cada plato o en el pie de la carta.'],
  ] },
  'c-publicacion': { t: 'Crear publicaciones para Instagram gratis', d: 'Diseña publicaciones para Instagram y Facebook con plantillas listas y tus fotos. Gratis, sin registro y sin marca de agua.', q: [
    ['¿Cómo hago un post para Instagram?', 'Elige una idea, cambia el texto y la foto y descárgala en PNG o JPG, ya con el tamaño que toca.'],
    ['¿Qué medidas usa Instagram?', '1080 × 1350 en vertical y 1080 × 1080 en cuadrado. La vertical ocupa más pantalla.'],
    ['¿Puedo usar siempre mis colores y mi logo?', 'Sí. Prepáralo una vez y duplica el diseño para cada publicación nueva.'],
    ['¿Lleva marca de agua?', 'No, ni hay plantillas de pago.'],
  ] },
  'c-historia': { t: 'Crear historias para Instagram gratis', d: 'Haz historias y estados verticales de 1080 × 1920 con plantillas y tus fotos. Gratis, sin registro y listas para compartir desde el móvil.', q: [
    ['¿Qué tamaño tiene una historia de Instagram?', '1080 × 1920 píxeles, proporción 9:16. Vale también para estados de WhatsApp, TikTok y Shorts.'],
    ['¿Cómo la subo desde el móvil?', 'Pulsa «Compartir» y elige la aplicación, o descárgala y ábrela desde la galería.'],
    ['¿Por qué hay espacio vacío arriba y abajo?', 'Porque ahí Instagram pone tu nombre y los botones. Así no tapan nada importante.'],
    ['¿Puedo usar mis propias fotos?', 'Sí, y encuadrarlas con dos toques.'],
  ] },
  'c-libre': { t: 'Diseñar online gratis en un lienzo en blanco', d: 'Empieza un diseño de cero con textos, fotos, formas y adornos en más de veinte tamaños. Gratis, sin registro y sin marca de agua.', q: [
    ['¿Qué puedo diseñar aquí?', 'Miniaturas de YouTube, portadas, pegatinas, anuncios, etiquetas o lo que se te ocurra, en más de veinte tamaños.'],
    ['¿Es una alternativa a Canva?', 'Para diseños rápidos, sí: es gratis, no pide cuenta y nada sale de tu dispositivo. No tiene trabajo en equipo ni un banco de fotos.'],
    ['¿Puedo descargar con fondo transparente?', 'Sí, en PNG. Es lo que necesitas para un logotipo o una pegatina.'],
    ['¿Puedo seguir en otro dispositivo?', 'Sí. Guarda el proyecto como archivo .plego y ábrelo en el otro.'],
  ] },
} satisfies Ayudas as Ayudas;
