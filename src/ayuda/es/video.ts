// Lo que se busca y se pregunta de cada herramienta: título y descripción para los buscadores, y preguntas frecuentes.
import type { Ayudas } from '../tipos';
export default {
  'v-cortar': { t: 'Cortar vídeo gratis online y sin marca de agua', d: 'Recorta el principio, el final o trozos de en medio de un vídeo. Gratis, en segundos, sin marca de agua y sin subir el archivo.', q: [
    ['¿Cómo corto un vídeo sin perder calidad?', 'Suéltalo, marca los cortes y elige «Al instante»: la imagen se copia tal cual y termina en segundos.'],
    ['¿Puedo quitar un trozo del medio?', 'Sí. Corta a ambos lados y pliega lo que sobra; el resto queda unido.'],
    ['¿Hay un límite de tamaño?', 'Plego no pone ninguno y el vídeo no se sube, así que no hay esperas de carga. Con archivos muy grandes va mejor en el ordenador.'],
    ['¿Funciona en el móvil?', 'Sí, en Chrome para Android y en Safari para iPhone con versiones recientes.'],
  ] },
  'v-unir': { t: 'Unir vídeos gratis y sin marca de agua', d: 'Junta varios vídeos en uno, aunque midan distinto, con fundidos y el mismo volumen. Gratis, sin registro y sin subirlos.', q: [
    ['¿Cómo junto varios vídeos en uno?', 'Suelta los clips, arrástralos hasta dejarlos en orden, míralos seguidos y descarga el MP4.'],
    ['¿Puedo unir vídeos verticales y horizontales?', 'Sí. Elige el formato final y los que no encajen se rellenan con el fondo difuminado o con un color.'],
    ['¿Se pueden poner transiciones?', 'Sí, un fundido en el que se mezclan la imagen y el sonido de un clip con los del siguiente.'],
    ['¿Sale con marca de agua?', 'No, nunca.'],
  ] },
  'v-velocidad': { t: 'Cámara lenta o rápida: cambiar velocidad de vídeo', d: 'Acelera un vídeo hasta 8× o ponlo a cámara lenta, con la voz natural. Gratis, sin marca de agua y sin subir el archivo.', q: [
    ['¿Cómo acelero un vídeo?', 'Suéltalo, elige la velocidad y mira cómo queda. A 2× dura la mitad.'],
    ['¿Cómo hago cámara lenta?', 'Baja la velocidad a 0,5× o a 0,25×. Quedará más fluida si grabaste a 60 o 120 imágenes por segundo.'],
    ['¿La voz sonará aguda?', 'No si dejas «Mantener el tono». Quítalo si buscas el efecto ardilla.'],
    ['¿Cómo hago un vídeo tipo timelapse?', 'Graba normal y ponlo a 8×, sin sonido o con música encima.'],
  ] },
  'v-encuadre': { t: 'Recortar vídeo a vertical gratis: TikTok y Reels', d: 'Pasa un vídeo horizontal a 9:16, cuadrado o a la medida que quieras, o quita bordes negros. Gratis y sin marca de agua.', q: [
    ['¿Cómo convierto un vídeo horizontal en vertical?', 'Elige 9:16 y mueve el recuadro hasta donde esté lo importante. Si no quieres perder nada, usa «Se ve entero» con el fondo difuminado.'],
    ['¿Qué medida pide TikTok?', '9:16, es decir, 1080 × 1920 píxeles. Es la misma para Reels, Shorts e historias.'],
    ['¿Cómo quito las barras negras?', 'Elige «Libre» y ajusta el recuadro a la imagen de verdad.'],
    ['¿Pierde calidad?', 'Muy poca. Se vuelve a comprimir porque cambia la imagen, con calidad alta.'],
  ] },
  'v-girar': { t: 'Girar un vídeo gratis y guardarlo derecho', d: 'Rota un vídeo 90° o 180° o dale la vuelta como en un espejo. Gratis, en segundos, varios a la vez y sin subirlos.', q: [
    ['¿Cómo giro un vídeo que se grabó de lado?', 'Suéltalo y pulsa girar hasta que quede derecho. Descárgalo y ya se verá así en todas partes.'],
    ['¿Se pierde calidad?', 'Al girar un MP4 o un MOV, ninguna: solo cambia la orientación guardada. El espejo sí vuelve a comprimir la imagen.'],
    ['¿Cómo arreglo un vídeo con el texto al revés?', 'Usa «Espejo». Es lo típico de la cámara de delante.'],
    ['¿Puedo girar varios a la vez?', 'Sí, todos de golpe o cada uno por su lado.'],
  ] },
  'v-marca': { t: 'Poner marca de agua o logo a un vídeo gratis', d: 'Añade tu logotipo o un texto a uno o varios vídeos y elige sitio, tamaño y transparencia. Gratis y sin subir los archivos.', q: [
    ['¿Cómo pongo mi logo en un vídeo?', 'Suelta el vídeo, añade el logo y arrástralo a su esquina. Un PNG con fondo transparente queda mejor.'],
    ['¿Puedo poner un texto fijo?', 'Sí, por ejemplo tu cuenta o tu web, con la letra y el color que quieras.'],
    ['¿Puedo marcar muchos vídeos de una vez?', 'Sí. La marca guarda la proporción en todos aunque midan distinto.'],
    ['¿Añade Plego su propia marca?', 'No, solo sale la tuya.'],
  ] },
  'v-subtitulos': { t: 'Subtitular vídeos gratis y en automático', d: 'Crea subtítulos automáticos, corrígelos y ponlos en la imagen o descarga el SRT. Gratis, sin límite de minutos y sin subir el vídeo.', q: [
    ['¿Cómo pongo subtítulos a un vídeo automáticamente?', 'Suelta el vídeo y pulsa escuchar. Plego escribe cada frase con su tiempo; tú corriges, eliges el estilo y descargas.'],
    ['¿Qué es un archivo SRT?', 'Un texto con las frases y sus tiempos. YouTube, VLC y muchas teles lo aceptan junto al vídeo.'],
    ['¿Puedo pegar mis propios subtítulos?', 'Sí. Abre tu SRT o VTT, ajústalo y déjalo grabado en la imagen.'],
    ['¿En qué idiomas funciona?', 'En decenas, como español, inglés, portugués o francés. Escribe en el idioma que se habla en el vídeo.'],
  ] },
  'v-sonido': { t: 'Quitar el sonido de un vídeo o ponerle música', d: 'Silencia un vídeo, añade música de fondo o cambia el audio. Gratis, sin perder calidad de imagen y sin subir el archivo.', q: [
    ['¿Cómo quito el sonido a un vídeo?', 'Suéltalo, elige dejarlo mudo y descarga. La imagen no se toca, así que termina en segundos.'],
    ['¿Cómo pongo música de fondo a un vídeo?', 'Añade tu canción y ajusta su volumen por debajo de la voz. Se repite hasta el final y se apaga con suavidad.'],
    ['¿Puedo cambiar el audio por otro?', 'Sí, elige sustituir el sonido y suelta el audio nuevo.'],
    ['¿Puedo usar cualquier canción?', 'Técnicamente sí, pero si vas a publicarlo necesitas permiso o música libre; las redes suelen silenciar el resto.'],
  ] },
  'v-grabar': { t: 'Grabar pantalla gratis online, sin instalar nada', d: 'Graba la pantalla, una pestaña o la cámara con sonido, corta lo que sobre y guárdalo en MP4. Gratis, sin límite y sin marca de agua.', q: [
    ['¿Cómo grabo la pantalla del ordenador?', 'Pulsa grabar, elige si quieres una pestaña, una ventana o toda la pantalla y dale a parar al terminar.'],
    ['¿Cómo grabo también el sonido?', 'Marca «Compartir audio» en la ventana del navegador. Puedes añadir el micrófono para explicar lo que haces.'],
    ['¿Puedo grabar la pantalla del móvil?', 'Desde el navegador no, porque los teléfonos no lo permiten. Usa la grabadora que trae Android o iPhone y corta después el vídeo aquí.'],
    ['¿Hay límite de tiempo?', 'No lo pone Plego. En grabaciones muy largas, manda la memoria de tu equipo.'],
  ] },
  'v-fotogramas': { t: 'Sacar fotos de un vídeo gratis y en calidad', d: 'Captura el fotograma exacto de un vídeo o guarda una imagen cada pocos segundos en JPG o PNG. Gratis y sin subir el archivo.', q: [
    ['¿Cómo saco una foto de un vídeo con buena calidad?', 'Para el vídeo, avanza fotograma a fotograma hasta el más nítido y guárdalo. Sale al tamaño real del vídeo.'],
    ['¿Por qué sale borrosa?', 'Porque en ese instante había movimiento. Prueba con los fotogramas de al lado.'],
    ['¿Puedo sacar muchas fotos de golpe?', 'Sí, pide una cada cierto número de segundos y descárgalas en un ZIP.'],
    ['¿Es mejor que una captura de pantalla?', 'Sí: la captura depende del tamaño de tu pantalla y esto guarda los píxeles originales.'],
  ] },
  'v-comprimir': { t: 'Comprimir vídeo gratis: que pese menos', d: 'Reduce el peso de un vídeo para WhatsApp, correo o la web, o pide un máximo en MB. Gratis, sin marca de agua y sin subirlo.', q: [
    ['¿Cómo reduzco el tamaño de un vídeo?', 'Suéltalo, elige cuánto apretar y mira un segundo de muestra antes de empezar. Después descarga el MP4 ligero.'],
    ['¿Cómo hago que un vídeo quepa en WhatsApp?', 'Elige «Hasta un peso» y escribe el límite, por ejemplo 16 MB. Plego ajusta tamaño y calidad para que quepa.'],
    ['¿Se nota la pérdida de calidad?', 'Con la opción suave, casi nada. Los vídeos del móvil llevan mucho margen y suelen bajar a menos de la mitad.'],
    ['¿Cuánto tarda?', 'Depende de la duración y de tu equipo. Como no hay que subirlo ni bajarlo, suele ganar a las webs que usan un servidor.'],
  ] },
  'v-convertir': { t: 'Convertir vídeo a MP4 gratis: MOV, MKV, WebM', d: 'Pasa MOV, MKV, WebM o TS a MP4, y MP4 a otros formatos. Gratis, a menudo en segundos y sin subir el vídeo.', q: [
    ['¿Cómo convierto un MOV del iPhone a MP4?', 'Suéltalo y elige MP4. Muchas veces basta con cambiar el envoltorio, así que sale idéntico y en segundos.'],
    ['¿Se pierde calidad al convertir?', 'Si el vídeo de dentro ya vale para el formato nuevo, nada. Si hay que rehacerlo, Plego usa calidad alta.'],
    ['¿Por qué un vídeo MKV no se ve en la tele?', 'Por el envoltorio o por el tipo de vídeo que lleva. En MP4 se abre en casi cualquier aparato.'],
    ['¿Y si mi navegador no sabe leer el vídeo?', 'Plego te lo dice al abrirlo. Prueba con Chrome o Edge actualizados, que leen más tipos.'],
  ] },
  'v-gif': { t: 'Convertir vídeo a GIF gratis: MP4 a GIF', d: 'Crea un GIF animado con los segundos que quieras de un vídeo y elige tamaño y velocidad. Gratis, sin marca de agua y sin subirlo.', q: [
    ['¿Cómo hago un GIF de un vídeo?', 'Suelta el vídeo, elige unos segundos sobre la película y descárgalo como GIF.'],
    ['¿Por qué pesa tanto el GIF?', 'El formato es antiguo y guarda cada imagen casi entera. Acórtalo, baja el tamaño o reduce las imágenes por segundo.'],
    ['¿Cuánto debería durar?', 'Entre 2 y 4 segundos. Con «De ida y vuelta» el bucle no da saltos.'],
    ['¿El GIF tiene sonido?', 'No, el formato no lo admite. Si lo necesitas, comparte el vídeo en MP4.'],
  ] },
  'v-desde-gif': { t: 'Convertir GIF a MP4 gratis para Instagram', d: 'Pasa un GIF animado a vídeo MP4 para subirlo a Instagram, WhatsApp o verlo en la tele. Gratis, más ligero y sin subirlo a un servidor.', q: [
    ['¿Cómo subo un GIF a Instagram?', 'Conviértelo aquí a MP4 y súbelo como un vídeo normal. Instagram no anima los GIF que subes.'],
    ['¿Por qué convertirlo a vídeo?', 'Porque pesa mucho menos y se mueve en sitios que no aceptan GIF.'],
    ['¿Se repite solo como el GIF?', 'El MP4 se reproduce una vez, pero puedes pedir que se repita varias veces dentro del propio vídeo.'],
    ['¿Funciona con WebP animado?', 'Sí, igual que con un GIF.'],
  ] },
} satisfies Ayudas as Ayudas;
