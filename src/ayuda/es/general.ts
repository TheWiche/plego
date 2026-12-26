// Lo que se busca y se pregunta de cada herramienta: título y descripción para los buscadores, y preguntas frecuentes.
import type { Ayudas } from '../tipos';
export default {
  'general': { t: 'Herramientas online gratis: PDF, fotos, vídeo y audio', d: 'Más de 80 herramientas gratis para PDF, imágenes, audio, vídeo y diseños. Sin registro, sin marca de agua y sin subir tus archivos.', q: [
    ['¿Plego es gratis de verdad?', 'Sí. Todas las herramientas son gratis, sin registro, sin marca de agua y sin un número máximo de usos al día.'],
    ['¿Mis archivos se suben a internet?', 'No. Se abren y se guardan dentro de tu navegador. Las pocas cosas que necesitan red, como abrir una página web por su dirección, te lo dicen antes.'],
    ['¿Tengo que instalar algo?', 'No. Funciona en el navegador de Windows, Mac, Linux, Android, iPhone y iPad. Si quieres, puedes instalarlo como una aplicación.'],
    ['¿Hay un tamaño máximo de archivo?', 'Plego no pone ninguno. El límite es la memoria de tu dispositivo: un ordenador puede con archivos más grandes que un teléfono.'],
    ['¿Funciona sin conexión?', 'Sí, después de la primera visita. Los motores más grandes se descargan la primera vez que los usas y se quedan guardados.'],
    ['¿Puedo usarlo en el trabajo?', 'Sí, también con fines comerciales. Como los documentos no salen del equipo, es cómodo para contratos, nóminas o datos de clientes.'],
  ] },
  'docs': { t: 'Herramientas PDF gratis, sin subir tus archivos', d: 'Une, divide, comprime, convierte, edita, firma y traduce PDF. 33 herramientas gratis, sin registro y sin que tus archivos salgan de tu dispositivo.', q: [
    ['¿Qué puedo hacer con un PDF aquí?', 'Unirlo, dividirlo, comprimirlo, editarlo, firmarlo, traducirlo, protegerlo y pasarlo a Word, Excel, PowerPoint o imagen, y al revés.'],
    ['¿Es seguro para documentos privados?', 'Sí. El PDF se abre en tu navegador y no viaja a ningún servidor. Puedes comprobarlo desconectando internet y usando la herramienta.'],
    ['¿Es una alternativa a iLovePDF o Smallpdf?', 'Hace las mismas tareas, con una diferencia: aquí los archivos no se suben. Tampoco hay límites diarios ni versión de pago.'],
    ['¿Puedo repetir los mismos pasos con muchos archivos?', 'Sí. En Flujos encadenas varias herramientas, por ejemplo unir, comprimir y numerar, y las lanzas de una vez.'],
  ] },
  'img': { t: 'Herramientas de imagen gratis y sin subir fotos', d: 'Comprime, redimensiona, recorta, convierte, amplía y quita el fondo de tus fotos. Gratis, sin registro y sin subir ninguna imagen.', q: [
    ['¿Puedo tratar muchas fotos de una vez?', 'Sí. Casi todas las herramientas aceptan tandas y entregan el resultado en un ZIP.'],
    ['¿Abre fotos HEIC del iPhone y RAW de cámara?', 'Sí, además de JPG, PNG, WebP, AVIF, GIF, TIFF, SVG, BMP y PSD.'],
    ['¿Se quedan con mis fotos?', 'No. Nunca llegan a un servidor: el trabajo lo hace tu propio dispositivo, también el que usa inteligencia artificial.'],
    ['¿Las imágenes salen con marca de agua?', 'No, solo si tú la pones.'],
  ] },
  'audio': { t: 'Herramientas de audio gratis y online', d: 'Corta, une, convierte, graba, limpia y transcribe audio desde el navegador. Gratis, sin registro y sin subir tus grabaciones.', q: [
    ['¿Qué formatos de audio abre?', 'MP3, M4A, WAV, OGG, OPUS, FLAC, AAC, WMA, AMR, AIFF y el sonido de los vídeos.'],
    ['¿Puedo editar notas de voz de WhatsApp?', 'Sí: cortarlas, unirlas, pasarlas a MP3, subirles el volumen o convertirlas en texto.'],
    ['¿Mis grabaciones son privadas?', 'Sí. No se envían a ningún sitio, tampoco para pasarlas a texto.'],
    ['¿Funciona en el móvil?', 'Sí, en Android y en iPhone, sin instalar aplicaciones.'],
  ] },
  'video': { t: 'Herramientas de vídeo gratis, sin subir nada', d: 'Corta, une, comprime, convierte, subtitula y graba vídeo en el navegador. Gratis, sin marca de agua y sin subir tus vídeos.', q: [
    ['¿Hace falta un ordenador potente?', 'No para cortar, girar o quitar el sonido, que son inmediatos. Comprimir o subtitular vídeos largos sí agradece un equipo reciente.'],
    ['¿Los vídeos salen con marca de agua?', 'No, y tampoco hay límite de duración.'],
    ['¿Por qué es más rápido que otras webs?', 'Porque no hay que subir el vídeo ni volver a bajarlo: se trabaja directamente en tu dispositivo.'],
    ['¿Qué navegador va mejor?', 'Chrome y Edge son los que más formatos leen. En iPhone, usa Safari con una versión reciente de iOS.'],
  ] },
  'crear': { t: 'Crear diseños gratis: CV, facturas, carteles', d: 'Currículums, facturas, tarjetas, invitaciones, carteles y publicaciones con 82 plantillas. Gratis, sin registro y sin marca de agua.', q: [
    ['¿Las plantillas son gratis?', 'Todas, sin versión de pago y sin marca de agua. Puedes usarlas también en tu negocio.'],
    ['¿Necesito saber de diseño?', 'No. Escribes tus datos y la plantilla se recoloca sola para que todo quede en su sitio.'],
    ['¿Dónde se guardan mis diseños?', 'En este dispositivo. Para llevarlos a otro, descarga el proyecto como archivo .plego.'],
    ['¿En qué formatos se descarga?', 'En PDF para imprimir, y en PNG o JPG para compartir.'],
  ] },
} satisfies Ayudas as Ayudas;
