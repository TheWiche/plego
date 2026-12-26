// Catálogo de herramientas: única fuente de nombres, textos, rutas y relaciones.
import { HERRAMIENTAS_IMG } from './catalogo-img.ts';
import { HERRAMIENTAS_AUDIO } from './catalogo-audio.ts';
import { HERRAMIENTAS_VIDEO } from './catalogo-video.ts';
import { HERRAMIENTAS_CREAR } from './catalogo-crear.ts';
/** Varios productos con el mismo taller, cada uno en su dirección. En `/` está la página que los reúne. */
export type Producto = 'docs' | 'img' | 'audio' | 'video' | 'crear';
export const PRODUCTOS: Record<Producto, { nombre: string; ruta: string; que: string; lema: string; resumen: string }> = {
  docs: { nombre: 'Plego Docs', ruta: '/docs', que: 'PDF y documentos', lema: 'Todas las herramientas PDF, sin subir tus archivos', resumen: 'Une, divide, comprime, convierte, edita y firma PDF desde el móvil o el ordenador. Gratis, sin registro y sin que tus archivos salgan de tu dispositivo.' },
  img: { nombre: 'Plego Img', ruta: '/img', que: 'Fotos e imágenes', lema: 'Todas las herramientas de imagen, sin subir tus fotos', resumen: 'Comprime, redimensiona, recorta, convierte, amplía y retoca fotos desde el móvil o el ordenador. Gratis, sin registro y sin que tus fotos salgan de tu dispositivo.' },
  audio: { nombre: 'Plego Audio', ruta: '/audio', que: 'Música, voz y sonido', lema: 'Todas las herramientas de audio, sin subir tus grabaciones', resumen: 'Corta, une, convierte, graba, limpia y transcribe audio desde el móvil o el ordenador. Gratis, sin registro y sin que tus grabaciones salgan de tu dispositivo.' },
  video: { nombre: 'Plego Vídeo', ruta: '/video', que: 'Vídeos, GIF y pantalla', lema: 'Todas las herramientas de vídeo, sin subir tus vídeos', resumen: 'Corta, une, comprime, convierte, subtitula y graba vídeo desde el móvil o el ordenador. Gratis, sin registro y sin que tus vídeos salgan de tu dispositivo.' },
  crear: { nombre: 'Plego Crear', ruta: '/crear', que: 'Diseños con plantilla', lema: 'Diseños que se maquetan solos, sin registro', resumen: 'Hojas de vida, facturas, tarjetas, invitaciones, carteles, publicaciones y presentaciones. Elige una plantilla, escribe lo tuyo y descárgalo en PDF, PNG o JPG. Gratis, sin registro y sin que nada salga de tu dispositivo.' },
};
export const TODOS = Object.keys(PRODUCTOS) as Producto[];
export type Categoria = 'organizar' | 'apdf' | 'desdepdf' | 'editar' | 'proteger' | 'cuidar' | 'entender' | 'medida' | 'forma' | 'formato' | 'crear' | 'cara' | 'tijera' | 'voz' | 'mejorar' | 'formatos' | 'montaje' | 'encuadre' | 'palabra' | 'peso' | 'trabajo' | 'celebrar' | 'redes';
export type Tipo = 'pdf' | 'imagen' | 'word' | 'powerpoint' | 'excel' | 'html' | 'audio' | 'video';

export interface Herramienta {
  id: string;
  slug: string;
  nombre: string;
  cat: Categoria;
  /** Una línea para la portada */
  corto: string;
  /** Explicación de la página de la herramienta */
  intro: string;
  accion: string;
  acepta: Tipo[];
  varios: boolean;
  pasos: [string, string, string];
  consejos: string[];
  /** Expresiones con las que la gente pide esto */
  claves: string;
  luego: string[];
  /** Qué viaja por internet, si algo viaja */
  red?: string;
}

export const CATEGORIAS: Record<Categoria, { nombre: string; frase: string; color: string }> = {
  organizar: { nombre: 'Organizar', frase: 'Junta, separa y reordena páginas', color: 'coral' },
  apdf: { nombre: 'Convertir a PDF', frase: 'De otro formato a PDF', color: 'ambar' },
  desdepdf: { nombre: 'Sacar del PDF', frase: 'De PDF al formato que uses', color: 'cielo' },
  editar: { nombre: 'Editar', frase: 'Escribe, marca y retoca encima', color: 'rosa' },
  proteger: { nombre: 'Proteger y firmar', frase: 'Contraseñas y firmas', color: 'menta' },
  cuidar: { nombre: 'Poner a punto', frase: 'Peso, daños y escaneos', color: 'lila' },
  entender: { nombre: 'Entender', frase: 'Lee menos, comprende más', color: 'lima' },
  medida: { nombre: 'Peso y tamaño', frase: 'Más ligera, más pequeña o más grande', color: 'cielo' },
  forma: { nombre: 'Recortar y girar', frase: 'Quédate con lo que importa', color: 'lima' },
  formato: { nombre: 'Cambiar de formato', frase: 'Que se abra donde tú quieras', color: 'ambar' },
  crear: { nombre: 'Retocar y crear', frase: 'Dale tu toque', color: 'rosa' },
  cara: { nombre: 'Proteger', frase: 'Lo que nadie debe ver', color: 'menta' },
  tijera: { nombre: 'Cortar y unir', frase: 'Quita, junta y recorta', color: 'coral' },
  voz: { nombre: 'Voz', frase: 'Graba y pásalo a texto', color: 'menta' },
  mejorar: { nombre: 'Mejorar el sonido', frase: 'Más claro, más alto, a tu ritmo', color: 'lila' },
  formatos: { nombre: 'Formato y peso', frase: 'Que se abra y que quepa', color: 'ambar' },
  montaje: { nombre: 'Cortar y montar', frase: 'Lo bueno junto, lo que sobra fuera', color: 'coral' },
  encuadre: { nombre: 'Encuadre y marca', frase: 'Derecho, a medida y con tu nombre', color: 'cielo' },
  palabra: { nombre: 'Poner y sacar', frase: 'Letras, sonido, grabaciones y fotos', color: 'lila' },
  peso: { nombre: 'Peso y formato', frase: 'Que quepa y que se abra', color: 'ambar' },
  trabajo: { nombre: 'Trabajo y estudios', frase: 'Para presentarte, cobrar y exponer', color: 'cielo' },
  celebrar: { nombre: 'Celebrar y anunciar', frase: 'Para colgar, repartir o invitar', color: 'rosa' },
  redes: { nombre: 'Redes y lienzos', frase: 'Del tamaño que te pidan', color: 'ambar' },
};
const DE: Partial<Record<Categoria, Producto>> = { medida: 'img', forma: 'img', formato: 'img', crear: 'img', cara: 'img', tijera: 'audio', voz: 'audio', mejorar: 'audio', formatos: 'audio', montaje: 'video', encuadre: 'video', palabra: 'video', peso: 'video', trabajo: 'crear', celebrar: 'crear', redes: 'crear' };
export const categorias = (p: Producto) => (Object.keys(CATEGORIAS) as Categoria[]).filter((c) => (DE[c] ?? 'docs') === p);

const HERRAMIENTAS_DOCS: Herramienta[] = [
  // ───────────── Organizar
  {
    id: 'unir', slug: 'docs/unir-pdf', nombre: 'Unir PDF', cat: 'organizar', corto: 'Varios archivos, un solo PDF',
    intro: 'Pon los archivos en el orden que quieras y sal con un único documento. También puedes mezclar fotos entre los PDF.',
    accion: 'Unir', acepta: ['pdf', 'imagen'], varios: true,
    pasos: ['Suelta dos o más archivos', 'Arrástralos hasta dejarlos en orden', 'Descarga el PDF ya unido'],
    consejos: ['Pulsa «A-Z» para ordenar por nombre de una vez.', 'Cada archivo queda como un marcador dentro del PDF final, así se navega mejor.', 'Las fotos se colocan centradas en una página del tamaño del resto.'],
    claves: 'unir juntar combinar fusionar mezclar pegar sumar varios archivos en uno merge concatenar', luego: ['comprimir', 'numerar', 'ordenar'],
  },
  {
    id: 'dividir', slug: 'docs/dividir-pdf', nombre: 'Dividir PDF', cat: 'organizar', corto: 'Corta por rangos, peso o capítulos',
    intro: 'Parte un documento donde te convenga: por rangos de páginas, cada cierto número, por peso máximo o por sus capítulos.',
    accion: 'Dividir', acepta: ['pdf'], varios: false,
    pasos: ['Suelta el PDF', 'Decide por dónde se corta', 'Descarga las partes en un ZIP'],
    consejos: ['Toca entre dos páginas para poner o quitar un corte.', 'El corte por peso sirve para correos que limitan el tamaño de los adjuntos.', 'Si el PDF tiene marcadores, cada capítulo puede ser un archivo.'],
    claves: 'dividir separar cortar partir trocear rangos por paginas capitulos marcadores peso split', luego: ['unir', 'comprimir', 'proteger'],
  },
  {
    id: 'ordenar', slug: 'docs/ordenar-pdf', nombre: 'Ordenar páginas', cat: 'organizar', corto: 'Mueve, gira, duplica o añade páginas',
    intro: 'Extiende todas las páginas sobre la mesa y muévelas como si fueran de papel. Puedes traer páginas de otros archivos.',
    accion: 'Guardar orden', acepta: ['pdf', 'imagen'], varios: true,
    pasos: ['Suelta uno o varios PDF', 'Mueve, gira, duplica o quita páginas', 'Guarda el documento nuevo'],
    consejos: ['Selecciona varias páginas para moverlas o girarlas juntas.', 'Puedes insertar una página en blanco donde haga falta.', 'Deshacer funciona con Ctrl + Z.'],
    claves: 'ordenar organizar reordenar mover paginas duplicar insertar pagina en blanco cambiar orden organize', luego: ['numerar', 'comprimir', 'dividir'],
  },
  {
    id: 'extraer', slug: 'docs/extraer-paginas-pdf', nombre: 'Extraer páginas', cat: 'organizar', corto: 'Quédate solo con las que elijas',
    intro: 'Marca las páginas que te interesan y llévatelas en un PDF nuevo, o cada una en su propio archivo.',
    accion: 'Extraer', acepta: ['pdf'], varios: false,
    pasos: ['Suelta el PDF', 'Toca las páginas que quieres', 'Descárgalas juntas o por separado'],
    consejos: ['Escribe 1, 4-7, 12 para elegir de golpe.', 'Con Mayús + clic seleccionas un tramo completo.', 'El documento original no cambia.'],
    claves: 'extraer sacar paginas quedarme con seleccionar hojas sueltas extract', luego: ['unir', 'pdf-a-jpg', 'pdf-a-word'],
  },
  {
    id: 'eliminar', slug: 'docs/eliminar-paginas-pdf', nombre: 'Eliminar páginas', cat: 'organizar', corto: 'Quita las hojas que sobran',
    intro: 'Toca las páginas que no necesitas y desaparecen. Plego también puede encontrar las que están en blanco.',
    accion: 'Eliminar', acepta: ['pdf'], varios: false,
    pasos: ['Suelta el PDF', 'Toca las páginas que sobran', 'Descarga el resto'],
    consejos: ['«Buscar en blanco» marca las hojas vacías típicas de un escaneo.', 'Toca otra vez una página para recuperarla.', 'Escribe 2, 5-8 si ya sabes cuáles son.'],
    claves: 'eliminar borrar quitar paginas hojas sobran en blanco vacias remove delete', luego: ['ordenar', 'comprimir', 'numerar'],
  },
  {
    id: 'rotar', slug: 'docs/rotar-pdf', nombre: 'Rotar PDF', cat: 'organizar', corto: 'Endereza páginas giradas',
    intro: 'Gira un documento entero, solo las páginas apaisadas o una a una. Puedes tratar varios archivos a la vez.',
    accion: 'Aplicar giro', acepta: ['pdf'], varios: true,
    pasos: ['Suelta uno o varios PDF', 'Gira todo o toca páginas sueltas', 'Descarga el resultado'],
    consejos: ['El giro no recomprime nada: la calidad queda intacta.', 'Filtra por verticales u horizontales para girar solo esas.', '«Enderezar solo» usa la dirección del texto para colocar cada página.'],
    claves: 'rotar girar voltear enderezar pagina torcida de lado al reves horizontal vertical rotate', luego: ['ordenar', 'recortar', 'unir'],
  },
  // ───────────── Convertir a PDF
  {
    id: 'word-a-pdf', slug: 'docs/word-a-pdf', nombre: 'Word a PDF', cat: 'apdf', corto: 'DOC, DOCX, ODT y RTF',
    intro: 'Convierte documentos de texto en PDF con sus estilos, tablas, encabezados e imágenes en su sitio.',
    accion: 'Convertir a PDF', acepta: ['word'], varios: true,
    pasos: ['Suelta tus documentos', 'Elige precisión o rapidez', 'Descarga los PDF'],
    consejos: ['El modo preciso descarga un motor de ofimática la primera vez (unos 80 MB) y luego funciona sin conexión.', 'El modo rápido es ideal con datos móviles.', 'También acepta ODT, RTF y TXT.'],
    claves: 'word doc docx odt rtf documento de texto a pdf pasar convertir', luego: ['unir', 'firmar', 'proteger'],
  },
  {
    id: 'powerpoint-a-pdf', slug: 'docs/powerpoint-a-pdf', nombre: 'PowerPoint a PDF', cat: 'apdf', corto: 'PPT, PPTX y ODP',
    intro: 'Cada diapositiva pasa a ser una página, lista para enviar o imprimir sin que se mueva nada.',
    accion: 'Convertir a PDF', acepta: ['powerpoint'], varios: true,
    pasos: ['Suelta tus presentaciones', 'Elige precisión o rapidez', 'Descarga los PDF'],
    consejos: ['Las animaciones no existen en PDF: se guarda el estado final de cada diapositiva.', 'Si luego pesa mucho, pásalo por Comprimir.', 'Las fuentes que no estén incorporadas se sustituyen por otras con las mismas medidas.'],
    claves: 'powerpoint ppt pptx odp presentacion diapositivas a pdf convertir', luego: ['comprimir', 'unir', 'pdf-a-jpg'],
  },
  {
    id: 'excel-a-pdf', slug: 'docs/excel-a-pdf', nombre: 'Excel a PDF', cat: 'apdf', corto: 'XLS, XLSX, ODS y CSV',
    intro: 'Pasa tus hojas de cálculo a páginas legibles. Tú decides la orientación y si las columnas se ajustan al ancho.',
    accion: 'Convertir a PDF', acepta: ['excel'], varios: true,
    pasos: ['Suelta tus hojas de cálculo', 'Ajusta orientación y ancho', 'Descarga los PDF'],
    consejos: ['«Ajustar al ancho» evita que una columna se quede sola en otra página.', 'Apaisado suele ir mejor con más de seis columnas.', 'Los CSV se leen con el separador que traigan.'],
    claves: 'excel xls xlsx ods csv hoja de calculo tabla a pdf convertir', luego: ['unir', 'numerar', 'proteger'],
  },
  {
    id: 'jpg-a-pdf', slug: 'docs/jpg-a-pdf', nombre: 'Imagen a PDF', cat: 'apdf', corto: 'JPG, PNG, HEIC, WebP y TIFF',
    intro: 'Reúne fotos y capturas en un PDF. Elige tamaño de página, orientación y margen; las fotos del iPhone también valen.',
    accion: 'Crear PDF', acepta: ['imagen'], varios: true,
    pasos: ['Suelta tus imágenes', 'Ordénalas y elige página y margen', 'Descarga un PDF o uno por imagen'],
    consejos: ['Los JPG entran tal cual, sin perder calidad.', 'Con «Tamaño de la imagen» no quedan bordes blancos.', 'Las fotos se enderezan según la orientación de la cámara.'],
    claves: 'jpg jpeg png foto fotos imagen imagenes heic iphone webp tiff captura a pdf convertir', luego: ['ocr', 'comprimir', 'unir'],
  },
  {
    id: 'html-a-pdf', slug: 'docs/html-a-pdf', nombre: 'Web a PDF', cat: 'apdf', corto: 'Una dirección o un archivo HTML',
    intro: 'Guarda una página web como PDF a partir de su dirección, o convierte un archivo HTML que ya tengas.',
    accion: 'Convertir a PDF', acepta: ['html'], varios: false,
    pasos: ['Pega la dirección o suelta el HTML', 'Elige ancho de pantalla, papel y margen', 'Descarga el PDF'],
    consejos: ['El ancho «Móvil» suele dar textos más grandes y limpios.', 'Las páginas que piden iniciar sesión no se pueden abrir desde aquí.', 'Los enlaces siguen funcionando en el PDF.'],
    claves: 'html web pagina url enlace sitio articulo guardar pagina web como pdf', luego: ['recortar', 'comprimir', 'resumir'],
    red: 'La dirección que escribes se envía al servidor de Plego, que abre la página por ti. Los archivos HTML se quedan en tu equipo.',
  },
  {
    id: 'escanear', slug: 'docs/escanear-pdf', nombre: 'Escanear a PDF', cat: 'apdf', corto: 'Usa la cámara como escáner',
    intro: 'Fotografía el papel y Plego detecta los bordes, lo endereza y limpia las sombras. Desde el ordenador puedes usar el móvil como escáner.',
    accion: 'Crear PDF', acepta: ['imagen'], varios: true,
    pasos: ['Abre la cámara o conecta tu móvil', 'Ajusta las esquinas y el filtro', 'Descarga el PDF'],
    consejos: ['Apoya la hoja sobre un fondo oscuro para que los bordes se detecten solos.', 'El filtro «Documento» deja el papel blanco y la tinta nítida.', 'Pasa después el OCR para poder buscar texto.'],
    claves: 'escanear escaner camara movil foto documento papel digitalizar scan', luego: ['ocr', 'firmar', 'unir'],
    red: 'Si conectas el móvil al ordenador, las fotos viajan cifradas de extremo a extremo y no se guardan.',
  },
  // ───────────── Sacar del PDF
  {
    id: 'pdf-a-word', slug: 'docs/pdf-a-word', nombre: 'PDF a Word', cat: 'desdepdf', corto: 'Texto que se puede editar de verdad',
    intro: 'Reconstruye párrafos, títulos, listas, tablas e imágenes en un DOCX que se edita con normalidad.',
    accion: 'Convertir a Word', acepta: ['pdf'], varios: true,
    pasos: ['Suelta el PDF', 'Elige texto fluido o calco exacto', 'Descarga el DOCX'],
    consejos: ['«Fluido» es mejor para seguir escribiendo; «Calco» respeta cada posición.', 'Si es un escaneo, activa el reconocimiento de texto.', 'Las tablas con líneas salen como tablas de Word.'],
    claves: 'pdf a word docx doc editar texto pasar convertir editable', luego: ['word-a-pdf', 'traducir', 'resumir'],
  },
  {
    id: 'pdf-a-powerpoint', slug: 'docs/pdf-a-powerpoint', nombre: 'PDF a PowerPoint', cat: 'desdepdf', corto: 'Páginas como diapositivas editables',
    intro: 'Cada página se convierte en una diapositiva con sus textos, imágenes y formas como objetos que puedes mover.',
    accion: 'Convertir a PowerPoint', acepta: ['pdf'], varios: true,
    pasos: ['Suelta el PDF', 'Elige si las formas serán editables', 'Descarga el PPTX'],
    consejos: ['Las formas simples pasan a ser formas de PowerPoint.', 'Los dibujos muy complejos se guardan como imagen para que nada falle.', 'El tamaño de la diapositiva coincide con el de la página.'],
    claves: 'pdf a powerpoint pptx ppt presentacion diapositivas convertir pasar', luego: ['powerpoint-a-pdf', 'pdf-a-jpg', 'comprimir'],
  },
  {
    id: 'pdf-a-excel', slug: 'docs/pdf-a-excel', nombre: 'PDF a Excel', cat: 'desdepdf', corto: 'Tablas listas para calcular',
    intro: 'Encuentra las tablas, con líneas o sin ellas, y las lleva a celdas. Los importes llegan como números, no como texto.',
    accion: 'Convertir a Excel', acepta: ['pdf'], varios: true,
    pasos: ['Suelta el PDF', 'Elige solo tablas o todo el contenido', 'Descarga el XLSX'],
    consejos: ['Entiende 1.234,56 y 1,234.56 según cómo venga escrito.', 'Puedes tener una hoja por página o todo seguido.', 'Las fechas se guardan como fechas.'],
    claves: 'pdf a excel xlsx xls tabla tablas datos hoja de calculo extraer tablas csv convertir', luego: ['excel-a-pdf', 'pdf-a-markdown', 'resumir'],
  },
  {
    id: 'pdf-a-jpg', slug: 'docs/pdf-a-jpg', nombre: 'PDF a imagen', cat: 'desdepdf', corto: 'Páginas en JPG, PNG o WebP',
    intro: 'Exporta cada página como imagen con la resolución que necesites, o saca las fotos originales que lleva dentro.',
    accion: 'Exportar imágenes', acepta: ['pdf'], varios: true,
    pasos: ['Suelta el PDF', 'Elige formato y resolución', 'Descarga las imágenes'],
    consejos: ['150 ppp bastan para pantalla; usa 300 para imprimir.', 'PNG con fondo transparente es útil para logotipos.', '«Fotos del interior» recupera las imágenes con su calidad original.'],
    claves: 'pdf a jpg jpeg png imagen foto imagenes capturar exportar extraer fotos convertir', luego: ['jpg-a-pdf', 'recortar', 'pdf-a-powerpoint'],
  },
  {
    id: 'pdf-a-markdown', slug: 'docs/pdf-a-markdown', nombre: 'PDF a Markdown', cat: 'desdepdf', corto: 'Texto limpio con su estructura',
    intro: 'Saca el contenido con títulos, listas, tablas y enlaces en Markdown, listo para notas, webs o asistentes de IA.',
    accion: 'Convertir a Markdown', acepta: ['pdf'], varios: true,
    pasos: ['Suelta el PDF', 'Revisa el resultado en vivo', 'Copia el texto o descárgalo'],
    consejos: ['Los encabezados y pies que se repiten se quitan solos.', 'Las tablas usan la sintaxis estándar de barras.', 'Puedes incluir las imágenes en un ZIP.'],
    claves: 'pdf a markdown md texto txt copiar texto notas ia obsidian notion convertir', luego: ['resumir', 'traducir', 'pdf-a-word'],
  },
  {
    id: 'pdf-a-pdfa', slug: 'docs/pdf-a-pdfa', nombre: 'PDF a PDF/A', cat: 'desdepdf', corto: 'El formato para archivar años',
    intro: 'Prepara el documento para archivo a largo plazo: fuentes incorporadas, color definido y nada que dependa de fuera.',
    accion: 'Convertir a PDF/A', acepta: ['pdf'], varios: true,
    pasos: ['Suelta el PDF', 'Elige el nivel que te pidan', 'Descarga el PDF/A'],
    consejos: ['PDF/A-2b es la opción segura si no te indican otra.', 'Se retiran vídeos, scripts y contraseñas: el estándar no los permite.', 'Al terminar verás qué se ha corregido.'],
    claves: 'pdfa pdf/a archivo archivar norma iso 19005 conservacion registro oficial sede electronica convertir', luego: ['firmar', 'comprimir', 'proteger'],
  },
  // ───────────── Editar
  {
    id: 'editar', slug: 'docs/editar-pdf', nombre: 'Editar PDF', cat: 'editar', corto: 'Texto, imágenes, formas y trazos',
    intro: 'Escribe encima, corrige texto que ya existe, añade imágenes o formas, resalta y dibuja a mano.',
    accion: 'Guardar cambios', acepta: ['pdf'], varios: false,
    pasos: ['Suelta el PDF', 'Elige una herramienta y trabaja sobre la página', 'Guarda el PDF editado'],
    consejos: ['Con «Corregir» tocas una línea del documento y la reescribes.', 'Mantén Mayús para trazar líneas rectas y formas proporcionadas.', 'Las teclas de flecha mueven con precisión lo que tengas elegido.'],
    claves: 'editar modificar escribir texto añadir imagen dibujar resaltar subrayar corregir cambiar anotar edit', luego: ['firmar', 'comprimir', 'proteger'],
  },
  {
    id: 'formularios', slug: 'docs/formularios-pdf', nombre: 'Formularios PDF', cat: 'editar', corto: 'Rellena o crea campos',
    intro: 'Rellena formularios desde el navegador o convierte un papel plano en uno rellenable: Plego encuentra los huecos por ti.',
    accion: 'Guardar formulario', acepta: ['pdf'], varios: false,
    pasos: ['Suelta el PDF', 'Rellena los campos o crea otros nuevos', 'Descarga el formulario'],
    consejos: ['«Detectar campos» reconoce líneas, casillas y recuadros vacíos.', 'Puedes fijar las respuestas para que nadie las cambie.', 'Haz doble clic en un campo para cambiar nombre y opciones.'],
    claves: 'formulario rellenar campos casillas crear formulario rellenable solicitud instancia forms', luego: ['firmar', 'proteger', 'unir'],
  },
  {
    id: 'numerar', slug: 'docs/numerar-paginas-pdf', nombre: 'Numerar páginas', cat: 'editar', corto: 'Pon número a cada hoja',
    intro: 'Añade números donde quieras, con tu tipografía y tu formato. La vista previa te enseña cómo quedará.',
    accion: 'Numerar', acepta: ['pdf'], varios: true,
    pasos: ['Suelta el PDF', 'Elige sitio, formato y estilo', 'Descarga el PDF numerado'],
    consejos: ['Salta la portada empezando en la página 2.', 'Con «Páginas enfrentadas» el número alterna de lado como en un libro.', 'Escribe tu propio formato con {n} y {total}.'],
    claves: 'numerar numeros de pagina numeracion paginar foliar page numbers', luego: ['unir', 'marca-de-agua', 'comprimir'],
  },
  {
    id: 'marca-de-agua', slug: 'docs/marca-de-agua-pdf', nombre: 'Marca de agua', cat: 'editar', corto: 'Texto o logotipo sobre las páginas',
    intro: 'Estampa un texto o una imagen en todas las páginas y controla posición, giro y transparencia.',
    accion: 'Aplicar marca', acepta: ['pdf'], varios: true,
    pasos: ['Suelta el PDF', 'Escribe el texto o elige tu imagen', 'Descarga el PDF marcado'],
    consejos: ['El mosaico es más difícil de recortar que una marca única.', 'Colócala debajo del texto si no quieres que moleste al leer.', 'Un PNG con fondo transparente queda mejor.'],
    claves: 'marca de agua watermark sello logo borrador confidencial estampar', luego: ['proteger', 'comprimir', 'numerar'],
  },
  {
    id: 'recortar', slug: 'docs/recortar-pdf', nombre: 'Recortar PDF', cat: 'editar', corto: 'Ajusta márgenes y encuadre',
    intro: 'Dibuja el encuadre sobre la página o deja que Plego quite los márgenes vacíos por ti.',
    accion: 'Recortar', acepta: ['pdf'], varios: false,
    pasos: ['Suelta el PDF', 'Dibuja el recuadro que quieres conservar', 'Aplícalo a una página o a todas'],
    consejos: ['«Quitar márgenes» calcula el contenido real de cada página.', 'Recortar para leer en el móvil da letra más grande.', 'Marca «Borrar lo de fuera» si lo recortado no debe poder recuperarse.'],
    claves: 'recortar cortar margenes bordes encuadre crop area', luego: ['rotar', 'comprimir', 'pdf-a-jpg'],
  },
  {
    id: 'censurar', slug: 'docs/censurar-pdf', nombre: 'Censurar PDF', cat: 'editar', corto: 'Borra datos para siempre',
    intro: 'Tacha información sensible y la elimina de verdad: el texto y los píxeles tapados dejan de existir en el archivo.',
    accion: 'Censurar', acepta: ['pdf'], varios: false,
    pasos: ['Suelta el PDF', 'Marca zonas o busca datos', 'Descarga la copia limpia'],
    consejos: ['Busca de golpe correos, teléfonos, DNI, IBAN o tarjetas.', 'También se borran los metadatos y los comentarios.', 'Guarda el original aparte: esto no se puede deshacer.'],
    claves: 'censurar tachar ocultar borrar datos personales sensibles anonimizar redactar redact negro', luego: ['proteger', 'comprimir', 'pdf-a-pdfa'],
  },
  // ───────────── Proteger y firmar
  {
    id: 'proteger', slug: 'docs/proteger-pdf', nombre: 'Proteger PDF', cat: 'proteger', corto: 'Ponle contraseña',
    intro: 'Cifra el documento con AES de 256 bits. Nadie lo abre sin la contraseña, y puedes limitar la impresión o la copia.',
    accion: 'Proteger', acepta: ['pdf'], varios: true,
    pasos: ['Suelta el PDF', 'Escribe una contraseña segura', 'Descarga el PDF cifrado'],
    consejos: ['Una frase de cuatro palabras es más segura que ocho símbolos raros.', 'Plego no guarda la contraseña: si la pierdes, no hay vuelta atrás.', 'Envía la contraseña por un canal distinto al del archivo.'],
    claves: 'proteger contraseña clave cifrar encriptar bloquear seguro password protect', luego: ['firmar', 'comprimir', 'marca-de-agua'],
  },
  {
    id: 'desbloquear', slug: 'docs/desbloquear-pdf', nombre: 'Desbloquear PDF', cat: 'proteger', corto: 'Quita la contraseña',
    intro: 'Retira la contraseña de un PDF que es tuyo, o las limitaciones para imprimir y copiar.',
    accion: 'Desbloquear', acepta: ['pdf'], varios: true,
    pasos: ['Suelta el PDF', 'Escribe la contraseña si la pide', 'Descarga el PDF sin bloqueo'],
    consejos: ['Si solo tiene límites de impresión o copia, no hace falta contraseña.', 'Plego no adivina contraseñas: necesitas conocerla.', 'Úsalo solo con documentos sobre los que tengas derecho.'],
    claves: 'desbloquear quitar contraseña clave abrir protegido desproteger unlock permisos imprimir', luego: ['editar', 'pdf-a-word', 'comprimir'],
  },
  {
    id: 'firmar', slug: 'docs/firmar-pdf', nombre: 'Firmar PDF', cat: 'proteger', corto: 'Tu firma o la de otras personas',
    intro: 'Dibuja, escribe o sube tu firma y colócala. También puedes firmar con certificado digital o pedir la firma a alguien.',
    accion: 'Firmar', acepta: ['pdf'], varios: false,
    pasos: ['Suelta el PDF', 'Crea tu firma y colócala en la página', 'Descarga el documento firmado'],
    consejos: ['Con un certificado .p12 o .pfx, la firma detecta cualquier cambio posterior.', 'Tu firma puede quedarse guardada solo en este dispositivo.', 'Para otra persona, envía el enlace y firma desde su móvil.'],
    claves: 'firmar firma digital electronica certificado rubrica sign contrato pedir firma', luego: ['proteger', 'pdf-a-pdfa', 'comprimir'],
    red: 'Firmar tú ocurre en tu dispositivo. Al pedir la firma a otra persona, el documento se guarda cifrado hasta que firme; la llave va solo en el enlace.',
  },
  // ───────────── Poner a punto
  {
    id: 'comprimir', slug: 'docs/comprimir-pdf', nombre: 'Comprimir PDF', cat: 'cuidar', corto: 'Menos peso, mismo contenido',
    intro: 'Reduce el tamaño y compara antes y después página a página. También puedes pedir un peso máximo concreto.',
    accion: 'Comprimir', acepta: ['pdf'], varios: true,
    pasos: ['Suelta el PDF', 'Elige cuánto apretar o el peso que buscas', 'Compara y descarga'],
    consejos: ['Con «Hasta un peso» escribes 2 MB y Plego busca la mejor calidad que cabe.', 'El texto nunca pierde nitidez: solo se ajustan las imágenes.', 'Pasar a grises ahorra mucho en escaneos.'],
    claves: 'comprimir reducir peso tamaño pesa mucho ligero correo whatsapp adjunto compress optimizar', luego: ['proteger', 'unir', 'firmar'],
  },
  {
    id: 'reparar', slug: 'docs/reparar-pdf', nombre: 'Reparar PDF', cat: 'cuidar', corto: 'Rescata archivos dañados',
    intro: 'Cuando un PDF no abre, Plego reconstruye su estructura y recupera las páginas que siguen dentro.',
    accion: 'Reparar', acepta: ['pdf'], varios: true,
    pasos: ['Suelta el PDF dañado', 'Plego prueba varios métodos de rescate', 'Descarga lo recuperado'],
    consejos: ['Funciona mejor si el archivo se descargó completo.', 'El informe te dice qué estaba mal y qué se pudo salvar.', 'Si falla, vuelve a descargarlo de su origen y prueba otra vez.'],
    claves: 'reparar dañado corrupto roto no abre arreglar recuperar error repair', luego: ['comprimir', 'pdf-a-pdfa', 'ocr'],
  },
  {
    id: 'ocr', slug: 'docs/ocr-pdf', nombre: 'OCR PDF', cat: 'cuidar', corto: 'Haz buscable un escaneo',
    intro: 'Lee el texto de páginas escaneadas y lo añade en una capa invisible: podrás buscar, seleccionar y copiar.',
    accion: 'Reconocer texto', acepta: ['pdf', 'imagen'], varios: true,
    pasos: ['Suelta el escaneo', 'Elige el idioma del documento', 'Descarga el PDF con texto'],
    consejos: ['Puedes combinar dos idiomas si el documento los mezcla.', 'Las páginas que ya tienen texto se respetan.', 'Con «Enderezar» se corrigen las hojas algo torcidas.'],
    claves: 'ocr reconocer texto escaneado buscar copiar texto imagen a texto seleccionable', luego: ['pdf-a-word', 'traducir', 'resumir'],
    red: 'El reconocimiento ocurre en tu dispositivo. Solo se descarga el diccionario del idioma que elijas.',
  },
  // ───────────── Entender
  {
    id: 'resumir', slug: 'docs/resumir-pdf', nombre: 'Resumir PDF', cat: 'entender', corto: 'Lo importante, en un minuto',
    intro: 'Obtén las ideas principales con la página de la que sale cada una, para que puedas comprobarlo.',
    accion: 'Resumir', acepta: ['pdf', 'word'], varios: false,
    pasos: ['Suelta el documento', 'Elige extensión y formato', 'Lee, copia o descarga'],
    consejos: ['Toca el número de página de un punto para ir a la fuente.', 'El modo local selecciona frases del propio texto: no inventa nada.', 'Con inteligencia artificial la redacción es más natural; revisa siempre los datos.'],
    claves: 'resumir resumen ideas principales puntos clave ia inteligencia artificial leer rapido summarize', luego: ['traducir', 'pdf-a-markdown', 'pdf-a-word'],
    red: 'El modo local no envía nada. Si eliges inteligencia artificial en la nube, se envía el texto del documento, no el archivo.',
  },
  {
    id: 'traducir', slug: 'docs/traducir-pdf', nombre: 'Traducir PDF', cat: 'entender', corto: 'Otro idioma, mismo diseño',
    intro: 'Traduce el documento y vuelve a colocar cada texto en su sitio, con su tamaño y su color.',
    accion: 'Traducir', acepta: ['pdf'], varios: false,
    pasos: ['Suelta el PDF', 'Elige el idioma de destino', 'Descarga la traducción'],
    consejos: ['Puedes pedir un PDF bilingüe con original y traducción enfrentados.', 'Cada idioma ocupa unos 25 MB y se descarga una sola vez.', 'También traduce escaneos: reconoce el texto y lo sustituye.'],
    claves: 'traducir traduccion idioma ingles frances aleman portugues español translate', luego: ['resumir', 'pdf-a-word', 'comparar'],
    red: 'La traducción se hace en tu dispositivo. Solo se descarga el modelo del idioma, que publica Mozilla.',
  },
  {
    id: 'comparar', slug: 'docs/comparar-pdf', nombre: 'Comparar PDF', cat: 'entender', corto: 'Qué cambió entre dos versiones',
    intro: 'Pon dos versiones frente a frente y Plego señala lo añadido, lo quitado y lo que se movió.',
    accion: 'Comparar', acepta: ['pdf'], varios: true,
    pasos: ['Suelta la versión anterior y la nueva', 'Recorre los cambios uno a uno', 'Descarga el informe'],
    consejos: ['«Texto» detecta palabras cambiadas; «Superponer» descubre cambios de imagen o de sitio.', 'Las dos páginas se desplazan a la vez.', 'El informe en PDF lleva los cambios marcados.'],
    claves: 'comparar diferencias versiones cambios contrato dos pdf compare diff', luego: ['censurar', 'editar', 'unir'],
  },
];

export const HERRAMIENTAS: Herramienta[] = [...HERRAMIENTAS_DOCS, ...HERRAMIENTAS_IMG, ...HERRAMIENTAS_AUDIO, ...HERRAMIENTAS_VIDEO, ...HERRAMIENTAS_CREAR];
/** Página central. */
export const CENTRAL = { titulo: 'Plego · PDF, fotos, audio, vídeo y diseños, sin subir tus archivos', texto: 'Cinco talleres en uno: Plego Docs para tus PDF, Plego Img para tus fotos, Plego Audio para tu música y tu voz, Plego Vídeo para tus vídeos, y Plego Crear para hacer diseños desde una plantilla. Gratis, sin registro y sin que nada salga de tu dispositivo.' };
export const productoDe = (h: Pick<Herramienta, 'slug'>): Producto => { const r = '/' + h.slug.split('/')[0]; return TODOS.find((p) => PRODUCTOS[p].ruta === r)!; };
export const herramientas = (p: Producto) => ({ docs: HERRAMIENTAS_DOCS, img: HERRAMIENTAS_IMG, audio: HERRAMIENTAS_AUDIO, video: HERRAMIENTAS_VIDEO, crear: HERRAMIENTAS_CREAR })[p];
export const porId = new Map(HERRAMIENTAS.map((h) => [h.id, h]));
export const porSlug = new Map(HERRAMIENTAS.map((h) => [h.slug, h]));

export const RAW = ['cr2', 'cr3', 'nef', 'arw', 'sr2', 'srw', 'dng', 'orf', 'rw2', 'pef', 'raf', 'raw'];
const EXT: Record<Tipo, string[]> = {
  pdf: ['pdf'],
  imagen: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'gif', 'bmp', 'tif', 'tiff', 'avif', 'svg', 'jfif', 'psd', ...RAW],
  word: ['docx', 'doc', 'odt', 'rtf', 'txt', 'docm', 'dotx'],
  powerpoint: ['pptx', 'ppt', 'odp', 'pptm', 'ppsx', 'pps', 'potx'],
  excel: ['xlsx', 'xls', 'ods', 'csv', 'xlsm', 'xltx', 'tsv'],
  html: ['html', 'htm', 'mhtml', 'mht', 'xhtml'],
  audio: ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'oga', 'opus', 'flac', 'wma', 'amr', 'aif', 'aiff', 'aifc', 'caf', 'm4r', 'm4b', 'weba', 'mka', 'mp2'],
  video: ['mp4', 'mov', 'm4v', 'webm', 'mkv', '3gp', '3g2', 'ts', 'mts', 'm2ts'],
};
export const extension = (nombre: string) => (/\.([a-z0-9]+)$/i.exec(nombre)?.[1] ?? '').toLowerCase();
export function tipoDe(nombre: string, mime = ''): Tipo | null {
  const e = extension(nombre);
  for (const t of Object.keys(EXT) as Tipo[]) if (EXT[t].includes(e)) return t;
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('image/')) return 'imagen';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  if (mime === 'text/html') return 'html';
  return null;
}
export const aceptaDe = (tipos: Tipo[]) =>
  tipos.flatMap((t) => [...EXT[t].map((e) => '.' + e), ...(t === 'pdf' ? ['application/pdf'] : t === 'imagen' ? ['image/*'] : t === 'audio' ? ['audio/*'] : t === 'video' ? ['video/*'] : [])]).join(',');
export const NOMBRE_TIPO: Record<Tipo, string> = { pdf: 'PDF', imagen: 'imágenes', word: 'Word', powerpoint: 'PowerPoint', excel: 'Excel', html: 'HTML', audio: 'audio', video: 'vídeo' };

const VACIAS = new Set('a al ante aqui con de del el en es la las lo los mas me mi mis no o para pdf por que quiero necesito se sin su sus un una uno unos y ya archivo documento como puedo hacer hay tengo'.split(' '));
export const limpia = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Buscador por intención: puntúa cada herramienta según lo que escribe la persona. Las del otro producto salen detrás; sin producto, van todas a la par. */
export function buscar(consulta: string, p: Producto | null = 'docs'): Herramienta[] {
  const q = limpia(consulta).split(/[^a-z0-9/]+/).filter(Boolean);
  const utiles = q.filter((p) => !VACIAS.has(p));
  const palabras = utiles.length ? utiles : q;
  if (!palabras.length) return [];
  return HERRAMIENTAS.map((h) => {
    const nombre = limpia(h.nombre).split(/\s+/), claves = limpia(h.claves).split(/\s+/), resto = limpia(h.corto + ' ' + h.intro).split(/[^a-z0-9]+/);
    let pts = 0;
    for (const p of palabras) {
      const raiz = p.length > 5 ? p.slice(0, -2) : p;
      const mira = (lista: string[], exacto: number, parcial: number) =>
        lista.includes(p) ? exacto : raiz.length > 2 && lista.some((x) => x.startsWith(raiz)) ? parcial : 0;
      pts += Math.max(mira(nombre, 9, 7), mira(claves, 7, 5), mira(resto, 2, 1));
    }
    return { h, pts: !p || productoDe(h) === p ? pts : pts * (/(^| )(pdf|word|excel|imagen|foto|fotos|audio|cancion|video|voz|musica)( |$)/.test(q.join(' ')) ? 0.9 : 0.55) };
  }).filter((x) => x.pts > 1).sort((a, b) => b.pts - a.pts).map((x) => x.h);
}
