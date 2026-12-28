// Lo que se busca y se pregunta de cada herramienta: título y descripción para los buscadores, y preguntas frecuentes.
import type { Ayudas } from '../tipos';
export default {
  'i-comprimir': { t: 'Comprimir imágenes gratis: JPG, PNG y WebP', d: 'Baja el peso de tus fotos sin que se note, o pide un máximo en KB. Muchas a la vez, gratis y sin subirlas a ningún servidor.', q: [
    ['¿Cómo reduzco el peso de una foto?', 'Suelta la imagen, mira el antes y el después y mueve la calidad hasta que te convenza. Descargas la versión ligera al momento.'],
    ['¿Cómo hago que una imagen pese menos de 100 KB?', 'Elige «Hasta un peso» y escribe 100 KB. Plego busca la mejor calidad que quepa y, si hace falta, baja un poco el tamaño.'],
    ['¿Puedo comprimir muchas fotos a la vez?', 'Sí, suéltalas todas juntas y descárgalas en un ZIP. No hay un máximo de imágenes.'],
    ['¿Qué formato pesa menos?', 'AVIF y WebP pesan bastante menos que JPG con la misma calidad. Usa JPG si tiene que abrirse en cualquier programa antiguo.'],
  ] },
  'i-redimensionar': { t: 'Redimensionar imágenes gratis en píxeles', d: 'Cambia el tamaño de una foto en píxeles, en porcentaje o a la medida de cada red social. Muchas a la vez, gratis y sin subirlas.', q: [
    ['¿Cómo cambio el tamaño de una imagen?', 'Suelta la foto y escribe el ancho o el alto en píxeles; la otra medida se calcula sola para que no se deforme.'],
    ['¿Qué tamaño pide Instagram?', '1080 × 1350 píxeles para publicaciones verticales, 1080 × 1080 para cuadradas y 1080 × 1920 para historias. Las tienes listas en la lista de medidas.'],
    ['¿Se pierde calidad al redimensionar?', 'Al hacerla más pequeña, no se nota. Si la quieres más grande, usa Ampliar imagen, que rehace el detalle.'],
    ['¿Puedo cambiar muchas fotos a la misma medida?', 'Sí. Suéltalas todas, elige la medida y decide si se encajan enteras, rellenan el espacio o se estiran.'],
  ] },
  'i-ampliar': { t: 'Ampliar imagen sin perder calidad, gratis', d: 'Aumenta una foto 2 o 4 veces con inteligencia artificial y sin que salga borrosa. Gratis, sin marca de agua y sin subir la foto.', q: [
    ['¿Cómo aumento la resolución de una foto?', 'Suéltala y elige cuánto quieres que crezca. Una red neuronal rehace el detalle en tu dispositivo y puedes comparar el resultado.'],
    ['¿Puede arreglar una foto borrosa?', 'Mejora fotos pequeñas y capturas, pero no hace milagros con una foto movida o desenfocada: el detalle que no se captó hay que imaginarlo.'],
    ['¿Cuánto tarda?', 'Depende del tamaño y de tu equipo: segundos en un ordenador reciente y algo más en un móvil. Si tarda mucho, prueba con menos aumento.'],
    ['¿Sirve para dibujos y logotipos?', 'Sí, los bordes quedan muy limpios. Si tienes el logotipo en SVG, ese ya se amplía sin límite.'],
  ] },
  'i-recortar': { t: 'Recortar imágenes gratis, también en círculo', d: 'Recorta fotos a la medida exacta, en cuadrado, 16:9 o en redondo para tu perfil. Varias a la vez, gratis y sin subirlas.', q: [
    ['¿Cómo recorto una foto en círculo?', 'Elige el recorte redondo, centra la cara y descarga en PNG. Las esquinas quedan transparentes.'],
    ['¿Cómo recorto a unos píxeles exactos?', 'Escribe el ancho y el alto del recuadro y muévelo hasta donde quieras.'],
    ['¿Puedo recortar un GIF animado?', 'Sí. Se recortan todos los fotogramas y la animación sigue funcionando.'],
    ['¿El recorte baja la calidad?', 'No toca lo que queda dentro. La foto solo pierde los píxeles que dejas fuera.'],
  ] },
  'i-girar': { t: 'Girar y enderezar fotos gratis', d: 'Gira, voltea o endereza una o muchas fotos a la vez. Gratis, sin registro y sin subir tus imágenes a ningún servidor.', q: [
    ['¿Cómo giro una foto y la guardo?', 'Toca la foto y dará un cuarto de vuelta. Cuando esté derecha, descárgala: queda guardada así para siempre.'],
    ['¿Por qué mi foto se ve girada en algunos programas?', 'La cámara guarda una nota con la orientación y no todos los programas la leen. Al girarla aquí, los píxeles quedan ya en su sitio.'],
    ['¿Cómo arreglo un selfi con las letras al revés?', 'Pulsa «Reflejar» y la imagen se dará la vuelta como en un espejo.'],
    ['¿Puedo enderezar un horizonte torcido?', 'Sí, con el control de grados. Plego recorta lo justo para que no queden esquinas vacías.'],
  ] },
  'i-fondo': { t: 'Quitar el fondo de una foto gratis', d: 'Borra el fondo de una imagen y déjala transparente, en blanco o sobre otra foto. Gratis, en alta resolución, sin registro y sin subirla.', q: [
    ['¿Cómo quito el fondo de una imagen?', 'Suelta la foto: Plego encuentra a la persona, el animal o el objeto y borra lo demás. Descárgala en PNG para conservar la transparencia.'],
    ['¿Cómo pongo fondo blanco a una foto de producto?', 'Quita el fondo, elige el color blanco y el formato cuadrado. Es lo que piden Amazon y muchas tiendas.'],
    ['¿La descarga sale en alta resolución?', 'Sí, al tamaño de tu foto, gratis y sin marca de agua.'],
    ['¿Qué hago si se come un trozo o deja algo?', 'Usa el pincel: con un modo recuperas lo que falta y con el otro borras lo que sobra.'],
  ] },
  'i-a-jpg': { t: 'Convertir a JPG gratis: HEIC, PNG, WebP, RAW', d: 'Pasa HEIC, PNG, WebP, AVIF, GIF, TIFF, SVG, PSD o RAW a JPG. Muchas fotos a la vez, gratis y sin subirlas a ningún servidor.', q: [
    ['¿Cómo convierto fotos HEIC del iPhone a JPG?', 'Suelta aquí las fotos HEIC y descárgalas en JPG. Funciona en Windows, Android y Mac sin instalar nada.'],
    ['¿Cómo paso una imagen WebP a JPG?', 'Igual: suéltala y descarga el JPG, que se abre en cualquier programa.'],
    ['¿Qué pasa con el fondo transparente?', 'El JPG no admite transparencia, así que se rellena con el color que elijas, blanco si no dices nada.'],
    ['¿Se abren los RAW de la cámara?', 'Sí, los de Canon, Nikon, Sony, Fujifilm, Panasonic, Olympus y otros, además de DNG.'],
  ] },
  'i-desde-jpg': { t: 'Convertir JPG a PNG, WebP, AVIF o GIF gratis', d: 'Pasa JPG a PNG, WebP o AVIF, o junta varias fotos en un GIF animado. Gratis, muchas a la vez y sin subir tus imágenes.', q: [
    ['¿Cómo convierto JPG a PNG?', 'Suelta las fotos, elige PNG y descarga. Si además quieres fondo transparente, usa Quitar fondo.'],
    ['¿Cómo hago un GIF con varias fotos?', 'Elige GIF, ordena las fotos arrastrando y decide cuánto dura cada una. Lo ves moverse antes de guardarlo.'],
    ['¿Mejora la calidad al pasar de JPG a PNG?', 'No, un PNG no recupera lo que el JPG ya perdió. Sirve para no perder más si vas a seguir editando.'],
    ['¿WebP o AVIF para mi web?', 'AVIF pesa menos y WebP lo abren más programas. Los dos funcionan en los navegadores actuales.'],
  ] },
  'i-html': { t: 'Convertir HTML a imagen: JPG, PNG o SVG', d: 'Convierte un archivo HTML o MHTML en una imagen JPG, PNG o SVG de la página entera, o pega tu código. Gratis, sin extensiones y sin subir nada.', q: [
    ['¿Puedo convertir un archivo HTML a PNG?', 'Sí, suéltalo y se compone en tu dispositivo, con el ancho de móvil, tableta u ordenador que elijas.'],
    ['¿Cómo hago una captura de una página web completa?', 'Ábrela en tu navegador y guárdala con Ctrl + S como «un solo archivo» (.mhtml). Suéltala aquí y sale entera, de arriba abajo, en una sola imagen.'],
    ['¿Por qué una web no sale igual que en mi navegador?', 'Si la guardaste antes de que terminara de cargar, le faltarán partes. Baja hasta el final y guárdala como «un solo archivo».'],
    ['¿Para qué sirve el SVG?', 'Para ampliar la captura sin que las letras se pixelen, por ejemplo en una presentación.'],
  ] },
  'i-editor': { t: 'Editor de fotos online gratis y sin registro', d: 'Ajusta luz y color, aplica filtros, recorta, escribe, dibuja y pon marcos. Editor de fotos gratis, sin marca de agua y sin subir tus imágenes.', q: [
    ['¿Cómo edito una foto gratis sin instalar nada?', 'Suelta la foto y se abre el taller en el navegador, en el móvil o en el ordenador. Todo lo que haces se puede deshacer.'],
    ['¿Puedo poner texto en una foto?', 'Sí, con varias letras, colores y contorno. También hay pegatinas, formas y dibujo a mano.'],
    ['¿Cómo aclaro una foto oscura?', 'Pulsa «Automático» y, si quieres más, sube la luz y las sombras. Mantén pulsado el ojo para comparar.'],
    ['¿Las fotos editadas llevan marca de agua?', 'No. Se descargan limpias y a su tamaño.'],
  ] },
  'i-meme': { t: 'Crear memes gratis online y sin marca de agua', d: 'Haz memes con tus fotos o con plantillas propias, escribe la frase y descárgalos. Gratis, sin registro y sin marca de agua.', q: [
    ['¿Cómo hago un meme con mi propia foto?', 'Suelta la foto, escribe el texto y colócalo arriba, abajo o donde quieras. La letra se ajusta sola.'],
    ['¿Qué letra llevan los memes?', 'La clásica es blanca, gruesa y con contorno negro, y es la que sale puesta. Puedes cambiarla.'],
    ['¿Puedo usar las plantillas con libertad?', 'Sí, los dibujos son de Plego y puedes usarlos para lo que quieras.'],
    ['¿Cómo pongo el texto fuera de la foto?', 'Elige «Texto fuera»: añade una franja y la imagen queda limpia.'],
  ] },
  'i-marca': { t: 'Poner marca de agua a fotos gratis', d: 'Añade tu nombre o tu logo a una o a cientos de fotos de una vez. Gratis, con vista previa y sin subir tus imágenes.', q: [
    ['¿Cómo pongo mi logo en muchas fotos a la vez?', 'Suelta las fotos, añade el logo y arrástralo a su sitio. Se coloca igual en todas y las descargas en un ZIP.'],
    ['¿Dónde conviene poner la marca?', 'En una esquina molesta poco pero se recorta fácil. Si quieres proteger la foto, usa el mosaico suave por toda la imagen.'],
    ['¿Puedo poner solo un texto?', 'Sí, por ejemplo tu nombre o tu cuenta, con la letra, el color y la transparencia que quieras.'],
    ['¿Las originales se modifican?', 'No. Descargas copias con la marca y tus fotos siguen como estaban.'],
  ] },
  'i-caras': { t: 'Pixelar caras en fotos gratis y online', d: 'Difumina o pixela caras, matrículas y datos de una foto. Plego encuentra las caras solo. Gratis y sin subir la imagen a ningún sitio.', q: [
    ['¿Cómo pixelo una cara en una foto?', 'Suelta la foto y las caras salen ya tapadas. Toca las que quieras dejar a la vista y descarga.'],
    ['¿Se puede deshacer el pixelado?', 'No desde el archivo que descargas: los píxeles originales ya no están. Para datos muy delicados elige tapar con color liso.'],
    ['¿Puedo tapar matrículas o nombres?', 'Sí. Dibuja un recuadro sobre lo que quieras ocultar.'],
    ['¿Alguien ve mis fotos?', 'No. La búsqueda de caras ocurre en tu dispositivo y las fotos no se envían.'],
  ] },
} satisfies Ayudas as Ayudas;
