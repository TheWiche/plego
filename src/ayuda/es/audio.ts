// Lo que se busca y se pregunta de cada herramienta: título y descripción para los buscadores, y preguntas frecuentes.
import type { Ayudas } from '../tipos';
export default {
  'a-cortar': { t: 'Cortar audio y MP3 gratis online', d: 'Corta canciones, notas de voz y grabaciones, también trozos de en medio, y escúchalas antes de guardar. Gratis y sin subir el archivo.', q: [
    ['¿Cómo corto un MP3?', 'Suelta el archivo, marca dónde empieza y dónde acaba lo que quieres y descárgalo. Lo oyes ya cortado antes de guardar.'],
    ['¿Puedo quitar un trozo del medio?', 'Sí. Corta a los dos lados de lo que sobra y pliega ese trozo: lo demás queda unido.'],
    ['¿Se pierde calidad al cortar?', 'No, si eliges «Sin recomprimir». El audio se copia tal cual y solo cambia su duración.'],
    ['¿Puedo cortar notas de voz de WhatsApp?', 'Sí, abre los OPUS y OGG de WhatsApp y puedes guardarlos en MP3.'],
  ] },
  'a-unir': { t: 'Unir audios y MP3 gratis en uno solo', d: 'Junta canciones, notas de voz y grabaciones en un solo archivo, con pausas o mezcla suave. Gratis, sin límite y sin subirlos.', q: [
    ['¿Cómo junto varios MP3 en uno?', 'Suelta los archivos, ponlos en orden y descarga el resultado como un único audio.'],
    ['¿Puedo unir audios de formatos distintos?', 'Sí. Mezcla MP3, WAV, M4A, OGG, notas de voz y hasta el sonido de un vídeo.'],
    ['¿Cómo hago que una canción pase a la otra sin corte?', 'Elige la mezcla suave y di cuántos segundos: el final de una se funde con el principio de la siguiente.'],
    ['¿Por qué un audio suena más alto que otro?', 'Porque se grabaron a niveles distintos. Activa «Mismo volumen» y Plego los iguala.'],
  ] },
  'a-silencios': { t: 'Quitar silencios de un audio gratis', d: 'Borra las pausas y los huecos de una grabación de forma automática y acorta pódcast, clases y reuniones. Gratis y sin subir el audio.', q: [
    ['¿Cómo quito los silencios de un audio automáticamente?', 'Suelta la grabación: Plego marca las pausas, te dice cuánto tiempo ahorras y descargas el audio sin ellas.'],
    ['¿Quedará la voz atropellada?', 'No si dejas un poco de aire entre frases. Puedes decidir cuánto y escucharlo antes.'],
    ['¿Qué hago si no detecta las pausas?', 'Suele pasar cuando hay ruido de fondo. Sube el listón de lo que se considera silencio, o limpia antes el ruido.'],
    ['¿Sirve para pódcast?', 'Sí, es de lo que más tiempo ahorra al montar una entrevista.'],
  ] },
  'a-tono': { t: 'Crear tono de llamada gratis: iPhone y Android', d: 'Convierte una canción en tono de llamada en M4R para iPhone o MP3 para Android. Gratis, con fundido y sin subir la canción.', q: [
    ['¿Cómo hago un tono de llamada con una canción?', 'Suelta la canción, elige el momento que quieres y descarga el tono para tu teléfono.'],
    ['¿Cómo pongo un tono M4R en el iPhone?', 'Pásalo al iPhone y ábrelo con GarageBand para usarlo como tono, o arrástralo desde el Finder o iTunes con el teléfono conectado al ordenador.'],
    ['¿Cuánto puede durar un tono?', 'En iPhone, hasta 30 segundos para llamadas. En Android no hay un límite estricto.'],
    ['¿Cómo lo pongo en Android?', 'Descarga el MP3 y elígelo en Ajustes, Sonido, Tono de llamada.'],
  ] },
  'a-grabar': { t: 'Grabar audio online gratis con el micrófono', d: 'Graba tu voz desde el navegador, haz varias tomas y guárdalas en MP3 o WAV. Gratis, sin límite de tiempo y sin subir nada.', q: [
    ['¿Cómo grabo mi voz en el ordenador?', 'Pulsa grabar y permite el micrófono. Al terminar, escucha la toma, recórtala si hace falta y descárgala.'],
    ['¿Se sube la grabación a internet?', 'No. Se queda en tu dispositivo hasta que la descargas o la borras.'],
    ['¿Hay un tiempo máximo?', 'No. En grabaciones muy largas, manda la memoria del dispositivo.'],
    ['¿Por qué no me deja usar el micrófono?', 'Seguramente se negó el permiso. Pulsa el candado junto a la dirección, permite el micrófono y vuelve a cargar la página.'],
  ] },
  'a-texto': { t: 'Transcribir audio a texto gratis', d: 'Convierte notas de voz, entrevistas y clases en texto o en subtítulos SRT. Gratis, sin límite de minutos y sin subir la grabación.', q: [
    ['¿Cómo transcribo un audio a texto?', 'Suelta el archivo y espera a que Plego lo escuche. Después corrige lo que quieras y descarga el texto, un Word o los subtítulos.'],
    ['¿Puedo pasar a texto una nota de voz de WhatsApp?', 'Sí. Comparte la nota, guárdala en el teléfono y ábrela aquí. Lee el formato OPUS que usa WhatsApp.'],
    ['¿Qué idiomas entiende?', 'Decenas, entre ellos español, inglés, portugués, francés, italiano, alemán y catalán. Reconoce el idioma solo.'],
    ['¿Cuánto se equivoca?', 'Con voz clara, poco. Con ruido, varias personas a la vez o acentos muy marcados conviene repasar; el modo preciso falla menos.'],
  ] },
  'a-volumen': { t: 'Subir el volumen de un audio gratis', d: 'Aumenta el volumen de un MP3 o de una grabación floja sin que distorsione, o iguala varios audios. Gratis y sin subir los archivos.', q: [
    ['¿Cómo subo el volumen de un MP3?', 'Suelta el archivo y elige «Que se oiga bien», o sube los decibelios a mano. Compáralo y descarga.'],
    ['¿Se distorsiona al subirlo mucho?', 'No: Plego frena los picos justo antes de que saturen.'],
    ['¿Puedo poner varios audios al mismo nivel?', 'Sí. Suéltalos juntos y saldrán todos con el mismo volumen percibido.'],
    ['¿Cómo igualo a dos personas en una entrevista?', 'Usa «Igualar voces»: sube a quien habla lejos del micrófono y baja a quien está cerca.'],
  ] },
  'a-ruido': { t: 'Quitar ruido de fondo de un audio gratis', d: 'Limpia tráfico, viento, ventiladores y zumbidos de una grabación y deja la voz clara. Gratis, con antes y después, y sin subir el audio.', q: [
    ['¿Cómo quito el ruido de fondo de una grabación?', 'Suelta el audio y elige «Salvar la voz». Compara el antes y el después y ajusta la fuerza.'],
    ['¿Funciona con música?', 'Para música usa «Ruido constante», que quita el soplido o el zumbido sin tocar los instrumentos.'],
    ['¿Puede quitar otras voces?', 'No bien del todo: las voces de fondo se parecen demasiado a la principal. Baja las lejanas, pero no las borra.'],
    ['¿Por qué la voz suena metálica?', 'Por limpiar de más. Baja la fuerza un poco: mejor un resto de ruido que una voz rara.'],
  ] },
  'a-velocidad': { t: 'Cambiar la velocidad y el tono de un audio', d: 'Acelera o ralentiza un audio sin cambiar la voz, o súbelo y bájalo de tono. Gratis, para estudiar, cantar o tocar. Sin subir el archivo.', q: [
    ['¿Cómo acelero un audio sin que cambie la voz?', 'Mueve la velocidad y deja el tono en cero. Una hora de clase a 1,5× dura 40 minutos y la voz suena normal.'],
    ['¿Cómo bajo una canción de tono para cantarla?', 'Cambia el tono en semitonos: prueba con −2 y sigue hasta que te resulte cómoda. La duración no cambia.'],
    ['¿Puedo ralentizar una canción para aprenderla?', 'Sí. A 0,75× se oyen bien las notas y la afinación es la misma.'],
    ['¿Cómo hago voz de ardilla?', 'Usa «Como una cinta» y acelera: al ir más rápido, también suena más agudo.'],
  ] },
  'a-convertir': { t: 'Convertir audio gratis a MP3, WAV, M4A u OGG', d: 'Pasa M4A, WAV, OPUS, OGG, FLAC, WMA o AMR a MP3 y a otros formatos. Muchos a la vez, gratis y sin subir tus archivos.', q: [
    ['¿Cómo convierto un M4A a MP3?', 'Suelta el archivo, elige MP3 y descárgalo. Puedes convertir muchos a la vez.'],
    ['¿Cómo paso una nota de voz de WhatsApp a MP3?', 'Guarda la nota (es un archivo OPUS u OGG), suéltala aquí y elige MP3.'],
    ['¿Qué formato me conviene?', 'MP3 para compartir, WAV para editar, FLAC para guardar música sin pérdida y M4A para Apple.'],
    ['¿Mejora el sonido al pasar de MP3 a WAV?', 'No. El WAV pesa más, pero no recupera lo que el MP3 ya quitó.'],
  ] },
  'a-comprimir': { t: 'Comprimir audio y MP3 gratis', d: 'Reduce el peso de un MP3, un WAV o una grabación, o pide un máximo en MB. Gratis, varios a la vez y sin subirlos.', q: [
    ['¿Cómo hago que un audio pese menos?', 'Suéltalo y elige cuánto apretar. Verás el peso final antes de descargar.'],
    ['¿Cómo envío un audio largo por correo?', 'Pide un peso máximo, por ejemplo 20 MB, y Plego calcula la calidad que cabe.'],
    ['¿Se nota la diferencia?', 'En la voz, casi nada. En la música empieza a notarse por debajo de 128 kbps.'],
    ['¿Qué pesa menos, WAV o MP3?', 'MP3: un WAV puede pesar diez veces más con la misma duración.'],
  ] },
  'a-video': { t: 'Convertir vídeo a MP3 gratis: MP4 a MP3', d: 'Saca el audio de un vídeo MP4, MOV, MKV o WebM y guárdalo en MP3. Gratis, sin límite de tamaño y sin subir el vídeo.', q: [
    ['¿Cómo paso un vídeo MP4 a MP3?', 'Suelta el vídeo, elige MP3 y descarga el sonido. No hace falta instalar ningún programa.'],
    ['¿Puedo sacar solo una parte del sonido?', 'Sí: conviértelo y ábrelo después en Cortar audio.'],
    ['¿Cómo lo saco sin perder calidad?', 'Elige «Tal cual»: se copia el sonido original del vídeo, sin recomprimir, en unos segundos.'],
    ['¿Puedo pegar un enlace de YouTube?', 'No. Plego trabaja con los archivos que ya tienes en tu dispositivo.'],
  ] },
} satisfies Ayudas as Ayudas;
