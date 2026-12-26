// Herramientas de Plego Audio. Mismo contrato que el catálogo de documentos.
import type { Herramienta } from './catalogo.ts';
const S: Herramienta['acepta'] = ['audio', 'video'];
export const HERRAMIENTAS_AUDIO: Herramienta[] = [
  // ───────────── Cortar y unir
  {
    id: 'a-cortar', slug: 'audio/cortar-audio', nombre: 'Cortar audio', cat: 'tijera', corto: 'Quédate solo con el trozo que quieres',
    intro: 'Tu audio es una tira de papel: córtala por donde quieras y pliega lo que sobra. Lo oyes ya cortado antes de guardarlo.',
    accion: 'Guardar el corte', acepta: S, varios: false,
    pasos: ['Suelta tu audio o tu vídeo', 'Corta la tira y pliega lo que sobra', 'Descarga el resultado, junto o por trozos'],
    consejos: ['Cada trozo tiene una pestaña para plegarlo o desplegarlo: nada se pierde hasta guardar.', 'Si solo cortas, elige «Sin recomprimir» y no se pierde nada de calidad.', 'Con un vídeo, Plego trabaja con su sonido.'],
    claves: 'cortar recortar trocear partir dividir audio cancion mp3 musica trozo fragmento quitar parte principio final trim cut tijeras nota de voz', luego: ['a-tono', 'a-unir', 'a-volumen'],
  },
  {
    id: 'a-unir', slug: 'audio/unir-audios', nombre: 'Unir audios', cat: 'tijera', corto: 'Varias grabaciones, una sola pista',
    intro: 'Pega varios audios uno detrás de otro, en el orden que quieras, con una pausa o una mezcla suave entre ellos.',
    accion: 'Unir', acepta: S, varios: true,
    pasos: ['Suelta todos tus audios', 'Ponlos en orden y elige cómo se juntan', 'Descarga una sola pista'],
    consejos: ['Puedes mezclar formatos: una nota de voz, un MP3 y el sonido de un vídeo.', '«Mismo volumen» evita que uno suene flojo y el siguiente te asuste.', 'Con la mezcla, el final de uno se funde con el principio del siguiente.'],
    claves: 'unir juntar pegar combinar mezclar audios canciones mp3 notas de voz concatenar fusionar merge join crossfade varias', luego: ['a-silencios', 'a-volumen', 'a-comprimir'],
  },
  {
    id: 'a-silencios', slug: 'audio/quitar-silencios', nombre: 'Quitar silencios', cat: 'tijera', corto: 'Clases y reuniones sin esperas',
    intro: 'Plego encuentra las pausas y las pliega. Ves cuánto tiempo ganas y lo escuchas ya sin huecos.',
    accion: 'Quitar silencios', acepta: S, varios: true,
    pasos: ['Suelta tu grabación', 'Decide qué cuenta como silencio', 'Descarga la versión sin esperas'],
    consejos: ['Deja un poco de aire entre frases para que siga sonando natural.', 'Si hay ruido de fondo, sube el listón hasta que las pausas se vean plegadas.', 'Toca una pausa en la tira para conservarla.'],
    claves: 'quitar eliminar silencios pausas huecos esperas clase reunion podcast acortar mas corto silence', luego: ['a-velocidad', 'a-ruido', 'a-texto'],
  },
  {
    id: 'a-tono', slug: 'audio/tono-de-llamada', nombre: 'Tono de llamada', cat: 'tijera', corto: 'Tu canción cada vez que te llamen',
    intro: 'Elige el mejor momento de una canción y conviértelo en tono, con la duración justa para iPhone o Android.',
    accion: 'Crear el tono', acepta: S, varios: false,
    pasos: ['Suelta la canción', 'Desliza la ventana hasta tu momento', 'Descárgalo para tu teléfono'],
    consejos: ['Plego propone el tramo con más fuerza, que suele ser el estribillo.', 'En iPhone el tono va en M4R y no puede pasar de 30 segundos.', 'Escúchalo en bucle: así sonará cuando tardes en contestar.'],
    claves: 'tono de llamada ringtone movil telefono iphone android m4r cancion alarma notificacion', luego: ['a-volumen', 'a-cortar'],
  },
  // ───────────── Voz
  {
    id: 'a-grabar', slug: 'audio/grabar-audio', nombre: 'Grabar audio', cat: 'voz', corto: 'Pulsa, habla y guárdalo',
    intro: 'Una grabadora que no manda tu voz a ningún sitio. Haz las tomas que quieras y quédate con las buenas.',
    accion: 'Guardar la grabación', acepta: S, varios: true,
    pasos: ['Da permiso al micrófono', 'Graba, pausa y repite', 'Guarda tus tomas en MP3'],
    consejos: ['La hoja se va llenando con tu voz: si la línea casi no se mueve, acércate al micrófono.', 'Puedes pausar y seguir en la misma toma.', 'En el móvil, no apagues la pantalla mientras grabas.'],
    claves: 'grabar grabadora microfono voz nota de voz audio record dictado podcast', luego: ['a-texto', 'a-ruido', 'a-cortar'],
  },
  {
    id: 'a-texto', slug: 'audio/voz-a-texto', nombre: 'Voz a texto', cat: 'voz', corto: 'Lee lo que se dijo',
    intro: 'Convierte una grabación en texto que puedes leer, corregir y copiar, o en subtítulos para un vídeo. Tu voz no sale del dispositivo.',
    accion: 'Pasar a texto', acepta: S, varios: false,
    pasos: ['Suelta la grabación', 'Di en qué idioma se habla', 'Corrige el texto y llévatelo'],
    consejos: ['Toca una frase para oírla: así corriges en segundos.', 'Descarga el SRT y tendrás los subtítulos listos para tu vídeo.', 'Con mucho ruido de fondo, pásalo antes por «Quitar ruido».'],
    claves: 'transcribir transcripcion voz a texto audio a texto pasar a texto subtitulos srt entrevista clase reunion dictado whatsapp nota de voz speech', luego: ['a-silencios', 'a-ruido', 'a-cortar'],
    red: 'La primera vez se descarga el motor de escucha y se guarda en tu dispositivo. Tu grabación no se envía.',
  },
  // ───────────── Mejorar
  {
    id: 'a-volumen', slug: 'audio/subir-volumen', nombre: 'Subir volumen', cat: 'mejorar', corto: 'Que se oiga bien, sin romperse',
    intro: 'Sube un audio flojo o iguala varios para que suenen al mismo nivel. Plego mide lo que oye tu oído y evita que sature.',
    accion: 'Ajustar el volumen', acepta: S, varios: true,
    pasos: ['Suelta tus audios', 'Elige a qué nivel deben sonar', 'Compara y descárgalos'],
    consejos: ['«Que se oiga bien» usa el mismo nivel que las plataformas de música.', '«Igualar voces» sube a quien habla lejos y baja a quien habla cerca.', 'Aunque lo subas mucho, el sonido se frena justo antes de distorsionar.'],
    claves: 'subir bajar aumentar volumen mas alto fuerte bajo flojo normalizar igualar nivel amplificar loud normalize', luego: ['a-ruido', 'a-comprimir', 'a-convertir'],
  },
  {
    id: 'a-ruido', slug: 'audio/quitar-ruido', nombre: 'Quitar ruido', cat: 'mejorar', corto: 'La voz, sin el ventilador detrás',
    intro: 'Borra el ruido de fondo de una grabación: tráfico, ventiladores, soplidos. Compara el antes y el después con un toque.',
    accion: 'Quitar el ruido', acepta: S, varios: true,
    pasos: ['Suelta tu grabación', 'Elige qué limpiar y cuánto', 'Compara y descárgala'],
    consejos: ['«Salvar la voz» usa una red neuronal que solo deja pasar a quien habla.', 'Para música, elige «Ruido constante»: quita el soplido sin tocar los instrumentos.', 'Si la voz suena metálica, baja un poco la fuerza.'],
    claves: 'quitar eliminar limpiar ruido fondo viento ventilador trafico eco soplido voz clara mejorar denoise noise', luego: ['a-volumen', 'a-texto', 'a-silencios'],
  },
  {
    id: 'a-velocidad', slug: 'audio/velocidad-y-tono', nombre: 'Velocidad y tono', cat: 'mejorar', corto: 'Más rápido, más lento o más agudo',
    intro: 'Escucha una clase en la mitad de tiempo, baja una canción a tu tono o ponla lenta para aprendértela. La voz no cambia si tú no quieres.',
    accion: 'Guardar así', acepta: S, varios: true,
    pasos: ['Suelta tu audio', 'Mueve velocidad y tono mientras suena', 'Descárgalo como lo oyes'],
    consejos: ['La velocidad no cambia la voz, y el tono no cambia la duración.', 'Un tono de guitarra son 2 semitonos; una octava, 12.', '«Como una cinta» une las dos cosas: más rápido, más agudo.'],
    claves: 'velocidad rapido lento acelerar ralentizar tono pitch semitonos agudo grave bpm tempo cambiar voz karaoke transponer', luego: ['a-cortar', 'a-convertir'],
  },
  // ───────────── Formato y peso
  {
    id: 'a-convertir', slug: 'audio/convertir-audio', nombre: 'Convertir audio', cat: 'formatos', corto: 'A MP3, WAV, M4A, OGG o FLAC',
    intro: 'Cambia el formato de tus audios para que se abran donde tú quieras. Lee notas de voz, música, grabaciones y vídeos.',
    accion: 'Convertir', acepta: S, varios: true,
    pasos: ['Suelta tus audios', 'Elige el formato', 'Descárgalos sueltos o en un ZIP'],
    consejos: ['MP3 se abre en cualquier parte. WAV es para editar. FLAC guarda todo pesando la mitad.', 'Se conservan el título, el artista y la carátula.', 'También abre notas de voz OPUS y AMR, WMA y AIFF.'],
    claves: 'convertir pasar cambiar formato audio a mp3 wav m4a aac ogg opus flac wma amr aiff nota de voz whatsapp converter', luego: ['a-comprimir', 'a-cortar', 'a-volumen'],
  },
  {
    id: 'a-comprimir', slug: 'audio/comprimir-audio', nombre: 'Comprimir audio', cat: 'formatos', corto: 'Que quepa en el correo o el chat',
    intro: 'Baja el peso de tus audios. Elige cuánto apretar o di el peso máximo, y Plego calcula el resto.',
    accion: 'Comprimir', acepta: S, varios: true,
    pasos: ['Suelta tus audios', 'Elige cuánto apretar', 'Escucha cómo queda y descárgalo'],
    consejos: ['Una clase o una reunión se entienden igual de bien en «Solo voz», y pesan diez veces menos.', 'Con «Hasta un peso» llegas justo al límite del correo.', 'Quitar los silencios antes también adelgaza.'],
    claves: 'comprimir reducir peso tamaño audio menos megas mb kb ligero whatsapp correo mp3 bitrate compress', luego: ['a-silencios', 'a-cortar'],
  },
  {
    id: 'a-video', slug: 'audio/video-a-mp3', nombre: 'Vídeo a MP3', cat: 'formatos', corto: 'Llévate solo el sonido',
    intro: 'Saca el sonido de un vídeo y guárdalo como audio. Sin subir el vídeo a ningún sitio, aunque pese varios gigas.',
    accion: 'Sacar el sonido', acepta: ['video', 'audio'], varios: true,
    pasos: ['Suelta tus vídeos', 'Elige MP3 o «Tal cual»', 'Descarga el sonido'],
    consejos: ['«Tal cual» copia el sonido original en segundos y sin perder nada.', 'Funciona con MP4, MOV, MKV y WebM.', 'El vídeo no se sube: se lee desde tu dispositivo.'],
    claves: 'extraer sacar audio sonido de video mp4 a mp3 mov mkv webm musica de un video separar', luego: ['a-cortar', 'a-texto', 'a-tono'],
  },
];
